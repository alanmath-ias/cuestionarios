import { useState, useEffect, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  Users, 
  UserPlus, 
  Search, 
  Bell, 
  Check, 
  X, 
  UserCheck, 
  Sword, 
  Swords,
  Trophy,
  History,
  MessageSquare,
  Clock,
  Loader2,
  Trash2,
  AlertCircle,
  Coins,
  ShieldAlert,
  Minus,
  Plus,
  CheckCircle2
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useDuel } from "@/hooks/use-duel";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useToast } from "@/hooks/use-toast";
import { motion, AnimatePresence } from "framer-motion";
import { apiRequest } from "@/lib/queryClient";
import { FriendProfileDialog } from "@/components/social/FriendProfileDialog";

export default function SocialPage() {
  const [activeTab, setActiveTab] = useState("friends");
  const { 
    sendChallenge, 
    sentChallenges, 
    onlineUsers, 
    setOnlineUsers, 
    setChallengingUser,
    setChallengeWager,
    setChallengeTopic,
    setIsRevengeMode 
  } = useDuel();

  const [searchQuery, setSearchQuery] = useState("");
  const [friendsFilter, setFriendsFilter] = useState("");
  const [selectedProfileId, setSelectedProfileId] = useState<number | null>(null);
  const [showOfflineDialog, setShowOfflineDialog] = useState<{ 
    isOpen: boolean; 
    name: string; 
    friendId?: number;
    isSent?: boolean;
  }>({ isOpen: false, name: "" });
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: user } = useQuery<any>({ queryKey: ["/api/user"] });
  const { data: chatPolicy } = useQuery<any>({ queryKey: ["/api/social/chat-policy"] });
  const { data: friends = [], isLoading: loadingFriends } = useQuery<any[]>({
    queryKey: ["/api/social/friends"],
  });

  const filteredFriends = useMemo(() => {
    if (!friendsFilter) return friends;
    const q = friendsFilter.toLowerCase();
    return friends.filter(f => 
      f.name.toLowerCase().includes(q) || 
      f.username.toLowerCase().includes(q)
    );
  }, [friends, friendsFilter]);

  // Sync online status from initial fetch
  useEffect(() => {
    if (friends) {
      const onlineIds = new Set(friends.filter(f => f.isOnline).map(f => f.id));
      setOnlineUsers(onlineIds);
    }
  }, [friends, setOnlineUsers]);
  const { data: pendingRequests, isLoading: loadingRequests } = useQuery<any[]>({
    queryKey: ["/api/social/pending-requests"],
  });
  const { data: allFriendships } = useQuery<any[]>({
    queryKey: ["/api/social/friendships"],
  });
  const { data: notifications } = useQuery<any[]>({
    queryKey: ["/api/notifications"],
  });
  const { data: searchResults, isLoading: searching } = useQuery<any[]>({
    queryKey: ["/api/social/search", searchQuery],
    queryFn: async () => {
      if (!searchQuery) return [];
      const res = await apiRequest("GET", `/api/social/search?q=${encodeURIComponent(searchQuery)}`);
      return res.json();
    },
    enabled: searchQuery.length > 2,
  });

  // Mutations
  const sendRequestMutation = useMutation({
    mutationFn: async (friendId: number) => {
      await apiRequest("POST", "/api/social/request", { friendId });
    },
    onSuccess: () => {
      toast({ title: "Solicitud enviada", description: "Espera a que tu amigo la acepte." });
      queryClient.invalidateQueries({ queryKey: ["/api/social/friendships"] });
      queryClient.invalidateQueries({ queryKey: ["/api/social/pending-requests"] });
      queryClient.invalidateQueries({ queryKey: ["/api/social/search"] });
    },
    onError: (error: Error) => {
      toast({ 
        title: "Error al enviar solicitud", 
        description: error.message,
        variant: "destructive" 
      });
    }
  });

  const acceptRequestMutation = useMutation({
    mutationFn: async (requestId: number) => {
      await apiRequest("PATCH", `/api/social/request/${requestId}/accept`);
    },
    onSuccess: () => {
      toast({ title: "¡Solicitud aceptada!", description: "Ahora son amigos." });
      queryClient.invalidateQueries({ queryKey: ["/api/social/friends"] });
      queryClient.invalidateQueries({ queryKey: ["/api/social/pending-requests"] });
      queryClient.invalidateQueries({ queryKey: ["/api/social/friendships"] });
    },
  });

  const rejectRequestMutation = useMutation({
    mutationFn: async (requestId: number) => {
      await apiRequest("DELETE", `/api/social/request/${requestId}/reject`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/social/pending-requests"] });
      queryClient.invalidateQueries({ queryKey: ["/api/social/friendships"] });
      toast({ title: "Solicitud rechazada", description: "Has rechazado la solicitud de amistad." });
    },
  });

  const blockMutation = useMutation({
    mutationFn: async (targetId: number) => {
      await apiRequest("POST", `/api/social/block/${targetId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/social/friends"] });
      queryClient.invalidateQueries({ queryKey: ["/api/social/pending-requests"] });
      queryClient.invalidateQueries({ queryKey: ["/api/social/friendships"] });
      toast({ title: "Usuario bloqueado", description: "Ya no recibirás solicitudes de este usuario." });
    },
  });

  const unblockMutation = useMutation({
    mutationFn: async (targetId: number) => {
      await apiRequest("DELETE", `/api/social/unblock/${targetId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/social/friendships"] });
      queryClient.invalidateQueries({ queryKey: ["/api/social/friends"] });
      toast({ title: "Usuario desbloqueado", description: "Ahora puedes interactuar con este usuario nuevamente." });
    },
  });

  const sendOfflineNotificationMutation = useMutation({
    mutationFn: async (friendId: number) => {
      await apiRequest("POST", "/api/social/challenge/offline", { friendId });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/notifications"] });
    }
  });

  const markReadMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("PATCH", `/api/notifications/${id}/read`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/notifications"] });
    }
  });

  const deleteNotificationMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/notifications/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/notifications"] });
      toast({ title: "Notificación eliminada" });
    }
  });

  const containerVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.5 } }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white p-4 md:p-8">
      <motion.div 
        className="max-w-6xl mx-auto space-y-8"
        initial="hidden"
        animate="visible"
        variants={containerVariants}
      >
        {/* Header Section */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-4xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-purple-500">
              Centro de Amigos
            </h1>
            <p className="text-slate-400 mt-2">Gestiona tus amistades y prepárate para el duelo.</p>
          </div>
          
          <div className="flex gap-4">
            <div className="flex flex-col items-center bg-slate-900/50 border border-white/10 p-4 rounded-2xl">
              <span className="text-xs text-slate-500 uppercase font-bold">Créditos</span>
              <span className="text-2xl font-bold text-amber-400">{user?.hintCredits || 0}</span>
            </div>
            <div className="flex flex-col items-center bg-slate-900/50 border border-white/10 p-4 rounded-2xl shadow-xl shadow-emerald-500/5">
              <span className="text-xs text-slate-500 uppercase font-bold">Victorias</span>
              <span className="text-3xl font-black text-emerald-400">{user?.duelWins || 0}</span>
            </div>
          </div>
        </div>

        <Tabs defaultValue="friends" className="w-full" onValueChange={setActiveTab}>
          <div className="flex justify-between items-center mb-6 overflow-x-auto">
            <TabsList className="bg-slate-900/50 border border-white/5 p-1 rounded-xl">
              <TabsTrigger value="friends" className="rounded-lg data-[state=active]:bg-blue-600">
                <Users className="w-4 h-4 mr-2" /> Amigos
                {friends && friends.length > 0 && (
                  <Badge variant="secondary" className="ml-2 bg-white/10 text-white border-0">
                    {friends.length}
                  </Badge>
                )}
              </TabsTrigger>
              <TabsTrigger value="requests" className="rounded-lg data-[state=active]:bg-purple-600">
                <UserPlus className="w-4 h-4 mr-2" /> Solicitudes
                {pendingRequests && pendingRequests.length > 0 && (
                  <Badge variant="destructive" className="ml-2 animate-pulse">
                    {pendingRequests.length}
                  </Badge>
                )}
              </TabsTrigger>
              <TabsTrigger value="notifications" className="rounded-lg data-[state=active]:bg-amber-600">
                <Bell className="w-4 h-4 mr-2" /> Notificaciones
                {notifications && notifications.filter((n: any) => !n.read).length > 0 && (
                  <Badge variant="destructive" className="ml-2 animate-pulse bg-slate-950 text-white font-black border border-amber-500/50">
                    {notifications.filter((n: any) => !n.read).length}
                  </Badge>
                )}
              </TabsTrigger>
              <TabsTrigger value="search" className="rounded-lg data-[state=active]:bg-slate-700">
                <Search className="w-4 h-4 mr-2" /> Buscar
              </TabsTrigger>
            </TabsList>
          </div>

          <AnimatePresence mode="wait">
            {/* TAB: FRIENDS */}
            <TabsContent value="friends" className="mt-0">
              {loadingFriends ? (
                <div className="flex justify-center p-12"><Loader2 className="w-8 h-8 animate-spin text-blue-500" /></div>
              ) : friends?.length === 0 ? (
                <EmptyState 
                  icon={Users} 
                  title="Aún no tienes amigos" 
                  description="Busca a tus compañeros para empezar a retarlos."
                  action={() => setActiveTab("search")}
                  actionLabel="Buscar Amigos"
                />
              ) : (
                <div className="space-y-6">
                  {user?.role === "student" && chatPolicy && chatPolicy.canChatWithStudents === false && (
                    <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-200 flex items-center gap-2.5">
                      <AlertCircle className="w-4 h-4 shrink-0 text-amber-400" />
                      <span>
                        Tu profesor pausó temporalmente el chat entre compañeros
                        {chatPolicy.pausedByClassroomName ? ` (${chatPolicy.pausedByClassroomName})` : ""}.
                        Siempre puedes escribirle a tu profesor o a soporte.
                      </span>
                    </div>
                  )}
                  {/* Local Search Bar */}
                  <div className="relative group max-w-md">
                    <div className="absolute inset-0 bg-blue-500/10 blur-xl opacity-0 group-focus-within:opacity-100 transition-opacity rounded-full" />
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 w-4 h-4 transition-colors group-focus-within:text-blue-400" />
                    <Input 
                      placeholder="Filtrar amigos por nombre..." 
                      value={friendsFilter}
                      onChange={(e) => setFriendsFilter(e.target.value)}
                      className="pl-11 py-5 bg-slate-900/40 border-white/5 rounded-2xl text-sm focus:ring-blue-500/50 backdrop-blur-md placeholder:text-slate-600"
                    />
                  </div>

                  <div className="flex flex-col gap-2">
                    {filteredFriends.length > 0 ? (
                      filteredFriends.map((friend) => (
                        <UserCard 
                          key={friend.id} 
                          user={friend} 
                          type="friend" 
                            onChallenge={() => {
                              if (!onlineUsers.has(friend.id)) {
                                sendOfflineNotificationMutation.mutate(friend.id);
                                setShowOfflineDialog({ 
                                  isOpen: true, 
                                  name: friend.name, 
                                  friendId: friend.id,
                                  isSent: true 
                                });
                              } else {
                                setChallengingUser(friend);
                              }
                            }}
                            onProfile={() => setSelectedProfileId(friend.id)}
                        />
                      ))
                    ) : (
                      <div className="text-center p-12 text-slate-500">No se encontraron amigos que coincidan con la búsqueda.</div>
                    )}
                  </div>
                </div>
              )}
            </TabsContent>

            {/* TAB: REQUESTS */}
            <TabsContent value="requests" className="mt-0">
              {loadingRequests ? (
                <div className="flex justify-center p-12"><Loader2 className="w-8 h-8 animate-spin text-purple-500" /></div>
              ) : pendingRequests?.length === 0 ? (
                <EmptyState 
                  icon={Bell} 
                  title="Sin solicitudes pendientes" 
                  description="Aquí verás las invitaciones de amistad que recibas."
                />
              ) : (
                <div className="flex flex-col gap-2">
                  {pendingRequests?.map((req) => (
                    <UserCard 
                      key={req.friendshipId} 
                      user={req.sender} 
                      type="request"
                      onAccept={() => acceptRequestMutation.mutate(req.friendshipId)}
                      onReject={() => rejectRequestMutation.mutate(req.friendshipId)}
                      onBlock={() => blockMutation.mutate(req.sender.id)}
                      onProfile={() => setSelectedProfileId(req.sender.id)}
                    />
                  ))}
                </div>
              )}
            </TabsContent>

            {/* TAB: NOTIFICATIONS */}
            <TabsContent value="notifications" className="mt-0">
              {notifications?.length === 0 ? (
                <EmptyState 
                  icon={Bell} 
                  title="Sin notificaciones" 
                  description="Aquí verás novedades y retos de tus amigos."
                />
              ) : (
                <div className="flex flex-col gap-3">
                  {notifications?.map((notification: any) => (
                    <motion.div
                      key={notification.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={`bg-slate-900/40 border ${notification.read ? 'border-white/5 opacity-70' : 'border-amber-500/30'} rounded-2xl p-4 flex items-center justify-between group backdrop-blur-sm transition-all`}
                    >
                      <div className="flex items-center gap-4 flex-1 min-w-0">
                        <div className="h-10 w-10 rounded-xl bg-amber-500/10 flex items-center justify-center">
                          <Sword className="w-5 h-5 text-amber-400" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-slate-200">
                            {notification.type === 'offline_challenge' ? (
                              <>Tu amigo <span className="text-amber-400 font-bold">{notification.fromUser?.name || 'Alguien'}</span> quiere retarte a un Duelo, comunícate con él para agendarlo.</>
                            ) : (
                                "Tienes una nueva notificación"
                            )}
                          </p>
                          <p className="text-[10px] text-slate-500 mt-1">
                            {new Date(notification.createdAt).toLocaleString()}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button 
                          size="sm" 
                          variant="outline"
                          onClick={() => {
                            if (!notification.read) markReadMutation.mutate(notification.id);
                            window.dispatchEvent(new CustomEvent('open-chat', { detail: { friend: notification.fromUser } }));
                          }}
                          className="rounded-xl border-blue-500/20 bg-blue-500/5 text-blue-400 hover:bg-blue-600 hover:text-white"
                        >
                          <MessageSquare className="w-3.5 h-3.5 mr-2" /> Chatear
                        </Button>
                        {!notification.read && (
                          <Button 
                            size="icon" 
                            variant="ghost" 
                            title="Marcar como leída"
                            onClick={() => markReadMutation.mutate(notification.id)}
                            className="rounded-xl h-9 w-9 text-slate-500 hover:text-emerald-400 hover:bg-emerald-400/10"
                          >
                            <Check className="w-4 h-4" />
                          </Button>
                        )}
                        <Button 
                          size="icon" 
                          variant="ghost" 
                          title="Eliminar notificación"
                          onClick={() => deleteNotificationMutation.mutate(notification.id)}
                          className="rounded-xl h-9 w-9 text-slate-500 hover:text-red-400 hover:bg-red-400/10"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </TabsContent>

            {/* TAB: SEARCH */}
            <TabsContent value="search" className="mt-0">
              <div className="space-y-6">
                <div className="relative">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 w-5 h-5" />
                  <Input
                    placeholder="Busca por nombre o nombre de usuario..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-12 py-6 bg-slate-900/50 border-white/10 rounded-2xl text-lg focus:ring-blue-500"
                  />
                </div>

                {user?.role === "student" && chatPolicy && chatPolicy.allowExternalSearch === false && (
                  <div className="rounded-2xl border border-cyan-500/30 bg-cyan-500/10 px-4 py-3 text-sm text-cyan-200 flex items-center gap-2.5">
                    <ShieldAlert className="w-4 h-4 shrink-0 text-cyan-400" />
                    <span>
                      Tu grupo está en modo privado
                      {chatPolicy.restrictedClassroomName ? ` (${chatPolicy.restrictedClassroomName})` : ""}:
                      solo verás compañeros de tu mismo grupo o colegio.
                    </span>
                  </div>
                )}

                {searching ? (
                  <div className="flex justify-center p-12"><Loader2 className="w-8 h-8 animate-spin text-slate-500" /></div>
                ) : searchResults && searchResults.length > 0 ? (
                  <div className="flex flex-col gap-2">
                   {searchResults.map((u) => {
                     const relationship = allFriendships?.find(f => f.userId === u.id || f.friendId === u.id);
                     const isFriend = relationship?.status === 'accepted';
                     const isPending = relationship?.status === 'pending';
                     
                     return (
                        <UserCard 
                          key={u.id} 
                          user={u} 
                          type="search" 
                          onAdd={() => sendRequestMutation.mutate(u.id)}
                          onBlock={() => blockMutation.mutate(u.id)}
                          onUnblock={() => unblockMutation.mutate(u.id)}
                          onProfile={() => setSelectedProfileId(u.id)}
                          disabled={isFriend || isPending}
                          status={relationship?.status || 'none'}
                          isBlocker={relationship?.userId === user?.id}
                        />
                     );
                   })}
                 </div>
                ) : searchQuery.length > 2 ? (
                  <div className="text-center p-12 text-slate-500 font-medium">No encontramos usuarios con ese nombre.</div>
                ) : (
                  <div className="text-center p-12 text-slate-500 bg-slate-900/20 rounded-3xl border border-dashed border-white/5">
                    Escribe al menos 3 letras para empezar la búsqueda.
                  </div>
                )}
              </div>
            </TabsContent>
          </AnimatePresence>
        </Tabs>
       </motion.div>

        <FriendProfileDialog 
          userId={selectedProfileId}
          isOpen={!!selectedProfileId}
          onClose={() => setSelectedProfileId(null)}
          onChallenge={(friend) => {
            if (!onlineUsers.has(friend.id)) {
                sendOfflineNotificationMutation.mutate(friend.id);
                setShowOfflineDialog({ 
                  isOpen: true, 
                  name: friend.name, 
                  friendId: friend.id,
                  isSent: true 
                });
                return;
            }
            setChallengingUser({ id: friend.id, name: friend.name });
            setChallengeWager(10);
            setChallengeTopic("");
            setIsRevengeMode(false);
          }}
        />

        {/* Offline Friend Alert Dialog */}
        <Dialog open={showOfflineDialog.isOpen} onOpenChange={(open) => setShowOfflineDialog(prev => ({ ...prev, isOpen: open }))}>
          <DialogContent className="bg-slate-900 border-white/10 text-white rounded-[2rem] sm:max-w-md p-8">
            <DialogHeader className="flex flex-col items-center text-center">
              <div className="h-20 w-20 rounded-3xl bg-blue-500/10 flex items-center justify-center mb-6 border border-blue-500/20 shadow-lg shadow-blue-500/5">
                {showOfflineDialog.isSent ? (
                  <CheckCircle2 className="w-10 h-10 text-emerald-400" />
                ) : (
                  <Clock className="w-10 h-10 text-blue-400" />
                )}
              </div>
              <DialogTitle className="text-3xl font-black uppercase tracking-tighter italic leading-none">
                {showOfflineDialog.isSent ? "¡Invitación Enviada!" : `¡Ups! ${showOfflineDialog.name} no está`}
              </DialogTitle>
              <DialogDescription className="text-slate-400 text-base mt-4 leading-relaxed font-medium">
                {showOfflineDialog.isSent 
                  ? <>Hemos avisado a <span className="text-white font-bold">{showOfflineDialog.name}</span> que quieres retarlo. <br/><span className="text-blue-400 font-bold mt-2 inline-block italic">Espera a que responda.</span></>
                  : "Parece que tu amigo no está conectado en este momento. Pero no te preocupes, ya le enviamos un aviso."
                }
              </DialogDescription>
            </DialogHeader>
            
            <div className="flex flex-col gap-3 mt-8">
               <Button 
                className="w-full bg-blue-600 hover:bg-blue-500 rounded-2xl font-black uppercase text-xs tracking-widest py-7 shadow-xl shadow-blue-900/20 active:scale-95 transition-all flex items-center justify-center gap-3"
                onClick={() => {
                  setShowOfflineDialog(prev => ({ ...prev, isOpen: false }));
                  if (showOfflineDialog.friendId) {
                      const friendObj = friends.find(f => f.id === showOfflineDialog.friendId);
                      if (friendObj) {
                          window.dispatchEvent(new CustomEvent('open-chat', { detail: { friend: friendObj } }));
                      }
                  }
                }}
              >
                <MessageSquare className="w-4 h-4" />
                DÉJALE UN MENSAJE EN SU CHAT
              </Button>
              
              <Button 
                variant="ghost"
                className="text-slate-500 hover:text-white hover:bg-white/5 font-bold uppercase text-[10px] tracking-widest"
                onClick={() => setShowOfflineDialog(prev => ({ ...prev, isOpen: false }))}
              >
                CERRAR
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    );
}

function UserCard({ user, type, onChallenge, onAccept, onReject, onAdd, onBlock, onUnblock, onProfile, disabled, status, isBlocker }: any) {
  const { 
    onlineUsers, 
    sentChallenges, 
    setChallengingUser, 
    setChallengeWager, 
    setChallengeTopic, 
    setIsRevengeMode 
  } = useDuel();

  return (
    <motion.div
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      whileHover={{ x: 5, backgroundColor: "rgba(30, 41, 59, 0.6)" }}
      onClick={user.role === 'admin' || user.role === 'teacher' ? undefined : onProfile}
      className={`bg-slate-900/40 border border-white/5 rounded-2xl p-2.5 px-3.5 sm:p-3 sm:px-5 flex items-center justify-between group backdrop-blur-sm ${user.role === 'admin' || user.role === 'teacher' ? 'cursor-default' : 'cursor-pointer'} transition-all ${disabled ? 'pointer-events-none opacity-50' : ''}`}
    >
      {/* Left: Avatar & Identity - PRIORIDAD MÁXIMA AL NOMBRE */}
      <div className="flex items-center gap-2.5 sm:gap-4 flex-1 min-w-0 pr-2">
        <div className="relative flex-shrink-0">
          <div className="w-10 h-10 rounded-xl overflow-hidden bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-lg font-bold border border-white/10 shrink-0">
            {user.avatar ? (
              <img
                src={user.avatar}
                alt={user.name}
                className="w-full h-full object-cover"
              />
            ) : (
              user.name.charAt(0).toUpperCase()
            )}
          </div>
          <div className={`absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-2 border-slate-900 ${onlineUsers.has(user.id) ? 'bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.6)]' : 'bg-slate-600'}`} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 flex-wrap sm:flex-nowrap">
            <h3 className="font-bold text-slate-100 text-xs sm:text-base leading-snug break-words line-clamp-2 sm:line-clamp-1">
              {user.name}
            </h3>
            {user.role === 'teacher' && (
              <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 shrink-0">
                Profesor
              </span>
            )}
            {user.duelWins > 0 && (
              <div className="flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 shrink-0" title="Victorias globales">
                <Trophy className="w-2.5 h-2.5 text-emerald-400" />
                <span className="text-[9px] font-black text-emerald-400 leading-none">{user.duelWins}</span>
              </div>
            )}
          </div>
          <p className="text-[10px] text-slate-400 truncate mt-0.5">
            {user.role === 'admin'
              ? '@Administrador'
              : user.role === 'teacher'
              ? `@Profesor${Array.isArray(user.classroomNames) && user.classroomNames.length > 0 ? ` · ${user.classroomNames.join(', ')}` : ''}`
              : `@${user.username}`}
          </p>
        </div>
      </div>

      {/* Middle: Compact Record (Desktop only) */}
      {type === "friend" && (user.wins > 0 || user.losses > 0) && (
        <div className="hidden md:flex items-center gap-4 mx-4 px-4 py-1.5 bg-slate-950/30 border border-white/5 rounded-xl group-hover:bg-slate-950/50 transition-colors shrink-0">
          <div className="flex flex-col items-center">
            <span className="text-[7px] font-black text-emerald-500 uppercase tracking-tighter">Victorias</span>
            <span className="text-sm font-black text-emerald-400 italic leading-none">{user.wins}V</span>
          </div>
          <div className="h-4 w-px bg-white/5" />
          <div className="flex flex-col items-center">
            <span className="text-[7px] font-black text-rose-500 uppercase tracking-tighter">Derrotas</span>
            <span className="text-sm font-black text-rose-400 italic leading-none">{user.losses}D</span>
          </div>
        </div>
      )}

      {/* Right: Actions - BOTONES COMPACTOS EN MÓVIL */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        {type === "friend" && (
          <>
            {user.role !== 'admin' && user.role !== 'teacher' && (
              <Button 
                size="sm" 
                variant="outline"
                onClick={(e) => { 
                  e.stopPropagation(); 
                  onProfile();
                }}
                className="rounded-xl border-amber-500/20 bg-amber-500/5 text-amber-400 hover:bg-amber-500 hover:text-slate-950 hover:border-amber-500 transition-all h-8 w-8 sm:h-9 sm:w-auto p-0 sm:px-3 text-xs font-bold shrink-0"
                title="Ver progreso, copas y cofre del tesoro"
              >
                <Trophy className="w-3.5 h-3.5 sm:mr-1.5" />
                <span className="hidden sm:inline">Progreso</span>
              </Button>
            )}
            <Button 
              size="sm" 
              variant="outline"
              onClick={(e) => { 
                e.stopPropagation(); 
                window.dispatchEvent(new CustomEvent('open-chat', { detail: { friend: user } }));
              }}
              className="rounded-xl border-blue-500/20 bg-blue-500/5 text-blue-400 hover:bg-blue-600 hover:text-white hover:border-blue-600 transition-all h-8 w-8 sm:h-9 sm:w-auto p-0 sm:px-3 text-xs font-bold shrink-0"
              title="Chatear"
            >
              <MessageSquare className="w-3.5 h-3.5 sm:mr-1.5" />
              <span className="hidden sm:inline">Chatear</span>
            </Button>
            {user.role !== 'admin' && user.role !== 'teacher' && (
              <Button 
                size="sm" 
                onClick={(e) => { 
                  e.stopPropagation(); 
                  onChallenge(user); 
                }}
                disabled={sentChallenges.has(user.id)}
                className={`rounded-xl shadow-lg transition-all duration-300 h-8 w-8 sm:h-9 sm:w-auto p-0 sm:px-3 text-xs font-bold shrink-0 ${
                  sentChallenges.has(user.id) 
                    ? 'bg-slate-800 text-slate-500 cursor-default shadow-none' 
                    : 'bg-blue-600 hover:bg-blue-500 shadow-blue-950/20 active:scale-95'
                }`}
                title={sentChallenges.has(user.id) ? "Duelo ya enviado" : "Retar a un duelo"}
              >
                <Sword className="w-3.5 h-3.5 sm:mr-1.5" /> 
                <span className="hidden sm:inline">{sentChallenges.has(user.id) ? 'Retado' : 'Retar'}</span>
              </Button>
            )}
          </>
        )}

        {type === "request" && (
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <Button 
              size="sm"
              variant="default" 
              onClick={(e) => { e.stopPropagation(); onAccept(); }}
              className="rounded-xl bg-emerald-600 hover:bg-emerald-500 h-8 sm:h-9 px-2.5 sm:px-4 font-bold text-xs shrink-0"
            >
              <Check className="w-3.5 h-3.5 sm:mr-1.5" />
              <span className="hidden sm:inline">Aceptar</span>
            </Button>
            <Button 
              size="icon"
              variant="destructive" 
              onClick={(e) => { e.stopPropagation(); onReject(); }}
              className="rounded-xl h-8 w-8 sm:h-9 sm:w-9 shrink-0"
              title="Rechazar"
            >
              <X className="w-3.5 h-3.5" />
            </Button>
          </div>
        )}

        {type === "search" && (
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <Button 
              size="sm"
              onClick={(e) => { e.stopPropagation(); onAdd(); }}
              disabled={disabled}
              className={`rounded-xl h-8 sm:h-9 px-2.5 sm:px-4 font-bold text-xs transition-all shrink-0 ${disabled ? 'bg-slate-800' : 'bg-slate-100 text-slate-950 hover:bg-white'}`}
            >
              {status === "accepted" ? (
                <><UserCheck className="w-3.5 h-3.5 sm:mr-1.5" /><span className="hidden sm:inline">Amigo</span></>
              ) : status === "pending" ? (
                <><Clock className="w-3.5 h-3.5 sm:mr-1.5" /><span className="hidden sm:inline">Pendiente</span></>
              ) : (
                <><UserPlus className="w-3.5 h-3.5 sm:mr-1.5" /><span className="hidden sm:inline">Agregar</span></>
              )}
            </Button>
            {status !== "accepted" && status !== "pending" && (
              <Button size="icon" variant="ghost" onClick={(e) => { e.stopPropagation(); onBlock(); }} title="Bloquear" className="rounded-xl text-slate-500 hover:text-red-400 h-8 w-8 sm:h-9 sm:w-9 hover:bg-red-500/10 shrink-0">
                <ShieldAlert className="w-3.5 h-3.5" />
              </Button>
            )}
          </div>
        )}
      </div>
    </motion.div>
  );
}

function EmptyState({ icon: Icon, title, description, action, actionLabel }: any) {
  return (
    <div className="flex flex-col items-center justify-center p-12 bg-slate-900/30 border border-white/5 rounded-[40px] text-center">
      <div className="w-16 h-16 rounded-3xl bg-slate-800/50 flex items-center justify-center mb-4">
        <Icon className="w-8 h-8 text-slate-500" />
      </div>
      <h3 className="text-xl font-bold text-slate-300">{title}</h3>
      <p className="text-slate-500 mt-2 max-w-sm">{description}</p>
      {action && (
        <Button onClick={action} variant="outline" className="mt-6 border-white/10 hover:bg-white/5 text-slate-300 rounded-xl">
          {actionLabel}
        </Button>
      )}
    </div>
  );
}
