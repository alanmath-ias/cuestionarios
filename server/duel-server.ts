import { WebSocketServer, WebSocket } from 'ws';
import { Server } from 'http';
import { parse } from 'cookie';
import { sessionStore, sessionSecret } from './index.js';
import { storage } from './storage.js';
import { generateAiQuizData } from './ai-utils.js';
import { db } from './db.js';
import { users, duels, quizzes, questions as questionsTable, answers, friendships, messages, managedChallengeParticipants } from '../shared/schema.js';
import { eq, sql, or, and, inArray } from 'drizzle-orm';
import { getAccessibleStudentIds, canUsersChat } from './teacher-service.js';

interface DuelPlayer {
  userId: number;
  socket?: WebSocket;
  username: string;
}

interface DuelRoom {
  id: number;
  challenger: DuelPlayer;
  receiver: DuelPlayer;
  status: 'negotiating' | 'ready' | 'in_progress' | 'finished';
  wager: number;
  quizId?: number;
  currentQuestionIndex: number;
  questions: any[];
  scores: { [userId: number]: number };
  topic?: string;
  failedUserIds: number[];
  questionStartTime: number;
  bonusCredits: { [userId: number]: number };
  history: any[];
  participantsGone: Set<number>;
  currentRoundAnswers: { userId: number; answerId: number }[];
  spectators: Set<WebSocket>;
  handicap?: {
    points?: { value: number; targetId: number };
    time?: { value: number; targetId: number };
  };
  questionsCount: number;
  roundTransitioning?: boolean;
  finalResults?: any;
}

interface ManagedChallengePlayer {
  userId: number;
  socket?: WebSocket | null;
  username: string;
  status: 'pending' | 'ready' | 'abandoned' | 'finished';
  score: number;
  currentIndex: number; // Added for individual pacing
  pointsHandicap: number;
  timeHandicap: number;
}

interface ManagedChallengeRoom {
  id: number;
  adminId: number;
  adminSocket?: WebSocket | null;
  players: Map<number, ManagedChallengePlayer>;
  status: 'pending' | 'ready' | 'in_progress' | 'finished';
  wager: number;
  creditsMode: 'redistribute' | 'system_pay';
  prizeConfig: any;
  quizId?: number;
  currentQuestionIndex: number;
  questions: any[];
  questionStartTime: number;
  history: any[];
  topic?: string;
  instructions?: string;
  failedUserIds: number[];
  currentRoundAnswers: { userId: number; answerId: number }[];
  bonusCredits: { [userId: number]: number };
  questionsCount: number;
  roundTransitioning?: boolean;
  timerId?: NodeJS.Timeout;
  pendingTimerId?: NodeJS.Timeout;
  pendingExpiresAt?: number;
}

export class DuelServer {
  public static instance: DuelServer | null = null;
  private wss: WebSocketServer;
  private userSockets = new Map<number, Set<WebSocket>>();
  private activeDuels = new Map<number, DuelRoom>();
  private activeManagedChallenges = new Map<number, ManagedChallengeRoom>();
  private adminSockets = new Set<WebSocket>();
  private duelTimers = new Map<number, NodeJS.Timeout>();
  private startingDuels = new Set<number>();
  private startingDuelUsers = new Set<number>();
  private pendingDuelTurn = new Map<number, number>();
  // Temporarily stores final results for finished challenges so admin can recover them on reconnect (TTL: 5 min)
  private recentlyFinishedChallenges = new Map<number, { adminId: number; resultsMsg: any; expiresAt: number }>();

  constructor(server: Server) {
    DuelServer.instance = this;
    this.wss = new WebSocketServer({ noServer: true });
    server.on('upgrade', (req, socket, head) => {
      const pathname = req.url ? req.url.split('?')[0] : '';
      if (pathname === '/ws/duels') {
        this.wss.handleUpgrade(req, socket, head, (ws) => {
          this.wss.emit('connection', ws, req);
        });
      }
    });
    this.wss.on('connection', this.handleConnection.bind(this));
    this.startHeartbeat();
    
    // Periodic cleanup of stale duels (every 2 minutes)
    setInterval(() => this.cleanupStaleDuels(), 120000);
    // Periodic cleanup of expired recently-finished challenge results (every minute)
    setInterval(() => this.cleanupRecentlyFinished(), 60000);
    
    console.log('🚀 Duel WebSocket Server initialized at /ws/duels');
  }

  private cleanupRecentlyFinished() {
      const now = Date.now();
      for (const [id, entry] of this.recentlyFinishedChallenges.entries()) {
          if (now > entry.expiresAt) {
              this.recentlyFinishedChallenges.delete(id);
              console.log(`🧹 [CLEANUP] Expired recently-finished challenge ${id} removed.`);
          }
      }
  }

  private cleanupStaleDuels() {
      for (const [duelId, room] of Array.from(this.activeDuels.entries())) {
          const isChallengerActive = this.isUserOnline(room.challenger.userId);
          const isReceiverActive = this.isUserOnline(room.receiver.userId);

          if (!isChallengerActive && !isReceiverActive) {
              console.log(`🧹 [CLEANUP] Removing stale duel ${duelId}`);
              if (this.duelTimers.has(duelId)) {
                  clearTimeout(this.duelTimers.get(duelId)!);
                  this.duelTimers.delete(duelId);
              }
              this.activeDuels.delete(duelId);
              if (room.status !== 'finished') {
                  db.update(duels).set({ status: 'cancelled' }).where(eq(duels.id, duelId)).catch(() => {});
              }
              if (room.quizId) {
                  storage.deleteQuiz(room.quizId).catch(() => {});
              }
              this.broadcastDuelListToAdmins();
          }
      }

      const now = Date.now();
      const STALE_MANAGED_MS = 30 * 60 * 1000;
      let removedManaged = false;
      for (const [challengeId, room] of Array.from(this.activeManagedChallenges.entries())) {
          if (room.status !== 'in_progress' && room.status !== 'ready') continue;
          const isIdle = room.questionStartTime > 0 && now - room.questionStartTime > STALE_MANAGED_MS;
          if (!isIdle) continue;
          const hostOnline = this.isUserOnline(room.adminId);
          const anyPlayerOnline = Array.from(room.players.keys()).some((uid) => this.isUserOnline(uid));
          if (!hostOnline && !anyPlayerOnline) {
              console.log(`🧹 [CLEANUP] Removing abandoned managed challenge ${challengeId}`);
              if (room.pendingTimerId) {
                  clearTimeout(room.pendingTimerId);
                  room.pendingTimerId = undefined;
              }
              this.activeManagedChallenges.delete(challengeId);
              if (room.history.length > 0) {
                  storage.updateManagedChallenge(challengeId, { status: 'finished' }).catch(() => {});
              } else {
                  storage.deleteManagedChallenge(challengeId).catch(() => {});
              }
              removedManaged = true;
          }
      }
      if (removedManaged) {
          this.broadcastManagedChallengeListToAdmins();
      }
  }

  private startHeartbeat() {
    setInterval(() => {
      this.userSockets.forEach((sockets, userId) => {
        sockets.forEach(ws => {
          if ((ws as any).isAlive === false) {
            console.log(`💀 [HEARTBEAT] Dead socket detected: user ${userId}. Terminating.`);
            sockets.delete(ws);
            return ws.terminate();
          }

          (ws as any).isAlive = false;
          ws.ping();
          // Send application-level ping
          ws.send(JSON.stringify({ type: 'ping' }));
        });
        if (sockets.size === 0) this.userSockets.delete(userId);
      });
    }, 15000);
  }

  private async handleConnection(socket: WebSocket, req: any) {
    const userId = await this.getUserIdFromRequest(req);
    if (!userId) {
      socket.close(1008, 'Unauthorized');
      return;
    }

    const user = await storage.getUser(userId);
    if (!user) {
      socket.close(1008, 'User not found');
      return;
    }

    // Manage multi-socket set
    let sockets = this.userSockets.get(userId);
    if (!sockets) {
      sockets = new Set<WebSocket>();
      this.userSockets.set(userId, sockets);
    }
    sockets.add(socket);

    (socket as any).isAlive = true;
    socket.on('pong', () => { (socket as any).isAlive = true; });
    socket.on('error', (err) => {
      console.warn(`⚠️ [WS] Socket error for user ${userId}:`, (err as any)?.message || err);
    });

    if (user.role === 'admin') {
        this.adminSockets.add(socket);
        console.log(`🛡️ [ADMIN] Admin ${user.username} connected. Total admin sockets: ${this.adminSockets.size}`);
        this.broadcastDuelListToAdmins();
        this.broadcastManagedChallengeListToAdmins();
    } else if (user.role === 'teacher') {
        const ownActive = Array.from(this.activeManagedChallenges.values())
          .filter(room => Number(room.adminId) === Number(userId))
          .map(room => ({
            id: room.id,
            status: room.status,
            adminId: room.adminId,
            playerCount: room.players.size,
            topic: room.topic || "Reto Grupal"
          }));
        if (ownActive.length > 0 && socket.readyState === WebSocket.OPEN) {
          socket.send(JSON.stringify({ type: 'admin:managed_list', payload: ownActive }));
        }
    }
    console.log(`🔌 [SOCKET] User ${user.username} (ID: ${userId}) connected. Total sockets: ${this.userSockets.size}`);

    // Notify friends that this user is online
    this.broadcastStatus(userId, true);

    // RECOVERY: Check if user has an active IN-PROGRESS duel and sync state immediately
    for (const room of this.activeDuels.values()) {
        const isChallenger = room.challenger.userId === userId;
        const isReceiver = room.receiver.userId === userId;
        
        if ((isChallenger || isReceiver) && room.status === 'in_progress') {
            console.log(`🔄 [SYNC] User ${userId} reconnected to duel ${room.id}.`);
            if (isChallenger) room.challenger.socket = socket;
            else room.receiver.socket = socket;
            
            this.sendSyncState(userId, room);
            break;
        }
    }

    // RECOVERY: Check for active managed challenges
    let managedRecoveryDone = false;
    for (const room of this.activeManagedChallenges.values()) {
        const player = room.players.get(userId);
        if (player) {
            console.log(`🔄 [SYNC-MANAGED] User ${userId} reconnected to managed challenge ${room.id} (${room.status}).`);
            player.socket = socket;
            await this.sendManagedSyncState(userId, room);
            managedRecoveryDone = true;
            break; 
        }
        if (room.adminId === userId) {
            console.log(`🔄 [SYNC-ADMIN] Admin ${userId} reconnected to monitor room ${room.id}.`);
            room.adminSocket = socket;
            await this.sendManagedSyncState(userId, room);
            managedRecoveryDone = true;
            break;
        }
    }

    // RECOVERY: If admin missed the finish event, replay it from recentlyFinished cache
    if (!managedRecoveryDone) {
        for (const [challengeId, entry] of this.recentlyFinishedChallenges.entries()) {
            if (Number(entry.adminId) === Number(userId) && Date.now() < entry.expiresAt) {
                console.log(`🔄 [SYNC-FINISHED] Admin ${userId} missed results for challenge ${challengeId}. Replaying managed:results.`);
                this.sendToUser(userId, entry.resultsMsg);
                break;
            }
        }
    }

    socket.on('message', (data: string) => {
      try {
        const message = JSON.parse(data);
        this.handleMessage(userId, message, socket);
      } catch (e) {
        console.error('[WS] Parse error:', e);
      }
    });

    socket.on('close', () => {
      console.log(`🔌 [SOCKET] User ${user.username} (ID: ${userId}) disconnected`);
      const sockets = this.userSockets.get(userId);
      if (sockets) {
        sockets.delete(socket);
        if (sockets.size === 0) {
            this.userSockets.delete(userId);
            // Only broadcast offline if NO sockets remain
            this.broadcastStatus(userId, false);
            // Unblock any in-progress managed challenge waiting on this disconnected student
            for (const [challengeId, room] of this.activeManagedChallenges.entries()) {
                if (room.status === 'in_progress' && room.players.has(userId)) {
                    this.checkManagedRoundAdvance(challengeId);
                }
            }
        }
      }
      this.adminSockets.delete(socket);
    });
  }

  public isUserOnline(userId: number): boolean {
    return this.userSockets.has(userId);
  }

  private async broadcastStatus(userId: number, online: boolean) {
    try {
      const friendIds = await storage.getFriendIds(userId);
      console.log(`📢 [BROADCAST] User ${userId} is now ${online ? 'ONLINE' : 'OFFLINE'}. Notifying friend IDs: [${friendIds.join(', ')}]`);
      const message = { type: 'social:status_update', payload: { userId, online } };
      friendIds.forEach(id => {
        const friendOnline = this.isUserOnline(id);
        if (friendOnline) {
          console.log(`   👉 Sending update to friend ${id}`);
        }
        this.sendToUser(id, message);
      });
    } catch (error) {
      console.error(`❌ [BROADCAST ERROR] for user ${userId}:`, error);
    }
  }

  private async getUserIdFromRequest(req: any): Promise<number | null> {
    const cookies = parse(req.headers.cookie || '');
    const sid = cookies['connect.sid'];
    if (!sid) return null;

    // The sid from cookie is prefixed with 's:' and might be signed. 
    // We need the raw ID to look up in the store.
    const rawSid = sid.split('.')[0].slice(2);

    return new Promise((resolve) => {
      sessionStore.get(rawSid, (err, session) => {
        if (err || !session || !session.userId) {
          resolve(null);
        } else {
          resolve(session.userId);
        }
      });
    });
  }

  private async handleMessage(userId: number, message: any, socket: WebSocket) {
    const { type, payload } = message;

    try {
      switch (type) {
      case 'duel:challenge':
        await this.handleChallenge(userId, payload);
        break;
      case 'admin:spectate':
        await this.handleAdminSpectate(userId, payload, socket);
        break;
      case 'duel:respond':
        await this.processResponse(userId, payload);
          break;
        case 'duel:submit_answer':
          await this.processAnswer(userId, payload);
          break;
        case 'chat:send':
          await this.processChatMessage(userId, payload);
          break;
        case 'chat:edit':
          await this.processChatEdit(userId, payload);
          break;
        case 'chat:delete':
          await this.processChatDelete(userId, payload);
          break;
        case 'duel:leave_results':
          await this.handleLeaveResults(userId, payload);
          break;
        case 'duel:abandon':
        await this.handleAbandonDuel(userId, payload, socket);
        break;
        case 'managed:create':
          await this.handleManagedCreate(userId, payload);
          break;
        case 'managed:respond':
          await this.handleManagedRespond(userId, payload);
          break;
        case 'managed:start':
          await this.handleManagedStart(userId, payload);
          break;
        case 'managed:spectate':
          await this.handleManagedSpectate(userId, payload, socket);
          break;
        case 'managed:submit_answer':
          await this.processManagedAnswer(userId, payload);
          break;
        case 'managed:leave':
          await this.handleManagedLeave(userId, payload);
          break;
        case 'managed:skip_question':
          await this.handleManagedSkipQuestion(userId, payload);
          break;
        case 'managed:delete':
          await this.handleManagedDelete(userId, payload);
          break;
        default:
          console.warn(`Unknown message type: ${type}`);
      }
    } catch (error) {
      console.error('Error processing WS message:', error);
    }
  }

  private async handleChallenge(challengerId: number, payload: { receiverId: number; wager: number; topic?: string; isRevenge?: boolean; handicap?: any; questionsCount?: number }) {
    const { receiverId, wager, topic, isRevenge, handicap, questionsCount } = payload;

    const targetId = Number(receiverId);
    if (!Number.isFinite(targetId) || targetId <= 0 || targetId === Number(challengerId)) {
      this.sendToUser(challengerId, { type: 'duel:error', payload: { message: 'Oponente inválido.' } });
      return;
    }

    const parsedWager = Number(wager);
    if (!Number.isFinite(parsedWager) || !Number.isInteger(parsedWager) || parsedWager < 0) {
      this.sendToUser(challengerId, { type: 'duel:error', payload: { message: 'La apuesta debe ser un número entero mayor o igual a 0.' } });
      return;
    }
    const safeQuestionsCount = Math.max(5, Math.min(12, Math.floor(Number(questionsCount) || 5)));

    const [challenger, receiver] = await Promise.all([
      storage.getUser(challengerId),
      storage.getUser(targetId),
    ]);
    if (!challenger || !receiver) {
      this.sendToUser(challengerId, { type: 'duel:error', payload: { message: 'Usuario no encontrado.' } });
      return;
    }
    if (challenger.role !== 'student' || receiver.role !== 'student') {
      this.sendToUser(challengerId, { type: 'duel:error', payload: { message: 'Los duelos 1v1 solo están disponibles entre estudiantes.' } });
      return;
    }

    const friendshipRows = await db
      .select({ status: friendships.status })
      .from(friendships)
      .where(
        or(
          and(eq(friendships.userId, challengerId), eq(friendships.friendId, targetId)),
          and(eq(friendships.userId, targetId), eq(friendships.friendId, challengerId))
        )
      );
    if (friendshipRows.some((f) => f.status === 'blocked') || !friendshipRows.some((f) => f.status === 'accepted')) {
      this.sendToUser(challengerId, { type: 'duel:error', payload: { message: 'Deben ser amigos para retarse a un duelo.' } });
      return;
    }

    // Safety: Prevent destroying live duels; only clean up stale finished rooms
    for (const [duelId, room] of Array.from(this.activeDuels.entries())) {
        const involvesChallenger = room.challenger.userId === challengerId || room.receiver.userId === challengerId;
        const involvesTarget = room.challenger.userId === targetId || room.receiver.userId === targetId;
        if (involvesChallenger || involvesTarget) {
            if (room.status !== 'finished') {
                this.sendToUser(challengerId, {
                    type: 'duel:error',
                    payload: {
                        message: involvesChallenger
                            ? 'Ya tienes un duelo en curso.'
                            : 'El oponente ya está en un duelo activo.'
                    }
                });
                return;
            }
            console.log(`♻️ [REMATCH] Cleaning up stale finished duel ${duelId} for new challenge`);
            this.activeDuels.delete(duelId);
            if (this.duelTimers.has(duelId)) {
                clearTimeout(this.duelTimers.get(duelId));
                this.duelTimers.delete(duelId);
            }
        }
    }

    const receiverSocket = this.userSockets.get(targetId);

    console.log(`📢 [CHALLENGE] From ${challengerId} (${challenger.name}) to ${targetId}. Socket found: ${!!receiverSocket}`);

    if (!receiverSocket) {
        console.warn(`⚠️ [CHALLENGE] Target user ${targetId} not found in socket map. Active users:`, Array.from(this.userSockets.keys()));
        this.sendToUser(challengerId, { type: 'duel:error', payload: { message: 'El oponente no está en línea' } });
        return;
    }

    // Check credits
    if (challenger.hintCredits < parsedWager) {
        this.sendToUser(challengerId, { type: 'duel:error', payload: { message: 'No tienes suficientes créditos' } });
        return;
    }

    // Create duel in DB
    const safeHandicap = this.sanitizeDuelHandicap(handicap, challengerId, targetId);
    const [newDuel] = await db.insert(duels).values({
      challengerId,
      receiverId: targetId,
      status: 'inviting',
      wager: parsedWager,
      questionsCount: safeQuestionsCount,
      topic: topic || 'Matemáticas Generales',
      handicap: safeHandicap
    }).returning();

    this.pendingDuelTurn.set(newDuel.id, targetId);

    this.sendToUser(challengerId, {
      type: 'duel:challenge_sent',
      payload: {
        duelId: newDuel.id,
        receiverId: targetId,
        receiverName: receiver.name || "Oponente",
        wager: parsedWager,
        questionsCount: newDuel.questionsCount,
        topic: newDuel.topic,
        handicap: newDuel.handicap
      }
    });
    
    this.sendToUser(targetId, {
      type: 'duel:invited',
      payload: {
        duelId: newDuel.id,
        challengerId: challengerId,
        receiverId: targetId,
        challengerName: challenger.name,
        receiverName: receiver.name || "Oponente",
        wager: parsedWager,
        questionsCount: newDuel.questionsCount,
        topic: topic || 'Matemáticas Generales',
        isRevenge: !!isRevenge,
        handicap: newDuel.handicap
      }
      });

    this.broadcastDuelListToAdmins();
  }

  private sanitizeDuelHandicap(handicap: any, challengerId: number, receiverId: number) {
    if (!handicap || typeof handicap !== 'object') return null;
    const sanitized: any = {};
    const validTargets = new Set<number>([Number(challengerId), Number(receiverId)]);
    if (handicap.points) {
      const pVal = Number(handicap.points.value);
      const pTarget = Number(handicap.points.targetId);
      if (Number.isFinite(pVal) && Number.isInteger(pVal) && pVal > 0 && pVal <= 10 && validTargets.has(pTarget)) {
        sanitized.points = { value: pVal, targetId: pTarget };
      }
    }
    if (handicap.time) {
      const tVal = Number(handicap.time.value);
      const tTarget = Number(handicap.time.targetId);
      if (Number.isFinite(tVal) && Number.isInteger(tVal) && tVal > 0 && tVal <= 30 && validTargets.has(tTarget)) {
        sanitized.time = { value: tVal, targetId: tTarget };
      }
    }
    return Object.keys(sanitized).length > 0 ? sanitized : null;
  }

  private async processResponse(userId: number, payload: { duelId: number; action: 'accept' | 'reject' | 'counter'; wager?: number; handicap?: any; questionsCount?: number }) {
    const { duelId, action, wager, handicap, questionsCount } = payload;
    const duelRecord = await db.query.duels.findFirst({ where: eq(duels.id, duelId) });

    if (!duelRecord) return;
    const isParticipant =
      Number(userId) === Number(duelRecord.challengerId) ||
      Number(userId) === Number(duelRecord.receiverId);
    if (!isParticipant || duelRecord.status !== 'inviting') {
      return;
    }
    if (this.startingDuels.has(duelId)) {
      return;
    }

    if (wager !== undefined) {
      const parsedWager = Number(wager);
      if (!Number.isFinite(parsedWager) || !Number.isInteger(parsedWager) || parsedWager < 0) {
        this.sendToUser(userId, { type: 'duel:error', payload: { message: 'La apuesta debe ser un número entero mayor o igual a 0.' } });
        return;
      }
    }

    const safeQuestionsCount =
      questionsCount !== undefined
        ? Math.max(5, Math.min(12, Number(questionsCount) || duelRecord.questionsCount || 5))
        : undefined;

    if (action === 'reject') {
      this.pendingDuelTurn.delete(duelId);
      await db.update(duels).set({ status: 'cancelled' }).where(eq(duels.id, duelId));
      const message = { type: 'duel:rejected', payload: { duelId, receiverId: duelRecord.receiverId } };
      this.sendToUser(duelRecord.challengerId, message);
      this.sendToUser(duelRecord.receiverId, message);
    } else if (action === 'counter') {
      const expectedResponder = this.pendingDuelTurn.get(duelId) ?? Number(duelRecord.receiverId);
      if (Number(userId) !== expectedResponder) {
        this.sendToUser(userId, { type: 'duel:error', payload: { message: 'Esperando la respuesta de tu oponente.' } });
        return;
      }

      const updatedWager = wager !== undefined ? Number(wager) : duelRecord.wager;
      const updatedQuestionsCount = safeQuestionsCount !== undefined ? safeQuestionsCount : duelRecord.questionsCount;

      let updatedHandicap: any = duelRecord.handicap ?? null;
      if (handicap !== undefined) {
        updatedHandicap = this.sanitizeDuelHandicap(handicap, Number(duelRecord.challengerId), Number(duelRecord.receiverId));
      }

      await db.update(duels).set({ 
        wager: updatedWager,
        handicap: updatedHandicap,
        questionsCount: updatedQuestionsCount
      }).where(eq(duels.id, duelId));
      
      const targetId = Number(userId === duelRecord.challengerId ? duelRecord.receiverId : duelRecord.challengerId);
      this.pendingDuelTurn.set(duelId, targetId);
      console.log(`📢 [COUNTER] User ${userId} countered. Wager: ${updatedWager}, Handicap:`, updatedHandicap);
      const challenger = await storage.getUser(duelRecord.challengerId);
      const receiver = await storage.getUser(duelRecord.receiverId);

      const counterPayload = { 
        duelId, 
        challengerId: duelRecord.challengerId,
        receiverId: duelRecord.receiverId,
        challengerName: challenger?.name || "Retador",
        receiverName: receiver?.name || "Oponente",
        topic: duelRecord.topic || 'Matemáticas Generales',
        wager: updatedWager,
        handicap: updatedHandicap,
        questionsCount: updatedQuestionsCount
      };

      // Notify target opponent
      this.sendToUser(targetId, { type: 'duel:countered', payload: counterPayload });
      // Acknowledge sender so their UI enters waiting state
      this.sendToUser(userId, { type: 'duel:counter_sent', payload: counterPayload });

    } else if (action === 'accept') {
      const expectedResponder = this.pendingDuelTurn.get(duelId) ?? Number(duelRecord.receiverId);
      if (Number(userId) !== expectedResponder) {
        this.sendToUser(userId, { type: 'duel:error', payload: { message: 'Esperando la respuesta de tu oponente.' } });
        return;
      }

      // Always accept the exact terms stored in DB; changes must go through 'counter'.
      const finalWager = Number(duelRecord.wager || 0);
      const [challenger, receiver] = await Promise.all([
        storage.getUser(duelRecord.challengerId),
        storage.getUser(duelRecord.receiverId),
      ]);
      if (!challenger || !receiver || challenger.hintCredits < finalWager || receiver.hintCredits < finalWager) {
        const errMsg = { type: 'duel:error', payload: { message: 'Alguno de los jugadores no tiene créditos suficientes para esta apuesta.' } };
        this.sendToUser(duelRecord.challengerId, errMsg);
        this.sendToUser(duelRecord.receiverId, errMsg);
        return;
      }

      const cId = Number(duelRecord.challengerId);
      const rId = Number(duelRecord.receiverId);
      const isUserBusy =
        this.startingDuelUsers.has(cId) ||
        this.startingDuelUsers.has(rId) ||
        Array.from(this.activeDuels.values()).some(
          (room) =>
            room.status !== 'finished' &&
            (Number(room.challenger.userId) === cId ||
              Number(room.receiver.userId) === cId ||
              Number(room.challenger.userId) === rId ||
              Number(room.receiver.userId) === rId)
        );
      if (isUserBusy) {
        const busyMsg = {
          type: 'duel:error',
          payload: { message: 'Uno de los jugadores ya está en otro duelo activo.', clearInvite: true },
        };
        this.sendToUser(duelRecord.challengerId, busyMsg);
        this.sendToUser(duelRecord.receiverId, busyMsg);
        return;
      }

      this.startingDuels.add(duelId);
      this.startingDuelUsers.add(cId);
      this.startingDuelUsers.add(rId);
      this.pendingDuelTurn.delete(duelId);
      try {
        await this.startDuel(duelId);
      } finally {
        this.startingDuels.delete(duelId);
        this.startingDuelUsers.delete(cId);
        this.startingDuelUsers.delete(rId);
      }
    }
  }

  private async generateFallbackQuiz(topic: string, questionCount: number = 5) {
    try {
      // 1. Query existing questions with options from DB
      const existingQuestions = await db.query.questions.findMany({
        with: { answers: true },
        limit: 50
      });

      const validDbQuestions = existingQuestions.filter((q: any) => q.answers && q.answers.length >= 2);

      if (validDbQuestions.length >= questionCount) {
        const shuffled = this.shuffleArray([...validDbQuestions]).slice(0, questionCount);
        return {
          title: `Duelo de ${topic || 'Matemáticas'}`,
          description: `Desafío rápido de ${topic || 'Matemáticas'}`,
          questions: shuffled.map(q => ({
            content: q.content,
            explanation: q.explanation || "Respuesta basada en conceptos clave.",
            options: q.answers.map((a: any) => ({
              text: a.content,
              content: a.content,
              isCorrect: a.isCorrect
            }))
          }))
        };
      }
    } catch (e) {
      console.warn('⚠️ [DUEL FALLBACK] Querying DB questions failed, using procedural math generator:', e);
    }

    // 2. Procedural Math Generator (100% resilient)
    const questions = [];
    for (let i = 0; i < questionCount; i++) {
      const a = Math.floor(Math.random() * 20) + 5;
      const b = Math.floor(Math.random() * 15) + 2;
      const opType = i % 4;

      let content = '';
      let correctVal = 0;
      let explanation = '';

      if (opType === 0) {
        content = `¿Cuál es el resultado de ${a} + ${b}?`;
        correctVal = a + b;
        explanation = `${a} + ${b} = ${correctVal}`;
      } else if (opType === 1) {
        content = `¿Cuál es el producto de ${a} * ${b}?`;
        correctVal = a * b;
        explanation = `${a} * ${b} = ${correctVal}`;
      } else if (opType === 2) {
        const x = Math.floor(Math.random() * 10) + 2;
        const res = a + x;
        content = `Resuelve para x: x + ${a} = ${res}`;
        correctVal = x;
        explanation = `Restando ${a} en ambos miembros: x = ${res} - ${a} = ${correctVal}`;
      } else {
        const base = Math.floor(Math.random() * 6) + 2;
        const exp = 2;
        content = `¿Cuánto es ${base}^${exp}?`;
        correctVal = Math.pow(base, exp);
        explanation = `${base}^${exp} = ${base} * ${base} = ${correctVal}`;
      }

      const distractors = new Set<number>();
      while (distractors.size < 3) {
        const offset = (Math.floor(Math.random() * 7) + 1) * (Math.random() < 0.5 ? 1 : -1);
        const d = correctVal + offset;
        if (d !== correctVal && d >= 0) distractors.add(d);
      }

      const optionsArray = [
        { text: `${correctVal}`, content: `${correctVal}`, isCorrect: true },
        ...Array.from(distractors).map(d => ({ text: `${d}`, content: `${d}`, isCorrect: false }))
      ];

      questions.push({
        content,
        explanation,
        options: this.shuffleArray(optionsArray)
      });
    }

    return {
      title: `Duelo de ${topic || 'Matemáticas'}`,
      description: `Desafío directo de ${topic || 'Matemáticas'}`,
      questions
    };
  }

  private async startDuel(duelId: number) {
    const duelRecord = await db.query.duels.findFirst({ where: eq(duels.id, duelId) });
    if (!duelRecord) return;

    // Mark as ready/preparing
    await db.update(duels).set({ status: 'ready' }).where(eq(duels.id, duelId));

    this.broadcastToDuel(duelId, { type: 'duel:preparing', payload: { duelId } });
    this.broadcastDuelListToAdmins();

    let quizData: any;
    try {
      // Try generating AI Quiz using stored topic
      quizData = await generateAiQuizData({
        topicDescription: duelRecord.topic || "Duelo de velocidad matemática",
        categoryName: "Duelo",
        difficulty: "medium",
        questionCount: duelRecord.questionsCount
      });
    } catch (aiErr) {
      console.warn(`⚠️ [DUEL AI FALLBACK] AI quiz generation failed (${(aiErr as any)?.message}). Using DB/procedural fallback.`);
      quizData = await this.generateFallbackQuiz(duelRecord.topic || "Matemáticas", duelRecord.questionsCount);
    }

    try {
      // Persist quiz
      const result = await db.transaction(async (tx) => {
        const [newQuiz] = await tx.insert(quizzes).values({
          title: quizData.title,
          description: quizData.description,
          categoryId: 1, // Default category
          totalQuestions: quizData.questions.length,
          timeLimit: 300,
          difficulty: 'medium',
          isPublic: false,
          isAiGenerated: true,
          createdByUserId: null
        }).returning();

        const questionsWithIds = [];
        for (const q of quizData.questions) {
          const [createdQ] = await tx.insert(questionsTable).values({
            quizId: newQuiz.id,
            content: q.content,
            difficulty: 2,
            type: 'multiple_choice',
            points: 1,
            explanation: q.explanation
          }).returning();
          
          const shuffledOptions = this.shuffleArray([...q.options]);
          
          const createdAnswers = await tx.insert(answers).values(
            shuffledOptions.map((opt: any) => ({
              questionId: createdQ.id,
              content: opt.text || opt.content,
              isCorrect: opt.isCorrect
            }))
          ).returning();

          questionsWithIds.push({ ...createdQ, options: createdAnswers });
        }

        await tx.update(duels).set({ quizId: newQuiz.id, status: 'in_progress' }).where(eq(duels.id, duelId));
        return { quizId: newQuiz.id, questions: questionsWithIds };
      });

      // Initialize Room
      const challenger = await storage.getUser(duelRecord.challengerId);
      const receiver = await storage.getUser(duelRecord.receiverId);

      const room: DuelRoom = {
        id: duelId,
        challenger: { userId: duelRecord.challengerId, username: challenger!.name },
        receiver: { userId: duelRecord.receiverId, username: receiver!.name },
        status: 'in_progress',
        wager: duelRecord.wager,
        topic: duelRecord.topic || undefined,
        quizId: result.quizId,
        currentQuestionIndex: 0,
        questions: result.questions,
        questionsCount: duelRecord.questionsCount,
        scores: { [duelRecord.challengerId]: 0, [duelRecord.receiverId]: 0 },
        failedUserIds: [],
        questionStartTime: 0,
        bonusCredits: { [duelRecord.challengerId]: 0, [duelRecord.receiverId]: 0 },
        history: [],
        participantsGone: new Set(),
        currentRoundAnswers: [],
        spectators: new Set(),
        handicap: duelRecord.handicap as any || undefined
      };

      // Apply points handicap
      const pointsH = room.handicap?.points;
      if (pointsH && pointsH.value > 0) {
        const targetId = Number(pointsH.targetId);
        if (room.scores[targetId] !== undefined) {
          room.scores[targetId] = pointsH.value;
          console.log(`🎯 [HANDICAP] Initializing user ${targetId} with ${pointsH.value} points.`);
        } else {
          console.warn(`⚠️ [HANDICAP] Target user ${targetId} not found in scores. Keys:`, Object.keys(room.scores));
        }
      }

      this.activeDuels.set(duelId, room);
      this.broadcastDuelListToAdmins();
      
      console.log(`⚔️ [DUEL START] Room ${room.id}: ${room.challenger.username} vs ${room.receiver.username}. Handicap:`, room.handicap);

      // Start!
      this.sendToUser(room.challenger.userId, { 
        type: 'duel:start', 
        payload: { 
            questionsCount: room.questions.length,
            opponentName: room.receiver.username,
            challenger: { userId: room.challenger.userId, username: room.challenger.username },
            receiver: { userId: room.receiver.userId, username: room.receiver.username },
            duelId: room.id,
            topic: room.topic,
            handicap: room.handicap,
            scores: room.scores
        } 
      });

      this.sendToUser(room.receiver.userId, { 
        type: 'duel:start', 
        payload: { 
            questionsCount: room.questions.length,
            opponentName: room.challenger.username,
            challenger: { userId: room.challenger.userId, username: room.challenger.username },
            receiver: { userId: room.receiver.userId, username: room.receiver.username },
            duelId: room.id,
            topic: room.topic,
            handicap: room.handicap,
            scores: room.scores
        } 
      });

      setTimeout(() => this.sendNextQuestion(duelId), 3000);

    } catch (error) {
      console.error('Failed to initialize duel room:', error);
      // Mark duel as cancelled in DB
      await db.update(duels).set({ status: 'cancelled' }).where(eq(duels.id, duelId));
      // Notify both users directly by ID (room may not be in activeDuels yet)
      const errorMsg = { type: 'duel:error', payload: { message: 'Error al generar el duelo. Intenta de nuevo.', clearInvite: true } };
      this.sendToUser(duelRecord.challengerId, errorMsg);
      this.sendToUser(duelRecord.receiverId, errorMsg);
    }
  }

  private sendNextQuestion(duelId: number) {
    const room = this.activeDuels.get(duelId);
    if (!room || room.status === 'finished') return;
    if (room.currentQuestionIndex >= room.questions.length) {
        this.finishDuel(duelId);
        return;
    }

    room.roundTransitioning = false;
    room.failedUserIds = []; // Reset for new question
    room.currentRoundAnswers = []; // Reset selections

    const question = room.questions[room.currentQuestionIndex];
    console.log(`❓ [DUEL] Sending question ${room.currentQuestionIndex + 1}/${room.questions.length} for room ${duelId}`);
    
    room.questionStartTime = Date.now();

    this.broadcastToDuel(duelId, {
      type: 'duel:question',
      payload: {
        index: room.currentQuestionIndex,
        content: question.content,
        options: question.options.map((o: any) => ({ id: o.id, content: o.content })),
        scores: room.scores, // Safety sync
        startTime: room.questionStartTime,
        elapsedMs: 0
      }
    });
    this.broadcastDuelListToAdmins();

    // SERVER-SIDE TIMEOUT (Failsafe for stuck duels - Increased to 2h)
    if (this.duelTimers.has(duelId)) clearTimeout(this.duelTimers.get(duelId));
    this.duelTimers.set(duelId, setTimeout(() => this.handleQuestionTimeout(duelId, room.currentQuestionIndex), 7200000));
  }

  private handleQuestionTimeout(duelId: number, questionIndex: number) {
      const room = this.activeDuels.get(duelId);
      if (!room || room.status !== 'in_progress' || room.currentQuestionIndex !== questionIndex || room.roundTransitioning) return;
      room.roundTransitioning = true;

      console.log(`⏰ [TIMEOUT] Question ${questionIndex + 1} timed out for room ${duelId}. Forcing next...`);
      
      // Mark anyone who hasn't answered as failed if not already in failedUserIds
      const answerers = room.currentRoundAnswers.map(a => a.userId);
      if (!answerers.includes(room.challenger.userId)) room.failedUserIds.push(room.challenger.userId);
      if (!answerers.includes(room.receiver.userId)) room.failedUserIds.push(room.receiver.userId);

      // We treat it as if both failed
      this.broadcastToDuel(duelId, {
          type: 'duel:round_result',
          payload: {
              winnerId: null,
              scores: room.scores,
              correctAnswerId: room.questions[questionIndex].options.find((o: any) => o.isCorrect)?.id,
              answerId: null
          }
      });

      room.currentQuestionIndex++;
      setTimeout(() => this.sendNextQuestion(duelId), 2000);
  }

  private async processAnswer(userId: number, payload: { duelId: number; questionIndex: number; answerId: number }) {
    const { duelId, questionIndex, answerId } = payload;
    const room = this.activeDuels.get(duelId);
    if (!room || room.status !== 'in_progress' || room.currentQuestionIndex !== questionIndex || room.roundTransitioning) return;

    const isParticipant =
      Number(userId) === Number(room.challenger.userId) ||
      Number(userId) === Number(room.receiver.userId);
    if (!isParticipant) return;

    if (
      room.failedUserIds.includes(userId) ||
      room.currentRoundAnswers.some((a) => Number(a.userId) === Number(userId))
    ) {
      return;
    }

    // Enforce server-side time handicap delay (300ms network tolerance)
    if (room.handicap?.time && room.handicap.time.value > 0 && Number(room.handicap.time.targetId) !== Number(userId)) {
      const minWaitMs = Math.max(0, room.handicap.time.value * 1000 - 300);
      if (Date.now() - room.questionStartTime < minWaitMs) return;
    }

    const question = room.questions[questionIndex];
    const answer = question.options.find((o: any) => o.id === answerId);
    const correctAnswer = question.options.find((o: any) => o.isCorrect);

    // Track this selection
    room.currentRoundAnswers.push({ userId, answerId });

    if (answer?.isCorrect) {
        room.roundTransitioning = true;
        room.scores[userId]++;
        
        // Speed Bonus Logic (Updated to 4s)
        const timeTaken = Date.now() - room.questionStartTime;
        let speedBonus = false;
        if (timeTaken < 4000) {
            speedBonus = true;
            const opponentId = userId === room.challenger.userId ? room.receiver.userId : room.challenger.userId;
            room.bonusCredits[userId]++;
            room.bonusCredits[opponentId]--;
            console.log(`⚡ [SPEED BONUS] User ${userId} was fast! (+1 credit, -1 from ${opponentId})`);
        }

        this.broadcastToDuel(duelId, {
            type: 'duel:round_result',
            payload: {
                winnerId: userId,
                winnerName: userId === room.challenger.userId ? room.challenger.username : room.receiver.username,
                scores: room.scores,
                correctAnswerId: correctAnswer?.id,
                answerId: answerId,
                speedBonus: speedBonus
            }
        });

        this.broadcastDuelListToAdmins();

        // Save to history
        room.history.push({
            content: question.content,
            options: question.options.map((o: any) => ({
                id: o.id,
                content: o.content,
                isCorrect: o.isCorrect,
                selections: room.currentRoundAnswers
                    .filter(ans => ans.answerId === o.id)
                    .map(ans => ({
                        userId: ans.userId,
                        username: ans.userId === room.challenger.userId ? room.challenger.username : room.receiver.username
                    }))
            }))
        });

        // Delay before next question
        room.currentQuestionIndex++;

        // BARAJAR: Si un jugador ya ganó suficientes puntos o es la última pregunta, terminar
        const allFinished = room.currentQuestionIndex >= room.questions.length;
        
        // Failsafe: if opponent is offline, finish now instead of waiting
        const opponentId = userId === room.challenger.userId ? room.receiver.userId : room.challenger.userId;
        const opponentSocket = this.userSockets.get(opponentId);
        if (allFinished || !opponentSocket || opponentSocket.size === 0) {
            setTimeout(() => this.finishDuel(duelId), 1000);
        } else {
            setTimeout(() => this.sendNextQuestion(duelId), 3000);
        }
    } else {
        // Inform BOTH that someone failed
        if (!room.failedUserIds.includes(userId)) {
            room.failedUserIds.push(userId);
        }

        this.broadcastToDuel(duelId, { 
            type: 'duel:answer_feedback', 
            payload: { 
                userId, 
                answerId, 
                isCorrect: false,
                userName: userId === room.challenger.userId ? room.challenger.username : room.receiver.username
            } 
        });

        // Check if both users have now failed (or opponent is offline)
        const opponentId = userId === room.challenger.userId ? room.receiver.userId : room.challenger.userId;
        const opponentSocket = this.userSockets.get(opponentId);
        const opponentOffline = !opponentSocket || opponentSocket.size === 0;
        if (room.failedUserIds.length >= 2 || opponentOffline) {
            room.roundTransitioning = true;
            console.log(`🚫 [DUEL] Round ${questionIndex} ended (both failed or opponent offline). Moving on...`);
            this.broadcastToDuel(duelId, {
                type: 'duel:round_result',
                payload: {
                    winnerId: null, // No winner this round
                    scores: room.scores,
                    correctAnswerId: correctAnswer?.id,
                    answerId: null
                }
            });

            // Save to history (even if both failed)
            room.history.push({
                content: question.content,
                options: question.options.map((o: any) => ({
                    id: o.id,
                    content: o.content,
                    isCorrect: o.isCorrect,
                    selections: room.currentRoundAnswers
                        .filter(ans => ans.answerId === o.id)
                        .map(ans => ({
                            userId: ans.userId,
                            username: ans.userId === room.challenger.userId ? room.challenger.username : room.receiver.username
                        }))
                }))
            });

            room.currentQuestionIndex++;
            if (room.currentQuestionIndex >= room.questions.length || opponentOffline) {
                setTimeout(() => this.finishDuel(duelId), 1000);
            } else {
                setTimeout(() => this.sendNextQuestion(duelId), 3000);
            }
        }
    }
  }

  private async finishDuel(duelId: number, forcedWinnerId?: number) {
    if (this.duelTimers.has(duelId)) {
        clearTimeout(this.duelTimers.get(duelId)!);
        this.duelTimers.delete(duelId);
    }

    const room = this.activeDuels.get(duelId);
    if (!room || room.status === 'finished') return;
    room.status = 'finished';

    const s1 = room.scores[room.challenger.userId];
    const s2 = room.scores[room.receiver.userId];
    let winnerId = forcedWinnerId || null;
    
    if (!forcedWinnerId) {
        if (s1 > s2) winnerId = room.challenger.userId;
        else if (s2 > s1) winnerId = room.receiver.userId;
    }

    // Transactional Credit and Stats Update
    await db.transaction(async (tx) => {
        if (winnerId) {
            const loserId = winnerId === room.challenger.userId ? room.receiver.userId : room.challenger.userId;
            const winnerBonus = room.bonusCredits[winnerId] || 0;
            const finalWager = Math.max(0, room.wager + winnerBonus);

            // Loser pays credits (base + winner's speed bonuses), floored at 0
            await tx.execute(sql`UPDATE users SET hint_credits = GREATEST(0, hint_credits - ${finalWager}) WHERE id = ${loserId}`);
            // Winner gets credits AND +1 win
            await tx.execute(sql`UPDATE users SET hint_credits = hint_credits + ${finalWager}, duel_wins = duel_wins + 1 WHERE id = ${winnerId}`);
            
            console.log(`🏆 [DUEL END] Winner: ${winnerId} (+${finalWager} credits, +1 win), Loser: ${loserId} (-${finalWager} credits)`);
            
            room.wager = finalWager; // Store final amount for broadcast
            (room as any).winnerBonus = winnerBonus;
        }

        await tx.update(duels).set({
            status: 'finished',
            scores: room.scores,
            winnerId
        }).where(eq(duels.id, duelId));

        // Update friendship persistent score
        if (winnerId) {
          const u1 = room.challenger.userId;
          const u2 = room.receiver.userId;
          const [rel] = await tx.select().from(friendships).where(
            or(
              and(eq(friendships.userId, u1), eq(friendships.friendId, u2)),
              and(eq(friendships.userId, u2), eq(friendships.friendId, u1))
            )
          );

          if (rel && rel.status === 'accepted') {
            if (rel.userId === winnerId) {
              await tx.update(friendships).set({ userWins: rel.userWins + 1 }).where(eq(friendships.id, rel.id));
            } else {
              await tx.update(friendships).set({ friendWins: rel.friendWins + 1 }).where(eq(friendships.id, rel.id));
            }
            console.log(`📈 [SOCIAL] Updated friendship ${rel.id} score for winner ${winnerId}`);
          }
        }
    });

    // Update global daily streak for both duelists
    storage.recordDailyActivity(room.challenger.userId).catch((e) => console.error("Streak update error (duel challenger):", e));
    storage.recordDailyActivity(room.receiver.userId).catch((e) => console.error("Streak update error (duel receiver):", e));

    const winnerName = winnerId ? (winnerId === room.challenger.userId ? room.challenger.username : room.receiver.username) : null;
    const finalResults = {
        winnerId,
        winnerName,
        scores: room.scores,
        wager: room.wager,
        speedBonuses: (room as any).winnerBonus || 0,
        bonusSummary: room.bonusCredits,
        history: room.history,
        challengerName: room.challenger.username,
        receiverName: room.receiver.username
    };

    room.finalResults = finalResults;

    this.broadcastToDuel(duelId, {
        type: 'duel:end',
        payload: finalResults
    });

    // Mark room as finished in memory so recovery won't re-send stale state
    room.status = 'finished';
    this.broadcastDuelListToAdmins();

    // Safety timeout: cleanup even if nobody calls leaveResults
    setTimeout(() => this.cleanupDuelQuiz(duelId), 120_000);
  }

  private async handleLeaveResults(userId: number, payload: { duelId: number }) {
    const { duelId } = payload;
    const room = this.activeDuels.get(duelId);
    if (!room) return;

    // Only process finished rooms
    if (room.status !== 'finished') return;

    room.participantsGone.add(userId);
    console.log(`👋 [DUEL] User ${userId} left results. Gone: ${room.participantsGone.size}/2`);

    if (room.participantsGone.size >= 2) {
        await this.cleanupDuelQuiz(duelId);
    }
  }

  private async handleAbandonDuel(userId: number, payload: { duelId: number }, socket: WebSocket) {
    const { duelId } = payload;
    const room = this.activeDuels.get(duelId);
    
    if (room) {
        // If it's just a spectator leaving, don't destroy the room or notify players
        if (room.spectators.has(socket)) {
            room.spectators.delete(socket);
            console.log(`👁️ [SPECTATE] Admin ${userId} stopped spectating room ${duelId}`);
            return;
        }

        const isParticipant =
            Number(userId) === Number(room.challenger.userId) ||
            Number(userId) === Number(room.receiver.userId);
        if (!isParticipant) return;

        console.log(`👋 [ABANDON] User ${userId} abandoned duel ${duelId}.`);

        if (room.status === 'in_progress') {
            const winnerId = userId === room.challenger.userId ? room.receiver.userId : room.challenger.userId;
            console.log(`🏳️ [FORCED WIN] Awarding victory to ${winnerId} because ${userId} left.`);
            await this.finishDuel(duelId, winnerId);
            return;
        }
        
        const isFinished = room.status === 'finished';
        await db.update(duels).set({ status: isFinished ? 'finished' : 'cancelled' }).where(eq(duels.id, duelId));
        
        if (!isFinished) {
            this.broadcastToDuel(duelId, { 
                type: 'duel:error', 
                payload: { message: 'El oponente ha abandonado el duelo.' } 
            });
        }
        
        room.status = 'finished';
        this.activeDuels.delete(duelId);
        this.broadcastDuelListToAdmins();
        
        if (this.duelTimers.has(duelId)) {
            clearTimeout(this.duelTimers.get(duelId)!);
            this.duelTimers.delete(duelId);
        }
    } else {
        // Handle cancelling pre-start ('inviting') duels not yet in activeDuels
        const numericDuelId = Number(duelId);
        if (!Number.isFinite(numericDuelId) || numericDuelId <= 0) return;
        const duelRecord = await db.query.duels.findFirst({ where: eq(duels.id, numericDuelId) });
        if (!duelRecord || duelRecord.status !== 'inviting') return;
        const isParticipant =
            Number(userId) === Number(duelRecord.challengerId) ||
            Number(userId) === Number(duelRecord.receiverId);
        if (!isParticipant) return;

        this.pendingDuelTurn.delete(numericDuelId);
        await db.update(duels).set({ status: 'cancelled' }).where(eq(duels.id, numericDuelId));
        const rejectMsg = {
            type: 'duel:rejected',
            payload: { duelId: numericDuelId, receiverId: duelRecord.receiverId, cancelledBy: userId }
        };
        this.sendToUser(duelRecord.challengerId, rejectMsg);
        this.sendToUser(duelRecord.receiverId, rejectMsg);
        this.broadcastDuelListToAdmins();
    }
  }

  private async cleanupDuelQuiz(duelId: number) {
    const room = this.activeDuels.get(duelId);
    if (!room) return;

    if (room.quizId) {
        console.log(`🧹 [CLEANUP] Deleting ephemeral quiz ${room.quizId} for finished duel ${duelId}`);
        await storage.deleteQuiz(room.quizId);
    }

    this.activeDuels.delete(duelId);
    this.broadcastDuelListToAdmins();
  }

  private async processChatMessage(senderId: number, payload: { receiverId: number; content: string }) {
    const receiverId = Number(payload.receiverId);
    const content = typeof payload.content === 'string' ? payload.content.trim() : '';

    if (!receiverId) {
      console.warn(`[Chat] Invalid payload from ${senderId}:`, payload);
      return;
    }
    if (!content) {
      this.sendToUser(senderId, {
        type: 'chat:error',
        payload: { message: 'El mensaje no puede estar vacío.', receiverId },
      });
      return;
    }
    if (content.length > 2000) {
      this.sendToUser(senderId, {
        type: 'chat:error',
        payload: { message: 'El mensaje es demasiado largo (máximo 2000 caracteres).', receiverId },
      });
      return;
    }

    try {
      const check = await canUsersChat(Number(senderId), receiverId);
      if (!check.allowed) {
        this.sendToUser(senderId, {
          type: 'chat:error',
          payload: {
            message: check.reason || 'No tienes permiso para enviar mensajes a este usuario.',
            receiverId,
          },
        });
        return;
      }

      const message = await storage.saveChatMessage(Number(senderId), receiverId, content);
      
      // Notify sender
      this.sendToUser(senderId, {
        type: 'chat:receive',
        payload: message
      });

      // Notify receiver if online
      this.sendToUser(receiverId, {
        type: 'chat:receive',
        payload: message
      });
    } catch (error) {
      console.error('[Chat] Error saving/sending message:', error);
    }
  }

  private async processChatEdit(senderId: number, payload: { messageId: number; content: string }) {
    const content = typeof payload.content === 'string' ? payload.content.trim() : '';
    if (!content) {
      this.sendToUser(senderId, { type: 'chat:error', payload: { message: 'El mensaje no puede estar vacío.' } });
      return;
    }
    if (content.length > 2000) {
      this.sendToUser(senderId, { type: 'chat:error', payload: { message: 'El mensaje es demasiado largo (máximo 2000 caracteres).' } });
      return;
    }
    try {
      const updated = await storage.editChatMessage(payload.messageId, senderId, content);
      if (updated) {
        const msg = { type: 'chat:edited', payload: updated };
        this.sendToUser(updated.senderId, msg);
        this.sendToUser(updated.receiverId, msg);
      }
    } catch (error: any) {
      this.sendToUser(senderId, { type: 'chat:error', payload: { message: error.message } });
    }
  }

  private async processChatDelete(senderId: number, payload: { messageId: number }) {
    try {
      const [message] = await db.select().from(messages).where(eq(messages.id, payload.messageId));
      if (!message) return;
      
      const success = await storage.deleteChatMessage(payload.messageId, senderId);
      if (success) {
        const msg = { type: 'chat:deleted', payload: { id: payload.messageId, senderId: message.senderId, receiverId: message.receiverId } };
        this.sendToUser(message.senderId, msg);
        this.sendToUser(message.receiverId, msg);
      }
    } catch (error: any) {
      this.sendToUser(senderId, { type: 'chat:error', payload: { message: error.message } });
    }
  }

  public broadcastToUser(userId: number, message: any) {
    this.sendToUser(userId, message);
  }

  private sendToUser(userId: number, message: any) {
    const sockets = this.userSockets.get(userId);
    if (!sockets || sockets.size === 0) return;
    
    const messageStr = JSON.stringify(message);
    sockets.forEach(socket => {
        if (socket.readyState === WebSocket.OPEN) {
            socket.send(messageStr);
        }
    });
  }

  private broadcastToDuel(duelId: number, message: any) {
    const room = this.activeDuels.get(duelId);
    if (room) {
      this.sendToUser(room.challenger.userId, message);
      this.sendToUser(room.receiver.userId, message);
      
      // Also send to spectators
      const messageStr = JSON.stringify(message);
      room.spectators.forEach(ws => {
          if (ws.readyState === WebSocket.OPEN) {
              ws.send(messageStr);
          }
      });
    } else {
        // Fallback for negotiation where room isn't in memory yet
        db.query.duels.findFirst({ where: eq(duels.id, duelId) }).then(duel => {
            if (duel) {
                this.sendToUser(duel.challengerId, message);
                this.sendToUser(duel.receiverId, message);
            }
        });
    }
  }

  private broadcastToManaged(challengeId: number, message: any) {
    const room = this.activeManagedChallenges.get(challengeId);
    if (!room) return;

    for (const player of room.players.values()) {
        this.sendToUser(player.userId, message);
    }

    if (room.adminId) {
        this.sendToUser(room.adminId, message);
    }
  }

  private sendSyncState(userId: number, room: DuelRoom) {
    const isChallenger = room.challenger.userId === userId;
    const opponentName = isChallenger ? room.receiver.username : room.challenger.username;
    const curQ = room.questions[room.currentQuestionIndex];
    const allWrongAnswers = (room.currentRoundAnswers || [])
      .filter((a) => {
        const opt = curQ?.options?.find((o: any) => Number(o.id) === Number(a.answerId));
        return opt && !opt.isCorrect;
      })
      .map((a) => ({
        userId: a.userId,
        answerId: a.answerId,
        userName: Number(a.userId) === Number(room.challenger.userId) ? room.challenger.username : room.receiver.username,
      }));

    const payload = {
        duelId: room.id,
        status: room.status,
        opponentName,
        challenger: { userId: room.challenger.userId, username: room.challenger.username },
        receiver: { userId: room.receiver.userId, username: room.receiver.username },
        questionsCount: room.questions.length,
        currentQuestion: {
            index: room.currentQuestionIndex,
            content: curQ?.content || "",
            options: (curQ?.options || []).map((o: any) => ({ id: o.id, content: o.content })),
            startTime: room.questionStartTime,
            elapsedMs: Math.max(0, Date.now() - (room.questionStartTime || Date.now()))
        },
        allWrongAnswers,
        scores: room.scores,
        topic: room.topic,
        history: room.history,
        wager: room.wager,
        handicap: room.handicap
    };

    this.sendToUser(userId, { type: 'duel:sync', payload });
  }

  private broadcastDuelListToAdmins() {
    if (this.adminSockets.size === 0) return;

    const duelList = Array.from(this.activeDuels.values()).map(room => ({
        id: room.id,
        challengerId: room.challenger.userId,
        receiverId: room.receiver.userId,
        challengerName: room.challenger.username,
        receiverName: room.receiver.username,
        status: room.status,
        topic: room.topic,
        wager: room.wager,
        currentQuestionIndex: room.currentQuestionIndex,
        questionsCount: room.questions.length,
        scores: room.scores
    }));

    const message = JSON.stringify({ type: 'admin:duel_list', payload: duelList });
    let sentCount = 0;
    this.adminSockets.forEach(ws => {
        if (ws.readyState === WebSocket.OPEN) {
            ws.send(message);
            sentCount++;
        }
    });

    if (sentCount > 0) {
        console.log(`📡 [ADMIN] Broadcasted active duel list to ${sentCount} admins`);
    }
  }

  private async handleAdminSpectate(userId: number, payload: { duelId: number }, socket: WebSocket) {
    const user = await storage.getUser(userId);
    if (!user || user.role !== 'admin') return;

    const { duelId } = payload;
    const room = this.activeDuels.get(duelId);
    if (!room) return;

    room.spectators.add(socket);
    console.log(`👁️ [SPECTATE] Admin ${user.username} started spectating duel ${duelId}`);
    
    // Send initial state to the spectator
    this.sendSyncStateToSpectator(socket, room);
  }

  private sendSyncStateToSpectator(socket: WebSocket, room: DuelRoom) {
    const payload = {
        duelId: room.id,
        status: room.status,
        opponentName: room.receiver.username, // Just for UI structure, they see both anyway
        challenger: { userId: room.challenger.userId, username: room.challenger.username },
        receiver: { userId: room.receiver.userId, username: room.receiver.username },
        challengerName: room.challenger.username,
        receiverName: room.receiver.username,
        questionsCount: room.questions.length,
        currentQuestion: {
            index: room.currentQuestionIndex,
            content: room.questions[room.currentQuestionIndex]?.content || "",
            options: (room.questions[room.currentQuestionIndex]?.options || []).map((o: any) => ({ id: o.id, content: o.content }))
        },
        scores: room.scores,
        topic: room.topic,
        history: room.history,
        wager: room.wager,
        finalResults: room.finalResults,
        isSpectator: true
    };

    if (socket.readyState === WebSocket.OPEN) {
        socket.send(JSON.stringify({ type: 'duel:sync', payload }));
    }
  }

  // --- Managed Challenge Methods ---

  private async handleManagedCreate(adminId: number, payload: any) {
    const { studentIds: rawStudentIds, wager, creditsMode, prizeConfig, advantages = {}, quizConfig, questionsCount = 10 } = payload;
    const safeWager = Math.max(0, Math.floor(Number(wager) || 0));
    const safeQuestionsCount = Math.max(5, Math.min(12, Math.floor(Number(questionsCount) || 10)));
    const safeWinners: { 1: number; 2: number; 3: number } = {
      1: Math.max(0, Math.floor(Number(prizeConfig?.winners?.[1]) || 0)),
      2: Math.max(0, Math.floor(Number(prizeConfig?.winners?.[2]) || 0)),
      3: Math.max(0, Math.floor(Number(prizeConfig?.winners?.[3]) || 0)),
    };
    const safeLosers: Record<number, number> = {};
    if (prizeConfig?.losers && typeof prizeConfig.losers === 'object') {
      for (const [uid, amt] of Object.entries(prizeConfig.losers)) {
        const numericUid = Number(uid);
        if (Number.isFinite(numericUid) && numericUid > 0) {
          safeLosers[numericUid] = Math.max(0, Math.floor(Number(amt) || 0));
        }
      }
    }
    const safePrizeConfig = { winners: safeWinners, losers: safeLosers };
    const safeCreditsMode: 'redistribute' | 'system_pay' =
      creditsMode === 'redistribute' ? 'redistribute' : 'system_pay';

    const actor = await storage.getUser(adminId);
    if (!actor || (actor.role !== 'admin' && actor.role !== 'teacher')) {
      this.sendToUser(adminId, { type: 'managed:error', payload: { message: 'No autorizado para crear retos gestionados.' } });
      return;
    }

    let studentIds: number[] = Array.isArray(rawStudentIds) ? rawStudentIds.map(Number).filter((n) => Number.isFinite(n) && n > 0) : [];
    if (actor.role === 'teacher') {
      const accessible = (await getAccessibleStudentIds({ id: actor.id, role: actor.role })) || new Set<number>();
      studentIds = studentIds.filter((sid) => accessible.has(sid));
      if (studentIds.length === 0) {
        this.sendToUser(adminId, { type: 'managed:error', payload: { message: 'Solo puedes invitar estudiantes de tus grupos activos.' } });
        return;
      }
    }
    
    // Cleanly cancel any existing active managed challenges for this admin to avoid ghost states
    const existingChallenges = Array.from(this.activeManagedChallenges.entries())
        .filter(([_, room]) => room.adminId === adminId);
        
    for (const [id, oldRoom] of existingChallenges) {
        console.log(`♻️ [MANAGED CLEANUP] Replacing previous active challenge ${id} for admin ${adminId}`);
        if (oldRoom.pendingTimerId) {
            clearTimeout(oldRoom.pendingTimerId);
            oldRoom.pendingTimerId = undefined;
        }
        const cancelMsg = {
            type: 'managed:deleted',
            payload: {
                challengeId: id,
                adminName: actor.name || actor.username || (actor.role === 'teacher' ? 'Tu Profesor' : 'El Administrador'),
                message: actor.role === 'teacher'
                    ? 'El profesor reemplazó este reto por uno nuevo.'
                    : 'El administrador reemplazó este reto por uno nuevo.'
            }
        };
        for (const player of oldRoom.players.values()) {
            this.sendToUser(player.userId, cancelMsg);
        }
        this.activeManagedChallenges.delete(id);
        if (oldRoom.status !== 'finished') {
            await storage.deleteManagedChallenge(id).catch(() => {});
        }
    }

    
    // Extract actual config from the nested quizConfig object
    const quizId = quizConfig?.type === 'database' ? Number(quizConfig.quizId) : null;
    const aiTopic = quizConfig?.type === 'ai' ? quizConfig.topic : null;
    const aiInstructions = quizConfig?.type === 'ai' ? quizConfig.instructions : null;

    let dbQuizTitle: string | null = null;
    if (quizId) {
      const dbQuiz = await storage.getQuiz(quizId);
      if (!dbQuiz) {
        this.sendToUser(adminId, { type: 'managed:error', payload: { message: 'El cuestionario seleccionado no existe.' } });
        return;
      }
      if (
        actor.role === 'teacher' &&
        !dbQuiz.isPublic &&
        dbQuiz.createdByUserId != null &&
        Number(dbQuiz.createdByUserId) !== Number(actor.id)
      ) {
        this.sendToUser(adminId, { type: 'managed:error', payload: { message: 'No tienes permiso sobre este cuestionario.' } });
        return;
      }
      dbQuizTitle = dbQuiz.title;
    }
    const displayTopic = aiTopic || dbQuizTitle || "Reto Grupal";
    
    try {
      const challenge = await storage.createManagedChallenge({
        adminId,
        quizId: quizId || null,
        aiTopic: aiTopic || null,
        wager: safeWager,
        creditsMode: safeCreditsMode,
        questionsCount: safeQuestionsCount,
        prizeConfig: safePrizeConfig,
        status: 'pending'
      });

      const playerMap = new Map<number, ManagedChallengePlayer>();
      const invitedUsers = studentIds.length > 0
        ? await db.select().from(users).where(inArray(users.id, studentIds))
        : [];
      const userById = new Map(invitedUsers.map((u) => [Number(u.id), u]));

      const participantRows: Array<{
        challengeId: number;
        userId: number;
        status: string;
        pointsHandicap: number;
        timeHandicap: number;
      }> = [];

      for (const studentId of studentIds) {
        const user = userById.get(Number(studentId));
        if (user) {
          const playerAdvantage = advantages[studentId] || { points: 0, timeDelay: 0 };
          const pointsHandicap = Math.max(0, Number(playerAdvantage.points || 0));
          const timeHandicap = Math.max(0, Number(playerAdvantage.timeDelay || 0));

          participantRows.push({
            challengeId: challenge.id,
            userId: studentId,
            status: 'pending',
            pointsHandicap,
            timeHandicap
          });

          playerMap.set(studentId, {
            userId: studentId,
            username: user.name,
            status: 'pending',
            score: pointsHandicap,
            currentIndex: 0,
            pointsHandicap,
            timeHandicap
          });
        }
      }

      if (participantRows.length > 0) {
        await db.insert(managedChallengeParticipants).values(participantRows);
      }

      const participantsSummary = (studentIds as number[]).map((sId: number) => {
        const p = playerMap.get(sId);
        return {
          userId: sId,
          username: p?.username || "Jugador",
          pointsAdvantage: p?.pointsHandicap || 0,
          timeAdvantage: p?.timeHandicap || 0
        };
      });

      // Notify students with enriched participants and advantages
      for (const studentId of studentIds) {
        if (playerMap.has(studentId)) {
          this.sendToUser(studentId, {
            type: 'managed:invited',
            payload: {
              challengeId: challenge.id,
              adminName: actor.name || (actor.role === 'teacher' ? 'Tu Profesor' : 'Administrador'),
              creatorRole: actor.role,
              wager: safeWager,
              creditsMode: safeCreditsMode,
              prizeConfig: safePrizeConfig,
              topic: displayTopic,
              participantIds: studentIds,
              participants: participantsSummary
            }
          });
        }
      }

      const PENDING_TIMEOUT_MS = 60000; // 60s timeout if nobody responds
      const pendingExpiresAt = Date.now() + PENDING_TIMEOUT_MS;

      const room: ManagedChallengeRoom = {
        id: challenge.id,
        adminId,
        adminSocket: null,
        players: playerMap,
        status: 'pending',
        wager: safeWager,
        creditsMode: safeCreditsMode,
        questionsCount: safeQuestionsCount,
        prizeConfig: safePrizeConfig,
        quizId: quizId || undefined,
        currentQuestionIndex: 0,
        questions: [],
        questionStartTime: 0,
        history: [],
        topic: displayTopic,
        instructions: aiInstructions || undefined,
        failedUserIds: [],
        currentRoundAnswers: [],
        bonusCredits: {},
        roundTransitioning: false,
        pendingExpiresAt,
        pendingTimerId: setTimeout(async () => {
            await this.checkManagedPendingTimeout(challenge.id);
        }, PENDING_TIMEOUT_MS)
      };

      this.activeManagedChallenges.set(challenge.id, room);
      this.broadcastManagedChallengeListToAdmins();

      // IMPORTANT: Send full sync to the admin so their UI transitions to the monitoring lobby
      this.sendToUser(adminId, {
          type: 'managed:sync',
          payload: {
              challengeId: room.id,
              topic: room.topic || "Reto Grupal",
              status: room.status,
              pendingExpiresAt: room.pendingExpiresAt,
              players: Array.from(room.players.values()).map(p => ({
                  userId: p.userId,
                  username: p.username,
                  status: p.status,
                  score: p.score,
                  pointsHandicap: p.pointsHandicap,
                  timeHandicap: p.timeHandicap
              })),
              scores: Object.fromEntries(Array.from(room.players.values()).map(p => [p.userId, p.score])),
              currentQuestionIndex: room.currentQuestionIndex,
              questionsCount: room.questions.length
          }
      });

      this.sendToUser(adminId, {
          type: 'managed:created',
          payload: { challengeId: challenge.id }
      });
    } catch (error) {
      console.error('❌ [MANAGED CRITICAL] Error creating challenge:', error);
    }
  }

  private async handleManagedRespond(userId: number, payload: { challengeId: number; action: 'accept' | 'abandon' }) {
    const { challengeId, action } = payload;
    const room = this.activeManagedChallenges.get(challengeId);
    if (!room || room.status !== 'pending') return;

    const player = room.players.get(userId);
    if (!player) return;

    player.status = action === 'accept' ? 'ready' : 'abandoned';

    const updateMsg = {
        type: 'managed:player_update',
        payload: {
            challengeId,
            userId,
            status: player.status,
            username: player.username
        }
    };

    // Notify everyone including Admin immediately from memory
    this.broadcastToManaged(challengeId, updateMsg);

    // Single direct DB update without JOIN/SELECT
    await db.update(managedChallengeParticipants)
      .set({ status: player.status })
      .where(and(
        eq(managedChallengeParticipants.challengeId, challengeId),
        eq(managedChallengeParticipants.userId, userId)
      ));

    // If ALL participants have explicitly abandoned/ignored, cancel automatically immediately
    if (room.status === 'pending') {
        const allAbandoned = Array.from(room.players.values()).every(p => p.status === 'abandoned');
        if (allAbandoned) {
            console.log(`🚫 [MANAGED ALL ABANDONED] All participants rejected challenge ${challengeId}. Auto-cancelling immediately...`);
            await this.cancelManagedChallengeAutomatically(challengeId, 'Todos los participantes rechazaron la invitación al reto.');
        }
    }
  }

  private async handleManagedStart(adminId: number, payload: { challengeId: number }) {
    const { challengeId } = payload;
    const room = this.activeManagedChallenges.get(challengeId);
    if (!room || room.adminId !== adminId || room.status !== 'pending') return;

    if (room.pendingTimerId) {
        clearTimeout(room.pendingTimerId);
        room.pendingTimerId = undefined;
    }

    // NEW: Remove anyone who hasn't accepted (status !== 'ready') before starting
    const pendingParticipants = Array.from(room.players.entries())
        .filter(([_, p]) => p.status !== 'ready');
    
    for (const [uid, _] of pendingParticipants) {
        console.log(`👋 [MANAGED START] Removing pending player ${uid} from challenge ${challengeId}`);
        room.players.delete(uid);
        // Clear their invitation on the client side with a friendly message
        this.sendToUser(uid, { 
            type: 'managed:error', 
            payload: { message: 'El reto ha comenzado y ya no puedes unirte. ¡Acepta más rápido la próxima!' } 
        });
    }

    if (room.players.size === 0) {
        this.sendToUser(adminId, { type: 'managed:error', payload: { message: 'No hay suficientes participantes listos para comenzar.' } });
        return;
    }

    // Rescale 'redistribute' prize pool to match only the students who actually joined
    if (room.creditsMode === 'redistribute' && room.prizeConfig?.winners && room.prizeConfig?.losers) {
        const actualPot = Array.from(room.players.keys()).reduce(
            (sum, uid) => sum + Math.max(0, Number(room.prizeConfig.losers[uid] || 0)),
            0
        );
        const slots = Math.min(3, room.players.size);
        let origActiveSum = 0;
        let origTotalSum = 0;
        for (let r = 1; r <= 3; r++) {
            const val = Math.max(0, Number(room.prizeConfig.winners[r] || 0));
            origTotalSum += val;
            if (r <= slots) origActiveSum += val;
        }
        if (origTotalSum !== actualPot || origActiveSum !== actualPot) {
            const scaledWinners: Record<number, number> = { 1: 0, 2: 0, 3: 0 };
            if (slots === 1) {
                scaledWinners[1] = actualPot;
            } else if (origActiveSum > 0) {
                let assigned = 0;
                for (let r = 1; r <= slots; r++) {
                    const orig = Math.max(0, Number(room.prizeConfig.winners[r] || 0));
                    const share = Math.floor((actualPot * orig) / origActiveSum);
                    scaledWinners[r] = share;
                    assigned += share;
                }
                scaledWinners[1] += Math.max(0, actualPot - assigned);
            } else {
                scaledWinners[1] = actualPot;
            }
            room.prizeConfig = { ...room.prizeConfig, winners: scaledWinners };
        }
    }

    room.status = 'ready';
    await storage.updateManagedChallenge(challengeId, { status: 'ready' });

    // BROADCAST PREPARING EARLY! So students see tips while AI generates questions
    this.broadcastToManaged(challengeId, {
        type: 'managed:preparing',
        payload: { challengeId }
    });
    try {
      let questionsList: any[] = [];
      if (room.quizId) {
          const qs = await storage.getQuestionsByQuiz(room.quizId);
          if (qs.length > 0) {
              const allOpts = await db.select().from(answers).where(inArray(answers.questionId, qs.map((q) => q.id)));
              const optsByQuestion = new Map<number, any[]>();
              for (const opt of allOpts) {
                  const list = optsByQuestion.get(opt.questionId);
                  if (list) list.push(opt);
                  else optsByQuestion.set(opt.questionId, [opt]);
              }
              for (const q of qs) {
                  const opts = optsByQuestion.get(q.id);
                  if (opts && opts.length >= 2) {
                      questionsList.push({
                          ...q,
                          imageUrl: q.imageUrl || null,
                          options: this.shuffleArray([...opts]),
                      });
                  }
              }
          }
      } else if (room.topic) {
          let quizData: any;
          const fullTopicDescription = room.instructions
              ? `${room.topic}\n\nInstrucciones específicas adicionales:\n${room.instructions}`
              : room.topic;

          try {
              quizData = await generateAiQuizData({
                  topicDescription: fullTopicDescription,
                  categoryName: "Reto Grupal",
                  difficulty: "medium",
                  questionCount: room.questionsCount || 8
              });
          } catch (aiErr) {
              console.warn(`⚠️ [MANAGED AI FALLBACK] AI quiz generation failed (${(aiErr as any)?.message}). Falling back to DB/procedural questions.`);
              quizData = await this.generateFallbackQuiz(room.topic, room.questionsCount || 8);
          }
          // MAP OPTIONS CAREFULLY & ENSURE ZERO DUPLICATES
          questionsList = quizData.questions.map((q: any, qIdx: number) => {
              const rawOptions = q.options.map((opt: any, idx: number) => ({
                  id: qIdx * 10 + idx + 1,
                  content: typeof opt === 'string' ? opt : (opt.content || opt.text),
                  isCorrect: typeof opt === 'string' ? (opt === q.correctAnswer) : !!opt.isCorrect
              }));

              // Extra defense against duplicates:
              const seen = new Set<string>();
              const deduplicatedOptions = rawOptions.map((opt: any, idx: number) => {
                  let text = String(opt.content || '').trim();
                  const key = text.replace(/^¡\s*/, '¡').replace(/\s*¡$/, '¡').replace(/\s+/g, ' ').toLowerCase();
                  if (seen.has(key)) {
                      // Duplicate detected!
                      if (!opt.isCorrect) {
                          text = text.includes('¡') ? text.replace(/¡(.*?)¡/, '¡$1 + 1¡') : `${text} + 1`;
                      }
                  }
                  seen.add(text.replace(/^¡\s*/, '¡').replace(/\s*¡$/, '¡').replace(/\s+/g, ' ').toLowerCase());
                  return { ...opt, id: qIdx * 10 + idx + 1, content: text };
              });
              
              return {
                  id: Math.floor(Math.random() * 1000000), // Random ID for the question
                  content: q.content,
                  options: this.shuffleArray(deduplicatedOptions)
              };
          });
      }

      // Limit questions to questionsCount if we have more
      if (questionsList.length > room.questionsCount) {
          questionsList = questionsList.slice(0, room.questionsCount);
      }

      // Abort if the challenge was cancelled/replaced while questions were loading or generating
      if (this.activeManagedChallenges.get(challengeId) !== room) {
          console.log(`🛑 [MANAGED START] Challenge ${challengeId} was cancelled while preparing. Aborting start.`);
          return;
      }
      
      room.questions = questionsList;
      
      if (questionsList.length === 0) {
          console.warn('⚠️ [MANAGED] Attempted to start challenge with 0 questions. Topic:', room.topic);
          this.broadcastToManaged(challengeId, { 
              type: 'managed:error', 
              payload: { message: 'No se pudieron generar preguntas válidas. Revisa el tema o cuestionario e intenta de nuevo.' } 
          });
          room.status = 'pending'; // Reset status
          await storage.updateManagedChallenge(challengeId, { status: 'pending' });
          return;
      }

      room.status = 'in_progress';
      await storage.updateManagedChallenge(challengeId, { status: 'in_progress' });
      room.currentQuestionIndex = 0;
      room.failedUserIds = [];
      room.currentRoundAnswers = [];

      const startMsg = {
          type: 'managed:started',
          payload: {
              challengeId,
              questionsCount: questionsList.length,
              topic: room.topic || "Cuestionario",
              players: Array.from(room.players.values()).map(p => ({
                  userId: p.userId,
                  username: p.username,
                  status: p.status,
                  score: p.score,
                  pointsHandicap: p.pointsHandicap,
                  timeHandicap: p.timeHandicap
              }))
          }
      };

      // Notify everyone about start
      this.broadcastToManaged(challengeId, startMsg);


      // Synchronized first question after 1.5s (just enough to see the preparing countdown)
      setTimeout(() => this.sendNextManagedQuestion(challengeId), 1500);
    } catch (error) {
      console.error('❌ [MANAGED] Error starting challenge:', error);
      if (this.activeManagedChallenges.get(challengeId) !== room) return;
      room.status = 'pending';
      await storage.updateManagedChallenge(challengeId, { status: 'pending' }).catch(() => {});
      this.broadcastToManaged(challengeId, { type: 'managed:error', payload: { message: 'Error al iniciar el reto. Intenta de nuevo.' } });
    }
  }

  private sendNextManagedQuestion(challengeId: number) {
    const room = this.activeManagedChallenges.get(challengeId);
    if (!room || room.status !== 'in_progress') return;
    if (room.currentQuestionIndex >= room.questions.length) {
        this.finishManagedChallenge(challengeId);
        return;
    }

    room.failedUserIds = [];
    room.currentRoundAnswers = [];
    room.roundTransitioning = false;
    room.questionStartTime = Date.now();

    const question = room.questions[room.currentQuestionIndex];
    const msg = {
        type: 'managed:question',
        payload: {
            index: room.currentQuestionIndex,
            content: question.content,
            imageUrl: question.imageUrl || null,
            options: question.options.map((o: any) => ({ id: o.id, content: o.content })),
            questionsCount: room.questions.length,
            startTime: room.questionStartTime,
            elapsedMs: 0,
            scores: Object.fromEntries(Array.from(room.players.values()).map(p => [p.userId, p.score]))
        }
    };

    console.log(`❓ [MANAGED SYNC] Sending question ${room.currentQuestionIndex + 1}/${room.questions.length} to everyone in ${challengeId}`);
    this.broadcastToManaged(challengeId, msg);
    
    // Also notify Admin WITH Correct Answers
    const adminMsg = {
        ...msg,
        payload: {
            ...msg.payload,
            options: question.options.map((o: any) => ({ 
                id: o.id, 
                content: o.content,
                isCorrect: o.isCorrect
            }))
        }
    };
    this.sendToUser(room.adminId, adminMsg);
  }

  private async processManagedAnswer(userId: number, payload: { challengeId: number; questionIndex: number; answerId: number }) {
    const { challengeId, questionIndex, answerId } = payload;
    const room = this.activeManagedChallenges.get(challengeId);
    if (!room || room.status !== 'in_progress' || room.roundTransitioning || room.currentQuestionIndex !== questionIndex) return;

    const player = room.players.get(userId);
    if (!player || player.status !== 'ready') return;

    // Enforce server-side time handicap delay (300ms network tolerance)
    if (player.timeHandicap > 0) {
      const minWaitMs = Math.max(0, player.timeHandicap * 1000 - 300);
      if (Date.now() - room.questionStartTime < minWaitMs) return;
    }

    const question = room.questions[questionIndex];
    const answer = question.options.find((o: any) => o.id === answerId);
    const correctAnswer = question.options.find((o: any) => o.isCorrect);
    
    // Check if this player already answered (prevent double submit)
    if (room.currentRoundAnswers.some(a => a.userId === userId)) return;

    room.currentRoundAnswers.push({ userId, answerId });

    if (answer?.isCorrect) {
        room.roundTransitioning = true;
        player.score++;
        
        // WINNER! Broadcast to everyone so they know the round is over
        this.broadcastToManaged(challengeId, {
            type: 'managed:round_result',
            payload: {
                winnerId: userId,
                userId,
                winnerName: player.username,
                userName: player.username, // Standard key for feedback UI
                scores: Object.fromEntries(Array.from(room.players.values()).map(p => [p.userId, p.score])),
                correctAnswerId: correctAnswer?.id,
                answerId: answerId,
                isCorrect: true
            }
        });

        // SPEED BONUS: Track in memory only — will be applied at the end of the challenge
        const elapsed = Date.now() - room.questionStartTime;
        if (elapsed < 4000) {
            room.bonusCredits[userId] = (room.bonusCredits[userId] || 0) + 1;

            // If redistribute mode, also track the deduction for others
            if (room.creditsMode === 'redistribute') {
                const otherPlayerIds = Array.from(room.players.keys()).filter(id => id !== userId);
                for (const otherId of otherPlayerIds) {
                    room.bonusCredits[otherId] = (room.bonusCredits[otherId] || 0) - 1;
                }
            }

            this.broadcastToManaged(challengeId, {
                type: 'managed:speed_bonus',
                payload: { userId, userName: player.username }
            });
            console.log(`⚡ [MANAGED] Speed Bonus (+1 tracked) for ${userId} in ${elapsed}ms — will be paid at end`);
        }

        // Notify Admin of progress
        this.sendToUser(room.adminId, {
            type: 'managed:player_progress',
            payload: { userId, score: player.score, questionIndex }
        });

        // Add to history before moving to next round
        room.history.push({
            content: question.content,
            imageUrl: question.imageUrl || null,
            options: question.options.map((o: any) => ({
                id: o.id,
                content: o.content,
                isCorrect: o.isCorrect,
                selections: room.currentRoundAnswers.filter(a => a.answerId === o.id).map(a => ({
                    userId: a.userId,
                    username: room.players.get(a.userId)?.username || "Desconocido"
                }))
            }))
        });

        room.currentQuestionIndex++;
        
        if (room.currentQuestionIndex >= room.questions.length) {
            setTimeout(() => this.finishManagedChallenge(challengeId), 2000);
        } else {
            // Next synchronized question after 3s
            setTimeout(() => this.sendNextManagedQuestion(challengeId), 3000);
        }
    } else {
        // WRONG! Inform everyone that someone failed (like 1v1 circles)
        if (!room.failedUserIds.includes(userId)) {
            room.failedUserIds.push(userId);
        }

        // Specific result for the failure
        this.broadcastToManaged(challengeId, { 
            type: 'managed:answer_feedback', 
            payload: { 
                userId, 
                answerId, 
                isCorrect: false,
                userName: player.username
            } 
        });

        // Check if all active online participants have failed
        this.checkManagedRoundAdvance(challengeId);
    }
  }

  private checkManagedRoundAdvance(challengeId: number, forceSkip: boolean = false) {
    const room = this.activeManagedChallenges.get(challengeId);
    if (!room || room.status !== 'in_progress' || room.roundTransitioning) return;
    if (room.currentQuestionIndex >= room.questions.length) return;

    const activeOnline = Array.from(room.players.values()).filter(
      (p) => p.status === 'ready' && this.isUserOnline(p.userId)
    );
    const shouldAdvance =
      forceSkip ||
      (activeOnline.length > 0 && activeOnline.every((p) => room.failedUserIds.includes(p.userId)));

    if (!shouldAdvance) return;
    room.roundTransitioning = true;

    const question = room.questions[room.currentQuestionIndex];
    const correctAnswer = question.options.find((o: any) => o.isCorrect);

    this.broadcastToManaged(challengeId, {
        type: 'managed:round_result',
        payload: {
            winnerId: null,
            scores: Object.fromEntries(Array.from(room.players.values()).map(p => [p.userId, p.score])),
            correctAnswerId: correctAnswer?.id,
            answerId: null
        }
    });

    room.history.push({
        content: question.content,
        imageUrl: question.imageUrl || null,
        options: question.options.map((o: any) => ({
            id: o.id,
            content: o.content,
            isCorrect: o.isCorrect,
            selections: room.currentRoundAnswers.filter(a => a.answerId === o.id).map(a => ({
                userId: a.userId,
                username: room.players.get(a.userId)?.username || "Desconocido"
            }))
        }))
    });

    room.currentQuestionIndex++;
    if (room.currentQuestionIndex >= room.questions.length) {
        setTimeout(() => this.finishManagedChallenge(challengeId), 2000);
    } else {
        setTimeout(() => this.sendNextManagedQuestion(challengeId), 3000);
    }
  }

  private async handleManagedLeave(userId: number, payload: { challengeId: number }) {
    const challengeId = Number(payload?.challengeId);
    const room = this.activeManagedChallenges.get(challengeId);
    if (!room) return;
    const player = room.players.get(userId);
    if (!player) return;

    player.status = 'abandoned';
    await db.update(managedChallengeParticipants)
      .set({ status: 'abandoned' })
      .where(and(
        eq(managedChallengeParticipants.challengeId, challengeId),
        eq(managedChallengeParticipants.userId, userId)
      ));

    this.broadcastToManaged(challengeId, {
      type: 'managed:player_update',
      payload: {
        challengeId,
        userId,
        status: 'abandoned',
        username: player.username,
      },
    });

    if (room.status === 'in_progress') {
      const anyRemaining = Array.from(room.players.values()).some(p => p.status !== 'abandoned');
      if (!anyRemaining) {
        if (room.history.length > 0) {
          await this.finishManagedChallenge(challengeId);
        } else {
          await this.cancelManagedChallengeAutomatically(challengeId, 'Todos los participantes abandonaron el reto.');
        }
      } else {
        this.checkManagedRoundAdvance(challengeId);
      }
    }
  }

  private async handleManagedSkipQuestion(actorId: number, payload: { challengeId: number }) {
    const challengeId = Number(payload?.challengeId);
    const room = this.activeManagedChallenges.get(challengeId);
    if (!room || room.status !== 'in_progress') return;
    if (Number(room.adminId) !== Number(actorId)) return;

    console.log(`⏭️ [MANAGED SKIP] Host ${actorId} skipped question ${room.currentQuestionIndex + 1} in challenge ${challengeId}`);
    this.checkManagedRoundAdvance(challengeId, true);
  }

  private async finishManagedChallenge(challengeId: number) {
    const room = this.activeManagedChallenges.get(challengeId);
    if (!room || room.status === 'finished') return;

    room.status = 'finished';
    await storage.updateManagedChallenge(challengeId, { status: 'finished' });

    // Calculate Ranks
    const sortedPlayers = Array.from(room.players.values())
        .filter(p => p.status === 'ready' || p.status === 'finished')
        .sort((a, b) => b.score - a.score);

    // Split prizes fairly across tied players using the combined prizes of their occupied ranks
    const winnerPrizeByUserId: Record<number, number> = {};
    let idx = 0;
    while (idx < sortedPlayers.length) {
        let endIdx = idx;
        while (endIdx + 1 < sortedPlayers.length && sortedPlayers[endIdx + 1].score === sortedPlayers[idx].score) {
            endIdx++;
        }
        let combinedPrize = 0;
        for (let pos = idx + 1; pos <= endIdx + 1; pos++) {
            combinedPrize += room.prizeConfig ? Number(room.prizeConfig.winners?.[pos] || 0) : 0;
        }
        const groupSize = endIdx - idx + 1;
        const splitPrize = Math.floor(combinedPrize / groupSize);
        for (let k = idx; k <= endIdx; k++) {
            winnerPrizeByUserId[sortedPlayers[k].userId] = splitPrize;
        }
        idx = endIdx + 1;
    }

    let currentRank = 1;
    const rankings = sortedPlayers.map((p, index) => {
        if (index > 0 && p.score < sortedPlayers[index-1].score) {
            currentRank = index + 1;
        }
        
        let creditChange = 0;
        const losersPenalty = room.prizeConfig ? Number(room.prizeConfig.losers[p.userId] || 0) : 0;
        const winnerPrize = winnerPrizeByUserId[p.userId] || 0;
        const bonus = room.bonusCredits[p.userId] || 0;
        
        if (room.creditsMode === 'redistribute') {
            creditChange = winnerPrize - losersPenalty + bonus;
        } else if (room.creditsMode === 'system_pay') {
            creditChange = winnerPrize + bonus;
        }
        return { 
            id: Number(p.userId), 
            username: p.username, 
            score: p.score, 
            creditChange, 
            bonusGained: bonus,
            rank: currentRank
        };
    });

    const winners: number[] = [];
    if (sortedPlayers.length > 0) winners.push(sortedPlayers[0].userId);
    if (sortedPlayers.length > 1) winners.push(sortedPlayers[1].userId);
    if (sortedPlayers.length > 2) winners.push(sortedPlayers[2].userId);

    // Persist final scores in parallel and mark challenge finished
    await Promise.all([
        ...rankings.map((r) => storage.updateParticipantScore(challengeId, r.id, r.score)),
        storage.updateManagedChallenge(challengeId, { status: 'finished', winnerIds: winners }),
    ]);

    // Consolidate net credit deltas so each player gets at most 1 SQL UPDATE inside the transaction
    const netDeltaByUserId = new Map<number, number>();
    const addDelta = (uid: number, delta: number) => {
        if (!delta) return;
        netDeltaByUserId.set(uid, (netDeltaByUserId.get(uid) || 0) + delta);
    };

    if (room.creditsMode === 'redistribute' && room.prizeConfig) {
        for (const [lId, amount] of Object.entries(room.prizeConfig.losers)) {
            const loserId = Number(lId);
            if (room.players.has(loserId)) {
                addDelta(loserId, -Number(amount));
            }
        }
        for (const p of sortedPlayers) {
            addDelta(p.userId, winnerPrizeByUserId[p.userId] || 0);
        }
    } else if (room.creditsMode === 'system_pay' && room.prizeConfig) {
        for (const p of sortedPlayers) {
            addDelta(p.userId, winnerPrizeByUserId[p.userId] || 0);
        }
    }
    for (const [playerId, bonusAmount] of Object.entries(room.bonusCredits)) {
        addDelta(Number(playerId), Number(bonusAmount || 0));
    }

    await db.transaction(async (tx) => {
        for (const [uid, delta] of netDeltaByUserId.entries()) {
            if (delta === 0) continue;
            if (delta > 0) {
                await tx.execute(sql`UPDATE users SET hint_credits = hint_credits + ${delta} WHERE id = ${uid}`);
            } else {
                await tx.execute(sql`UPDATE users SET hint_credits = GREATEST(0, hint_credits + ${delta}) WHERE id = ${uid}`);
            }
        }
    });
    console.log(`💰 [MANAGED] Final credit payout applied for challenge ${challengeId}. Bonuses:`, room.bonusCredits);

    // Calculate session leaderboard from all finished challenges by this admin
    let sessionLeaderboard: any[] = [];
    try {
        const allChallenges = await storage.getManagedChallengesByAdmin(room.adminId);
        const finishedChallenges = allChallenges.filter((c: any) => c.status === 'finished');
        
        if (finishedChallenges.length >= 1) {
            const playerStats: Record<number, { username: string; wins: number; totalScore: number; played: number }> = {};
            
            for (const ch of finishedChallenges) {
                if (!ch.participants || ch.participants.length === 0) continue;
                const sorted = [...ch.participants].sort((a: any, b: any) => (b.score || 0) - (a.score || 0));
                
                for (let i = 0; i < sorted.length; i++) {
                    const p = sorted[i];
                    if (!playerStats[p.userId]) {
                        playerStats[p.userId] = { username: p.user?.username || `User${p.userId}`, wins: 0, totalScore: 0, played: 0 };
                    }
                    playerStats[p.userId].played++;
                    playerStats[p.userId].totalScore += (p.score || 0);
                    if (i === 0 && (p.score || 0) > 0) playerStats[p.userId].wins++;
                }
            }
            
            sessionLeaderboard = Object.entries(playerStats)
                .map(([id, stats]) => ({ userId: Number(id), ...stats }))
                .sort((a, b) => b.wins - a.wins || b.totalScore - a.totalScore);
        }
    } catch (e) {
        console.error("[ManagedChallenge] Error calculating session leaderboard:", e);
    }

    // Notify final results
    const resultsMsg = {
        type: 'managed:results',
        payload: {
            winners,
            rankings,
            history: room.history,
            sessionLeaderboard
        }
    };

    // Cache results so the admin can recover them if they were disconnected (TTL: 5 minutes)
    this.recentlyFinishedChallenges.set(challengeId, {
        adminId: room.adminId,
        resultsMsg,
        expiresAt: Date.now() + 5 * 60 * 1000
    });
    console.log(`💾 [MANAGED] Results cached for challenge ${challengeId} (admin ${room.adminId}). TTL: 5min.`);

    this.broadcastToManaged(challengeId, resultsMsg);
    this.activeManagedChallenges.delete(challengeId);
    this.broadcastManagedChallengeListToAdmins();
  }

  private async sendManagedSyncState(userId: number, room: ManagedChallengeRoom) {
      const player = room.players.get(userId);
      const adminUser = await storage.getUser(room.adminId);
      const isHost = Number(room.adminId) === Number(userId);
      const curQ = room.questions[room.currentQuestionIndex];
      const allWrongAnswers = room.status === 'in_progress'
          ? (room.currentRoundAnswers || [])
              .filter((a) => {
                  const opt = curQ?.options?.find((o: any) => Number(o.id) === Number(a.answerId));
                  return opt && !opt.isCorrect;
              })
              .map((a) => ({
                  userId: a.userId,
                  answerId: a.answerId,
                  userName: room.players.get(a.userId)?.username || "Alguien"
              }))
          : [];
      const currentQuestion = room.status === 'in_progress' ? {
          index: room.currentQuestionIndex,
          content: curQ?.content,
          imageUrl: curQ?.imageUrl || null,
          options: curQ?.options?.map((o: any) => (
              isHost
                  ? { id: o.id, content: o.content, isCorrect: o.isCorrect }
                  : { id: o.id, content: o.content }
          )),
          questionsCount: room.questions.length,
          startTime: room.questionStartTime,
          elapsedMs: Math.max(0, Date.now() - (room.questionStartTime || Date.now()))
      } : null;

      this.sendToUser(userId, {
          type: 'managed:sync',
          payload: {
              challengeId: room.id,
              status: room.status,
              pendingExpiresAt: room.pendingExpiresAt,
              adminName: adminUser?.name || adminUser?.username || (adminUser?.role === 'teacher' ? 'Tu Profesor' : 'El Administrador'),
              creatorRole: adminUser?.role,
              topic: room.topic || "Cuestionario",
              wager: room.wager,
              creditsMode: room.creditsMode,
              prizeConfig: room.prizeConfig,
              participants: Array.from(room.players.values()).map(p => ({
                  userId: p.userId,
                  username: p.username,
                  pointsAdvantage: p.pointsHandicap || 0,
                  timeAdvantage: p.timeHandicap || 0
              })),
              players: Array.from(room.players.values()).map(p => ({
                  userId: p.userId,
                  username: p.username,
                  status: p.status,
                  score: p.score,
                  pointsHandicap: p.pointsHandicap,
                  timeHandicap: p.timeHandicap
              })),
              allWrongAnswers,
              scores: Object.fromEntries(Array.from(room.players.values()).map(p => [p.userId, p.score])),
              currentQuestionIndex: room.currentQuestionIndex,
              questionsCount: room.questions.length,
              currentQuestion,
              myStatus: player?.status,
              isAdmin: room.adminId === userId
          }
      });
  }

  private async handleManagedSpectate(userId: number, payload: { challengeId: number }, socket: WebSocket) {
      const room = this.activeManagedChallenges.get(payload.challengeId);
      if (!room) return;
      if (room.adminId === userId) {
          room.adminSocket = socket;
          this.sendManagedSyncState(userId, room);
      } else if (room.players.has(userId)) {
          const p = room.players.get(userId)!;
          p.socket = socket;
          this.sendManagedSyncState(userId, room);
      }
  }

  private broadcastManagedChallengeListToAdmins() {
      const list = Array.from(this.activeManagedChallenges.values()).map(room => ({
          id: room.id,
          status: room.status,
          adminId: room.adminId,
          playerCount: room.players.size,
          topic: room.topic || "Cuestionario"
      }));
      
      const msg = JSON.stringify({ type: 'admin:managed_list', payload: list });
      this.adminSockets.forEach(ws => {
          if (ws.readyState === WebSocket.OPEN) ws.send(msg);
      });

      // Also push filtered list to each teacher creator so reconnect/navigation restores their room
      const ownerIds = new Set<number>(list.map(c => Number(c.adminId)));
      ownerIds.forEach(ownerId => {
          const sockets = this.userSockets.get(ownerId);
          if (!sockets) return;
          const ownOnly = list.filter(c => Number(c.adminId) === ownerId);
          const ownerMsg = JSON.stringify({ type: 'admin:managed_list', payload: ownOnly });
          sockets.forEach(ws => {
              if (!this.adminSockets.has(ws) && ws.readyState === WebSocket.OPEN) {
                  ws.send(ownerMsg);
              }
          });
      });
  }

  private async handleManagedDelete(adminId: number, payload: { challengeId: number }) {
      const { challengeId } = payload;

      const actor = await storage.getUser(adminId);
      const ch = await storage.getManagedChallenge(challengeId);
      if (!actor || (actor.role !== 'admin' && (!ch || Number(ch.adminId) !== Number(adminId)))) {
          return;
      }

      // 1. Notify participants (and host) if it's an active room
      const room = this.activeManagedChallenges.get(challengeId);
      if (room) {
          if (room.pendingTimerId) {
              clearTimeout(room.pendingTimerId);
              room.pendingTimerId = undefined;
          }
          const isTeacher = actor.role === 'teacher';
          this.broadcastToManaged(challengeId, {
              type: 'managed:deleted',
              payload: { 
                  challengeId, 
                  adminName: actor.name || actor.username || (isTeacher ? "Tu Profesor" : "El Administrador"),
                  message: isTeacher ? 'El profesor ha cancelado el lanzamiento del reto.' : 'El administrador ha cancelado el lanzamiento del reto.' 
              }
          });
          this.activeManagedChallenges.delete(challengeId);
          console.log(`🗑️ [MANAGED DELETE] Actor ${adminId} deleted ACTIVE challenge ${challengeId} (owner: ${room.adminId})`);
      }
      
      // 2. Clear from DB (cascading participants)
      await storage.deleteManagedChallenge(challengeId);

      // 3. Update all admins lists
      this.broadcastManagedChallengeListToAdmins();
  }

  private async checkManagedPendingTimeout(challengeId: number) {
      const room = this.activeManagedChallenges.get(challengeId);
      if (!room || room.status !== 'pending') return;

      // Check if ANY participant responded with 'ready'
      const hasAnyReady = Array.from(room.players.values()).some(p => p.status === 'ready');
      if (hasAnyReady) {
          console.log(`⏰ [MANAGED TIMEOUT] Challenge ${challengeId} has at least one ready player. Skipping auto-cancel.`);
          return;
      }

      console.log(`⏰ [MANAGED TIMEOUT] No participants responded in challenge ${challengeId}. Auto-cancelling...`);
      await this.cancelManagedChallengeAutomatically(challengeId, 'Ningún participante respondió a la invitación a tiempo.');
  }

  private async cancelManagedChallengeAutomatically(challengeId: number, reason: string) {
      const room = this.activeManagedChallenges.get(challengeId);
      if (!room) return;

      if (room.pendingTimerId) {
          clearTimeout(room.pendingTimerId);
          room.pendingTimerId = undefined;
      }

      const adminId = room.adminId;
      const adminUser = await storage.getUser(adminId);

      // 1. Notify challenged students: clean up their dialog/invitation without leaving modal dialogs
      for (const [studentId, _] of room.players.entries()) {
          this.sendToUser(studentId, {
              type: 'managed:auto_cancelled',
              payload: {
                  challengeId,
                  message: 'La invitación al reto ha expirado.'
              }
          });
      }

      // 2. Notify the Admin specifically about the auto-cancellation
      this.sendToUser(adminId, {
          type: 'managed:auto_cancelled_admin',
          payload: {
              challengeId,
              adminName: adminUser?.name || adminUser?.username || (adminUser?.role === 'teacher' ? "Profesor" : "Administrador"),
              reason,
              message: `El reto fue cancelado automáticamente: ${reason}`
          }
      });

      // 3. Remove room from active challenges
      this.activeManagedChallenges.delete(challengeId);

      // 4. Delete from database
      try {
          await storage.deleteManagedChallenge(challengeId);
      } catch (e) {
          console.error(`Error deleting challenge ${challengeId} from DB on auto-cancel:`, e);
      }

      // 5. Broadcast updated challenge list to all admins
      this.broadcastManagedChallengeListToAdmins();
  }

  private shuffleArray<T>(array: T[]): T[] {
      for (let i = array.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [array[i], array[j]] = [array[j], array[i]];
      }
      return array;
  }
}
