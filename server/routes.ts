import express, { type Express, Request as ExpressRequest, Response } from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
import { createServer, type Server } from "http";
import { storage } from "./storage.js";  // Asegúrate de que si lo usas, la ruta tenga la extensión .js
import { z } from "zod";
import {
  insertUserSchema,
  insertStudentProgressSchema,
  insertStudentAnswerSchema,
  insertNodeContentMappingSchema,
  nodeContentMappings
} from "../shared/schema.js";
import * as expressSession from "express-session";
import { eq, sql, and, or, isNull, isNotNull } from "drizzle-orm";

import { db } from "./db.js";
import { userCategories, categories, subcategories, quizzes, trainingHistory } from "../shared/schema.js";
import { users } from "../shared/schema.js";
import { getUsersAssignedToQuiz } from './storage.js'; // Ruta ajustada para usar .js
import { getCreditConfig, normalizeGradeKey } from "../shared/credit-config.js";
//chat gpt entrenamiento
import { questions as questionsTable } from "../shared/schema.js";
import { inArray } from "drizzle-orm";
//deep seek entrenamiento:

import { answers, studentAnswers as studentAnswersTable } from "../shared/schema.js"; // Asegúrate de importar correctamente

//chat gpt dashboar personalizado
import { requireAuth } from "./middleware/requireAuth.js";
//fin chat gpt dashboar personalizado

//chat gpt cuestionarios a usuarios
import { DatabaseStorage } from './database-storage.js'; // Ruta ajustada para usar .js
import { createSubscriptionPreference, getPayment, verifyMercadoPagoWebhookSignature } from './mercadopago.js';
import { ensureFreshSubscriptionStatus } from './subscription-service.js';
import {
  resolveEffectivePremium,
  createTrialTeacherProfile,
  canTeacherManageStudent,
  getTeacherProfileWithSchool,
  getUserOriginMap,
  isDateNotExpired,
  getStudentChatPolicy,
  getPeerStudentIds,
  canUserSearchOrRequestStudent,
  canUsersChat,
  canTeacherAccessCategory,
} from './teacher-service.js';
import { hasPersonalActiveSubscription } from '../shared/subscription-utils.js';
import { GRADE_BUNDLES } from '../shared/subject-grades.js';
import { registerTeacherRoutes } from './teacher-routes.js';

//fin chat gpt cuestionarios a usuarios

//chat gpt dashboar personalizado
import { User, studentAnswers } from "../shared/schema.js"; // Asegúrate de que este tipo esté bien definido
import { userQuizzes, studentProgress, quizSubmissions, parents, certificates, notifications } from "../shared/schema.js";
import { desc } from "drizzle-orm";
import nodemailer from "nodemailer";
import crypto from "crypto";
//import bcrypt from 'bcrypt';
import passport from "passport";
import { setupAuth } from "./auth.js";
import { User as DrizzleUser } from "../shared/schema.js";
import { sendWelcomeEmail, sendCertificateEmail, sendWeeklyParentReportEmail, sendTeacherSignupAdminEmail } from "./email-utils.js";
import { buildWeeklyStudentReport } from "./weekly-report-service.js";
import { generateAiQuizData, cleanAiJson } from "./ai-utils.js";
import { DuelServer } from "./duel-server.js";
import { setupLiveQuizRoutes } from "./live-quiz-server.js";
import { hashPassword, verifyPassword, isPasswordHashed } from "./password-utils.js";
import { authLoginLimiter, authRegisterLimiter, authForgotLimiter } from "./rate-limit.js";


declare global {
  namespace Express {
    interface User extends DrizzleUser { }
  }
}

// Extend the SessionData interface to include userId
declare module "express-session" {
  interface SessionData {
    userId?: number;
    originalAdminId?: number;
  }
}

// Create a custom Request type that includes session
type Request = ExpressRequest & {
  session: expressSession.Session & Partial<expressSession.SessionData>
};

type Answer = {
  id: number;
  content: string;
  questionId: number;
  // otras propiedades...
};

type ProgressWithQuiz = typeof studentProgress.$inferSelect & {
  quiz: {
    id: number;
    title: string;
  };
};




const publicQuizIds = [278, 279, 280, 281, 282, 283, 285, 286];
const surveyPublicQuizIds = [68, 69, 72, 73]; // Tests de Lenguaje y Lógica usados por EncuestaPage (sin muestreo de dificultad)
const COST_AI_QUIZ = 10;

// ── Quiz Answer Reset Code ─────────────────────────────────────────────────────
// Se persiste en la BD (campo tourStatus del usuario admin id=1) para sobrevivir
// reinicios del servidor y nuevos deploys. Valor por defecto: "1234".
const QUIZ_RESET_CODE_KEY = "quizResetCode";
const QUIZ_RESET_CODE_DEFAULT = "1234";

async function getQuizResetCode(): Promise<string> {
  try {
    const [admin] = await db.select({ tourStatus: users.tourStatus }).from(users).where(eq(users.id, 1)).limit(1);
    const code = (admin?.tourStatus as any)?.[QUIZ_RESET_CODE_KEY];
    return typeof code === "string" && code.trim().length > 0 ? code : QUIZ_RESET_CODE_DEFAULT;
  } catch {
    return QUIZ_RESET_CODE_DEFAULT;
  }
}

async function setQuizResetCode(newCode: string): Promise<void> {
  const [admin] = await db.select({ tourStatus: users.tourStatus }).from(users).where(eq(users.id, 1)).limit(1);
  const currentTourStatus = (admin?.tourStatus as any) || {};
  await db.update(users)
    .set({ tourStatus: { ...currentTourStatus, [QUIZ_RESET_CODE_KEY]: newCode.trim() } })
    .where(eq(users.id, 1));
}


// Deprecated: cleanAiJson moved to ai-utils.ts
export async function registerRoutes(app: Express): Promise<Server> {
  // API routes
  const apiRouter = express.Router();

  app.use("/api", apiRouter);
  setupLiveQuizRoutes(apiRouter);
  // registerTeacherRoutes se monta después de definir requireAdmin (más abajo).

  // Background Tasks
  setInterval(() => {
    storage.cleanupOldMessages().catch(err => console.error("Error in message cleanup:", err));
  }, 1000 * 60 * 60); // Every hour

  // Auth Setup
  setupAuth();
  app.use(passport.initialize());
  app.use(passport.session());

  // Google Auth Routes
  app.get('/auth/google', (req, res, next) => {
    const intent = req.query.intent as string || 'register'; // Default to register if not specified
    passport.authenticate('google', { scope: ['profile', 'email'], state: intent })(req, res, next);
  });

  app.get('/auth/google/callback',
    (req, res, next) => {
      passport.authenticate('google', (err: any, user: any, info: any) => {
        if (err) { return next(err); }
        if (!user) {
          // Handle specific expected errors (like 'No registered account found')
          if (info && info.message === 'No registered account found') {
            return res.redirect('/auth?error=not_found&mode=login');
          }
          return res.redirect('/auth?error=failed');
        }

        req.logIn(user, (err) => {
          if (err) { return next(err); }

          req.session.userId = user.id;
          req.session.save(async (err) => {
            if (err) console.error("Session save error:", err);

            // Redirect to welcome if new user, otherwise dashboard
            if (info && info.isNewUser) {
              // Enviar correo de bienvenida a usuario de Google
              if (user.email) {
                sendWelcomeEmail(user.email, user.name || user.username);
              }
              return res.redirect('/welcome');
            }
            return res.redirect('/dashboard');
          });
        });
      })(req, res, next);
    }
  );

  // Middleware para verificar si el usuario es administrador
  const requireAdmin = async (req: Request, res: Response, next: () => void) => {
    const userId = req.session.userId;

    if (!userId) {
      console.warn("⚠️ Usuario no autenticado");
      return res.status(401).json({ message: "Authentication required" });
    }

    try {
      const user = await storage.getUser(userId);

      if (!user || user.role !== 'admin') {
        console.warn("⛔ No tiene rol de administrador");
        return res.status(403).json({ message: "Admin access required" });
      }

      next();
    } catch (error) {
      console.error("❌ Admin check error:", error);
      res.status(500).json({ message: "Error checking admin permissions" });
    }
  };

  // Montar todas las rutas de Colegios, Profesores, Grupos y Mapas personalizados (Fases 1-5)
  registerTeacherRoutes(apiRouter, requireAdmin, requireAuth);

  // Authentication endpoints
  apiRouter.post("/auth/login", authLoginLimiter, async (req: Request, res: Response) => {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ message: "Username and password are required" });
    }

    try {
      const user = await storage.getUserByUsername(username);

      if (!user || !verifyPassword(String(password), user.password)) {
        return res.status(401).json({ message: "Invalid credentials" });
      }

      // Transparently migrate legacy plaintext password to scrypt hash on successful login
      if (!isPasswordHashed(user.password)) {
        try {
          await storage.updateUser(user.id, { password: hashPassword(String(password)) });
        } catch (hashErr) {
          console.error("Error upgrading password hash:", hashErr);
        }
      }

      // Authenticate user
      req.session.userId = user.id;

      //const validRoles = ["admin", "user", "student"] as const;
      const validRoles = ["admin", "user", "student", "parent", "teacher"] as const;

      if (validRoles.includes(user.role as any)) {
        req.session.role = user.role as any;
      } else {
        req.session.role = "student"; // o un valor por defecto
      }

      // Send user info without password
      const { password: _, ...userWithoutPassword } = user;
      res.json(userWithoutPassword);
    } catch (error) {
      console.error("Login error:", error);
      res.status(500).json({ message: "Error during login" });
    }
  });


  apiRouter.post("/auth/register", authRegisterLimiter, async (req: Request, res: Response) => {
    try {
      const { isParent, isTeacher, institution, childName } = req.body;
      const userData = insertUserSchema.parse(req.body);
      const cleanUsername = String(userData.username || "").trim().toLowerCase();

      if (!cleanUsername || cleanUsername.length < 3) {
        return res.status(400).json({ message: "El nombre de usuario debe tener al menos 3 caracteres" });
      }
      if (!userData.password || String(userData.password).length < 6) {
        return res.status(400).json({ message: "La contraseña debe tener al menos 6 caracteres" });
      }

      const existingUser = await storage.getUserByUsername(cleanUsername);
      if (existingUser) {
        return res.status(400).json({ message: "Username already exists" });
      }

      const userCount = (await storage.getUsers()).length;
      const isFirstUser = userCount === 0;

      // Seguridad: ignorar siempre req.body.role para impedir auto-registro como admin.
      let safeRole: "admin" | "student" | "parent" | "teacher" = "student";
      if (isFirstUser) {
        safeRole = "admin";
      } else if (isTeacher) {
        safeRole = "teacher";
      } else if (isParent) {
        safeRole = "parent";
      }

      const userWithRole = {
        ...userData,
        username: cleanUsername,
        password: hashPassword(String(userData.password)),
        role: safeRole,
      };

      const newUser = await storage.createUser(userWithRole);

      // Si es padre, registrar en la tabla parents y notificar al admin
      if (safeRole === 'parent') {
        await storage.createParent({
          name: newUser.name || newUser.username,
          userId: newUser.id,
          childId: null
        });

        // Notificar al admin por email
        if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
          try {
            const transporter = nodemailer.createTransport({
              host: process.env.SMTP_HOST,
              port: parseInt(process.env.SMTP_PORT || "587"),
              secure: parseInt(process.env.SMTP_PORT || "587") === 465,
              auth: {
                user: process.env.SMTP_USER,
                pass: process.env.SMTP_PASS,
              },
            });

            await transporter.sendMail({
              from: `"AlanMath" <${process.env.SMTP_USER}>`,
              to: process.env.SMTP_USER,
              subject: "🔔 Nueva solicitud de registro de Padre (Email/Password)",
              html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e5e7eb; border-radius: 12px; padding: 24px;">
                  <h2 style="color: #4F46E5;">Nueva Solicitud de Registro (Manual)</h2>
                  <p>Un usuario se ha registrado manualmente como padre y solicita vinculación:</p>
                  <div style="background-color: #f9fafb; padding: 16px; border-radius: 8px; margin: 20px 0;">
                    <p><strong>Username:</strong> ${newUser.username}</p>
                    <p><strong>Nombre del Padre:</strong> ${newUser.name}</p>
                    <p><strong>Email del Padre:</strong> ${newUser.email}</p>
                    <p><strong>Nombre del Hijo:</strong> ${childName || 'No especificado'}</p>
                    <p><strong>Usuario ID:</strong> ${newUser.id}</p>
                  </div>
                  <p>Por favor, procede a vincular la cuenta en el panel de administración.</p>
                </div>
              `,
            });
          } catch (e) {
            console.error("Error sending admin notification:", e);
          }
        }
      }

      // Si es profesor independiente, crear perfil de prueba (14 días, 5 alumnos, 2 grupos, 2 materias) y alertar al admin
      if (safeRole === 'teacher') {
        await createTrialTeacherProfile(newUser.id, institution || null);
        if (newUser.email || newUser.name) {
          sendTeacherSignupAdminEmail({
            teacherName: newUser.name || newUser.username,
            username: newUser.username,
            teacherEmail: newUser.email || "",
            institution: institution || null,
          }).catch((e) => console.error("Error sending teacher signup admin email:", e));
        }
      }

      // Auto login con validación de rol
      req.session.userId = newUser.id;
      req.session.role = safeRole as any;

      // Force session save to prevent race conditions
      await new Promise<void>((resolve, reject) => {
        req.session.save((err) => {
          if (err) {
            console.error("Session save error:", err);
            return reject(err);
          }
          resolve();
        });
      });

      const { password: _, ...userWithoutPassword } = newUser;

      // Enviar correo de bienvenida usando la utilidad centralizada
      if (newUser.email) {
        sendWelcomeEmail(newUser.email, newUser.name || newUser.username);
      }

      res.status(201).json(userWithoutPassword);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid user data", errors: error.errors });
      }
      console.error("Registration error:", error);
      res.status(500).json({ message: "Error during registration" });
    }
  });

  // Password Recovery
  apiRouter.post("/auth/forgot-password", authForgotLimiter, async (req: Request, res: Response) => {
    const { email, username } = req.body;

    if (!email || !username) {
      return res.status(400).json({ message: "Email and Username are required" });
    }

    try {
      // Find user by username
      const usersList = await storage.getAllUsers();
      const user = usersList.find(u => u.username === username);

      // Verify user exists AND email matches
      if (!user || user.email !== email) {
        // Return generic error to prevent enumeration, or specific if desired (user asked for specific check but security best practice is generic)
        // User explicitly asked: "debería en dicha recuperación intorducirse el correo real que se registro al inicio y que coincida con dicho nombre de usuario y ahí si dejar enviar el correo, en otro caso avisar en el formulario de recuperación que ese no es el correo de dicho usuario"
        // So we will return a specific error if they don't match, as requested, although it leaks some info.
        return res.status(400).json({ message: "The provided email does not match the registered email for this username." });
      }

      // Generate token
      const token = crypto.randomBytes(32).toString("hex");
      const expiresAt = new Date(Date.now() + 3600000); // 1 hour

      await storage.createPasswordResetToken({
        userId: user.id,
        token,
        expiresAt: expiresAt.toISOString(),
      });

      // Send email (Mock for now)
      const resetLink = `${req.protocol}://${req.get("host")}/reset-password?token=${token}`;

      if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
        const transporter = nodemailer.createTransport({
          host: process.env.SMTP_HOST,
          port: parseInt(process.env.SMTP_PORT || "587"),
          secure: parseInt(process.env.SMTP_PORT || "587") === 465, // true for 465, false for other ports
          auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS,
          },
        });

        await transporter.sendMail({
          from: `"AlanMath" <${process.env.SMTP_USER}>`,
          to: email,
          subject: "Restablecer Contraseña - AlanMath",
          html: `
            <h1>Restablecer Contraseña</h1>
            <p>Has solicitado restablecer tu contraseña en AlanMath.</p>
            <p>Haz clic en el siguiente enlace para continuar:</p>
            <a href="${resetLink}">${resetLink}</a>
            <p>Si no solicitaste esto, puedes ignorar este correo.</p>
            <p>El enlace expirará en 1 hora.</p>
          `,
        });
        console.log(`📧 Email sent to ${email}`);
      } else {
        console.log("---------------------------------------------------");
        console.log("🔑 PASSWORD RESET LINK (MOCK EMAIL SERVICE - MISSING CREDENTIALS)");
        console.log(`To: ${email}`);
        console.log(`Link: ${resetLink}`);
        console.log("---------------------------------------------------");
      }

      res.json({ message: "If an account exists with this email, a reset link has been sent." });
    } catch (error) {
      console.error("Forgot password error:", error);
      res.status(500).json({ message: "Error processing request" });
    }
  });

  apiRouter.post("/auth/reset-password", async (req: Request, res: Response) => {
    const { token, newPassword } = req.body;

    if (!token || !newPassword) {
      return res.status(400).json({ message: "Token and new password are required" });
    }

    try {
      const resetToken = await storage.getPasswordResetToken(token);

      if (!resetToken) {
        return res.status(400).json({ message: "Invalid or expired token" });
      }

      if (new Date(resetToken.expiresAt) < new Date()) {
        await storage.deletePasswordResetToken(token);
        return res.status(400).json({ message: "Token expired" });
      }

      if (String(newPassword).length < 6) {
        return res.status(400).json({ message: "La nueva contraseña debe tener al menos 6 caracteres" });
      }

      // Store password securely hashed with scrypt
      await storage.updateUser(resetToken.userId, { password: hashPassword(String(newPassword)) });
      await storage.deletePasswordResetToken(token);

      res.json({ message: "Password updated successfully" });
    } catch (error) {
      console.error("Reset password error:", error);
      res.status(500).json({ message: "Error resetting password" });
    }
  });

  apiRouter.get("/auth/me", async (req: Request, res: Response) => {
    const userId = req.session.userId;

    if (!userId) {
      return res.status(401).json({ message: "Not authenticated" });
    }

    try {
      const user = await storage.getUser(userId);

      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      const freshUser = await ensureFreshSubscriptionStatus(user);
      const effective = await resolveEffectivePremium(freshUser);
      const teacherProfile = freshUser.role === 'teacher' ? await getTeacherProfileWithSchool(freshUser.id) : null;

      // Return user without password but WITH role and tourStatus
      const { password: _, ...userWithoutPassword } = freshUser;
      res.json({
        ...userWithoutPassword,
        role: freshUser.role,
        hintCredits: freshUser.hintCredits,
        tourStatus: freshUser.tourStatus || {},
        isPremium: effective.isPremium,
        effectivePremium: effective.isPremium,
        premiumSource: effective.premiumSource,
        premiumSponsorName: effective.premiumSponsorName,
        teacherProfile,
        isImpersonating: !!req.session.originalAdminId
      });
    } catch (error) {
      console.error("Auth check error:", error);
      res.status(500).json({ message: "Error checking authentication" });

    }
  });

  // Add /me endpoint as alias for /auth/me (since dashboard uses it)
  apiRouter.get("/me", async (req: Request, res: Response) => {
    const userId = req.session.userId;
    if (!userId) return res.status(401).json({ message: "Not authenticated" });

    try {
      const user = await storage.getUser(userId);
      if (!user) return res.status(404).json({ message: "User not found" });

      const freshUser = await ensureFreshSubscriptionStatus(user);
      const effective = await resolveEffectivePremium(freshUser);
      const teacherProfile = freshUser.role === 'teacher' ? await getTeacherProfileWithSchool(freshUser.id) : null;

      const { password: _, ...userWithoutPassword } = freshUser;
      res.json({
        ...userWithoutPassword,
        role: freshUser.role,
        hintCredits: freshUser.hintCredits,
        tourStatus: freshUser.tourStatus || {},
        isPremium: effective.isPremium,
        effectivePremium: effective.isPremium,
        premiumSource: effective.premiumSource,
        premiumSponsorName: effective.premiumSponsorName,
        teacherProfile,
        isImpersonating: !!req.session.originalAdminId
      });
    } catch (error) {
      console.error("Auth check error:", error);
      res.status(500).json({ message: "Error checking authentication" });
    }
  });

  apiRouter.post("/user/tour-seen", async (req: Request, res: Response) => {
    const userId = req.session.userId;
    const { tourType } = req.body;

    if (!userId) {
      return res.status(401).json({ message: "Not authenticated" });
    }

    if (!tourType) {
      return res.status(400).json({ message: "Tour type is required" });
    }

    try {
      await storage.updateUserTourStatus(userId, tourType);
      res.json({ success: true });
    } catch (error) {
      console.error("Error updating tour status:", error);
      res.status(500).json({ message: "Error updating tour status" });
    }
  });

  apiRouter.post("/user/complete-map", async (req: Request, res: Response) => {
    const userId = req.session.userId;
    const { categoryId, grade } = req.body;

    if (!userId) {
      return res.status(401).json({ message: "Not authenticated" });
    }

    if (!categoryId && !grade) {
      return res.status(400).json({ message: "Category ID or Grade is required" });
    }

    try {
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      const tourStatus = (user.tourStatus as any) || {};
      const completedMaps = tourStatus.completedMaps || {};
      const gradeKey = normalizeGradeKey(grade);
      const mapKey = gradeKey || categoryId;

      // If already celebrated/pending, don't reward again
      if (completedMaps[mapKey]) {
        const { password: _, ...userWithoutPassword } = user;
        return res.json(userWithoutPassword);
      }

      completedMaps[mapKey] = 'pending_celebration';
      tourStatus.completedMaps = completedMaps;

      const creditConfig = getCreditConfig(categoryId, grade);
      const newCredits = (user.hintCredits || 0) + creditConfig.mapCompletion;
      const updatedUser = await storage.updateUser(userId, {
        tourStatus,
        hintCredits: newCredits
      });

      // Automatically issue mastery certificate & email it to the student on first completion
      if (categoryId) {
        (async () => {
          try {
            const parsedCatId = Number(categoryId);
            if (isNaN(parsedCatId) || parsedCatId <= 0) return;
            const normGrade = gradeKey ? String(gradeKey) : null;
            const existingCert = await db
              .select({ id: certificates.id })
              .from(certificates)
              .where(
                and(
                  eq(certificates.userId, userId),
                  eq(certificates.categoryId, parsedCatId),
                  normGrade ? eq(certificates.gradeLevel, normGrade) : isNull(certificates.gradeLevel)
                )
              )
              .limit(1);
            if (existingCert.length > 0) return;

            const cat = await storage.getCategory(parsedCatId);
            const completedRows = await db
              .select({ score: studentProgress.score })
              .from(studentProgress)
              .innerJoin(quizzes, eq(studentProgress.quizId, quizzes.id))
              .where(
                and(
                  eq(studentProgress.userId, userId),
                  eq(quizzes.categoryId, parsedCatId),
                  eq(studentProgress.status, "completed")
                )
              );
            const validScores = completedRows
              .map((r) => Number(r.score))
              .filter((s) => !isNaN(s) && s >= 0);
            const avgScore =
              validScores.length > 0
                ? Number((validScores.reduce((a, b) => a + b, 0) / validScores.length).toFixed(1))
                : 10.0;

            const certTitle = normGrade
              ? `${cat?.name || "Materia"} — ${normGrade}`
              : cat?.name || "Maestría AlanMath";

            const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
            const year = new Date().getFullYear();
            let certCode = `AM-${year}-${Array.from({ length: 4 }, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join("")}`;
            for (let attempt = 0; attempt < 5; attempt++) {
              const collision = await db
                .select({ id: certificates.id })
                .from(certificates)
                .where(eq(certificates.code, certCode))
                .limit(1);
              if (collision.length === 0) break;
              certCode = `AM-${year}-${Array.from({ length: 4 }, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join("")}`;
            }

            const [createdCert] = await db
              .insert(certificates)
              .values({
                code: certCode,
                userId,
                categoryId: parsedCatId,
                gradeLevel: normGrade,
                title: certTitle.slice(0, 160),
                averageScore: avgScore,
                totalQuizzes: completedRows.length,
              })
              .returning();

            const baseUrl = process.env.PUBLIC_APP_URL || process.env.FRONTEND_URL || "https://app.alanmath.com";
            const verifyUrl = `${baseUrl.replace(/\/$/, "")}/certificado/${createdCert.code}`;

            if (updatedUser.email) {
              await sendCertificateEmail(updatedUser.email, {
                studentName: updatedUser.name || updatedUser.username,
                title: createdCert.title,
                code: createdCert.code,
                averageScore: createdCert.averageScore,
                totalQuizzes: createdCert.totalQuizzes,
                verifyUrl,
              });
            }
          } catch (certErr) {
            console.error("Auto-issue certificate error:", certErr);
          }
        })();
      }

      const { password: _, ...userWithoutPassword } = updatedUser;
      res.json(userWithoutPassword);
    } catch (error) {
      console.error("Error completing map:", error);
      res.status(500).json({ message: "Error updating map completion" });
    }
  });

  apiRouter.post("/user/earn-medal", async (req: Request, res: Response) => {
    const userId = req.session.userId;
    const { quizId, score, grade } = req.body;

    if (!userId) {
      return res.status(401).json({ message: "Not authenticated" });
    }

    if (!quizId || score === undefined) {
      return res.status(400).json({ message: "Quiz ID and score are required" });
    }

    try {
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      let catId = req.body.categoryId;
      if (!catId) {
        const quiz = await storage.getQuiz(Number(quizId));
        if (quiz) {
          catId = quiz.categoryId;
        }
      }

      const creditConfig = getCreditConfig(catId, grade);
      const parsedScore = parseFloat(score);
      const hasScoreBonus = parsedScore >= 8.0 && creditConfig.scoreBonus > 0;
      const creditReward = hasScoreBonus ? (creditConfig.baseRate + creditConfig.scoreBonus) : creditConfig.baseRate;
      const medalType = 'silver';

      const tourStatus = (user.tourStatus as any) || {};
      const seenMedals = tourStatus.seenMedals || {};
      const currentMedal = seenMedals[quizId];

      // Reward Silver Medal on first completion of the quiz
      if (!currentMedal) {
        seenMedals[quizId] = 'silver';
        tourStatus.seenMedals = seenMedals;
        tourStatus.pendingMedalAlert = {
          quizId,
          type: medalType,
          credits: creditReward,
          hasScoreBonus
        };
        const newCredits = (user.hintCredits || 0) + creditReward;
        const updatedUser = await storage.updateUser(userId, {
          tourStatus,
          hintCredits: newCredits
        });
        const { password: _, ...userWithoutPassword } = updatedUser;
        return res.json(userWithoutPassword);
      }

      const { password: _, ...userWithoutPassword } = user;
      res.json(userWithoutPassword);
    } catch (error) {
      console.error("Error earning medal:", error);
      res.status(500).json({ message: "Error processing medal earn" });
    }
  });

  apiRouter.post("/user/clear-medal-alert", async (req: Request, res: Response) => {
    const userId = req.session.userId;
    if (!userId) {
      return res.status(401).json({ message: "Not authenticated" });
    }

    try {
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      const tourStatus = (user.tourStatus as any) || {};
      delete tourStatus.pendingMedalAlert;

      const updatedUser = await storage.updateUser(userId, { tourStatus });
      const { password: _, ...userWithoutPassword } = updatedUser;
      res.json(userWithoutPassword);
    } catch (error) {
      console.error("Error clearing medal alert:", error);
      res.status(500).json({ message: "Error clearing medal alert" });
    }
  });

  apiRouter.post("/user/clear-pending-bonus", async (req: Request, res: Response) => {
    const userId = req.session.userId;
    if (!userId) {
      return res.status(401).json({ message: "Not authenticated" });
    }

    try {
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      const tourStatus = (user.tourStatus as any) || {};
      const pendingBonus = tourStatus.pendingBonus;

      let newCredits = user.hintCredits || 0;
      if (pendingBonus && typeof pendingBonus.credits === 'number' && pendingBonus.credits > 0) {
        newCredits += pendingBonus.credits;
      }

      delete tourStatus.pendingBonus;

      const updatedUser = await storage.updateUser(userId, {
        hintCredits: newCredits,
        tourStatus,
      });
      const { password: _, ...userWithoutPassword } = updatedUser;
      res.json(userWithoutPassword);
    } catch (error) {
      console.error("Error clearing pending bonus:", error);
      res.status(500).json({ message: "Error clearing pending bonus" });
    }
  });

  // Award variable bonus credits for node or family completion
  apiRouter.post("/user/award-bonus", async (req: Request, res: Response) => {
    const userId = req.session.userId;
    const { credits, reason, nodeId, familyId } = req.body;

    if (!userId) {
      return res.status(401).json({ message: "Not authenticated" });
    }
    const allowedReasons = new Set(["quiz_completed", "node_completed", "family_completed"]);
    if (!reason || !allowedReasons.has(String(reason))) {
      return res.status(400).json({ message: "Invalid bonus reason" });
    }
    const numericCredits = Number(credits);
    if (!Number.isFinite(numericCredits) || numericCredits < 0) {
      return res.status(400).json({ message: "credits must be a non-negative number" });
    }

    try {
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      // If this was quiz_completed, earn-medal already awarded the credits.
      if (reason === 'quiz_completed') {
        const { password: _, ...userWithoutPassword } = user;
        return res.json({ ...userWithoutPassword, bonusAwarded: 0, reason });
      }

      const tourStatus = (user.tourStatus as any) || {};
      const awardedNodes = { ...(tourStatus.awardedNodes || {}) };
      const awardedUnits = { ...(tourStatus.awardedUnits || {}) };
      let cappedCredits = Math.floor(numericCredits);

      if (reason === 'family_completed') {
        if (!familyId || typeof familyId !== 'string') {
          return res.status(400).json({ message: "familyId is required" });
        }
        if (awardedUnits[familyId]) {
          const { password: _, ...userWithoutPassword } = user;
          return res.json({ ...userWithoutPassword, bonusAwarded: 0, alreadyClaimed: true });
        }
        awardedUnits[familyId] = true;
        cappedCredits = Math.min(cappedCredits, 700);
      } else if (reason === 'node_completed') {
        if (!nodeId || typeof nodeId !== 'string') {
          return res.status(400).json({ message: "nodeId is required" });
        }
        if (awardedNodes[nodeId]) {
          const { password: _, ...userWithoutPassword } = user;
          return res.json({ ...userWithoutPassword, bonusAwarded: 0, alreadyClaimed: true });
        }
        awardedNodes[nodeId] = true;
        cappedCredits = Math.min(cappedCredits, 250);
      }

      const newCredits = (user.hintCredits || 0) + cappedCredits;
      const updatedUser = await storage.updateUser(userId, {
        hintCredits: newCredits,
        tourStatus: {
          ...tourStatus,
          awardedNodes,
          awardedUnits
        }
      });
      const { password: _, ...userWithoutPassword } = updatedUser;
      res.json({ ...userWithoutPassword, bonusAwarded: cappedCredits, reason });
    } catch (error) {
      console.error("Error awarding bonus credits:", error);
      res.status(500).json({ message: "Error awarding bonus credits" });
    }
  });

  apiRouter.post("/admin/simulate-complete-map", requireAdmin, async (req: Request, res: Response) => {
    const userId = req.session.userId;
    const { categoryId } = req.body;

    if (!userId) {
      return res.status(401).json({ message: "Not authenticated" });
    }

    if (!categoryId) {
      return res.status(400).json({ message: "Category ID is required" });
    }

    try {
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      const catId = parseInt(categoryId.toString());
      const creditConfig = getCreditConfig(catId);
      const tourStatus = (user.tourStatus as any) || {};
      const completedMaps = tourStatus.completedMaps || {};

      completedMaps[catId] = 'pending_celebration';
      tourStatus.completedMaps = completedMaps;

      const newCredits = (user.hintCredits || 0) + creditConfig.mapCompletion;

      const updatedUser = await storage.updateUser(userId, {
        tourStatus,
        hintCredits: newCredits
      });

      // Automatically issue mastery certificate & email it to the student on first completion
      if (categoryId) {
        (async () => {
          try {
            const parsedCatId = Number(catId);
            if (isNaN(parsedCatId) || parsedCatId <= 0) return;
            const normGrade: string | null = null;
            const existingCert = await db
              .select({ id: certificates.id })
              .from(certificates)
              .where(
                and(
                  eq(certificates.userId, userId),
                  eq(certificates.categoryId, parsedCatId),
                  normGrade ? eq(certificates.gradeLevel, normGrade) : isNull(certificates.gradeLevel)
                )
              )
              .limit(1);
            if (existingCert.length > 0) return;

            const cat = await storage.getCategory(parsedCatId);
            const completedRows = await db
              .select({ score: studentProgress.score })
              .from(studentProgress)
              .innerJoin(quizzes, eq(studentProgress.quizId, quizzes.id))
              .where(
                and(
                  eq(studentProgress.userId, userId),
                  eq(quizzes.categoryId, parsedCatId),
                  eq(studentProgress.status, "completed")
                )
              );
            const validScores = completedRows
              .map((r) => Number(r.score))
              .filter((s) => !isNaN(s) && s >= 0);
            const avgScore =
              validScores.length > 0
                ? Number((validScores.reduce((a, b) => a + b, 0) / validScores.length).toFixed(1))
                : 10.0;

            const certTitle = normGrade
              ? `${cat?.name || "Materia"} — ${normGrade}`
              : cat?.name || "Maestría AlanMath";

            const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
            const year = new Date().getFullYear();
            let certCode = `AM-${year}-${Array.from({ length: 4 }, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join("")}`;
            for (let attempt = 0; attempt < 5; attempt++) {
              const collision = await db
                .select({ id: certificates.id })
                .from(certificates)
                .where(eq(certificates.code, certCode))
                .limit(1);
              if (collision.length === 0) break;
              certCode = `AM-${year}-${Array.from({ length: 4 }, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join("")}`;
            }

            const [createdCert] = await db
              .insert(certificates)
              .values({
                code: certCode,
                userId,
                categoryId: parsedCatId,
                gradeLevel: normGrade,
                title: certTitle.slice(0, 160),
                averageScore: avgScore,
                totalQuizzes: completedRows.length,
              })
              .returning();

            const baseUrl = process.env.PUBLIC_APP_URL || process.env.FRONTEND_URL || "https://app.alanmath.com";
            const verifyUrl = `${baseUrl.replace(/\/$/, "")}/certificado/${createdCert.code}`;

            if (updatedUser.email) {
              await sendCertificateEmail(updatedUser.email, {
                studentName: updatedUser.name || updatedUser.username,
                title: createdCert.title,
                code: createdCert.code,
                averageScore: createdCert.averageScore,
                totalQuizzes: createdCert.totalQuizzes,
                verifyUrl,
              });
            }
          } catch (certErr) {
            console.error("Auto-issue certificate error:", certErr);
          }
        })();
      }

      const { password: _, ...userWithoutPassword } = updatedUser;
      res.json({ success: true, user: userWithoutPassword });
    } catch (error) {
      console.error("Error simulating map completion:", error);
      res.status(500).json({ message: "Error simulating map completion" });
    }
  });

  apiRouter.post("/user/clear-map-celebration", async (req: Request, res: Response) => {
    const userId = req.session.userId;
    const { categoryId, grade } = req.body;

    if (!userId) {
      return res.status(401).json({ message: "Not authenticated" });
    }

    if (!categoryId && !grade) {
      return res.status(400).json({ message: "Category ID or Grade is required" });
    }

    try {
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      const tourStatus = (user.tourStatus as any) || {};
      const completedMaps = tourStatus.completedMaps || {};
      const gradeKey = normalizeGradeKey(grade);
      const mapKey = gradeKey || categoryId;
      completedMaps[mapKey] = 'celebrated';
      tourStatus.completedMaps = completedMaps;

      // Suppress any pending medal alerts to avoid popups after map completion
      if (tourStatus.pendingMedalAlert) {
        delete tourStatus.pendingMedalAlert;
      }

      const updatedUser = await storage.updateUser(userId, { tourStatus });
      const { password: _, ...userWithoutPassword } = updatedUser;
      res.json(userWithoutPassword);
    } catch (error) {
      console.error("Error clearing map celebration:", error);
      res.status(500).json({ message: "Error clearing map celebration" });
    }
  });

  // Add the /user endpoint as well
  apiRouter.get("/user", async (req: Request, res: Response) => {
    const userId = req.session.userId;

    if (!userId) {
      return res.status(401).json({ message: "Not authenticated" });
    }

    try {
      const user = await storage.getUser(userId);

      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      const freshUser = await ensureFreshSubscriptionStatus(user);
      const effective = await resolveEffectivePremium(freshUser);
      const teacherProfile = freshUser.role === 'teacher' ? await getTeacherProfileWithSchool(freshUser.id) : null;

      // Return user without password
      const { password: _, ...userWithoutPassword } = freshUser;
      res.json({
        ...userWithoutPassword,
        tourStatus: freshUser.tourStatus || {},
        isPremium: effective.isPremium,
        effectivePremium: effective.isPremium,
        premiumSource: effective.premiumSource,
        premiumSponsorName: effective.premiumSponsorName,
        teacherProfile,
        isImpersonating: !!req.session.originalAdminId
      });
    } catch (error) {
      console.error("Auth check error:", error);
      res.status(500).json({ message: "Error checking authentication" });
    }
  });

  // Node Mapping Routes
  apiRouter.get("/node-mappings/:mapId", async (req, res) => {
    try {
      const mapId = parseInt(req.params.mapId);
      if (isNaN(mapId)) return res.json([]);
      const mappings = await storage.getNodeContentMappings(mapId);
      res.json(mappings);
    } catch (error) {
      console.error("Error fetching node mappings:", error);
      res.status(500).json({ message: "Error al obtener vínculos de nodos" });
    }
  });

  apiRouter.post("/node-mappings", requireAdmin, async (req, res) => {
    try {
      const mappingData = insertNodeContentMappingSchema.parse(req.body);
      const mapping = await storage.upsertNodeContentMapping(mappingData);
      res.json(mapping);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Datos de vínculo inválidos", errors: error.errors });
      }
      console.error("Error upserting node mapping:", error);
      res.status(500).json({ message: "Error al guardar el vínculo del nodo" });
    }
  });

  apiRouter.get("/categories", async (_req, res) => {
    const categories = await storage.getCategories();
    res.json(categories);
  });

  apiRouter.post("/user/categories", async (req: Request, res: Response) => {
    const userId = req.session.userId;
    if (!userId) return res.status(401).json({ message: "Not authenticated" });

    const { categoryIds, categoryGrades, selectedGrade } = req.body as {
      categoryIds?: number[];
      categoryGrades?: Record<number, string[]>;
      selectedGrade?: string | number | null;
    };

    const gradeKey =
      selectedGrade !== undefined && selectedGrade !== null && String(selectedGrade).trim() !== ""
        ? String(selectedGrade).replace(/^grade-/i, "").trim()
        : null;
    const bundle =
      gradeKey && Object.prototype.hasOwnProperty.call(GRADE_BUNDLES, gradeKey)
        ? GRADE_BUNDLES[gradeKey]
        : undefined;

    if (!bundle && !Array.isArray(categoryIds)) {
      return res.status(400).json({ message: "Invalid data format" });
    }

    try {
      const user = await storage.getUser(userId);
      if (!user) return res.status(404).json({ message: "User not found" });

      // Check subscription limits logic
      // Free users: 1 single school grade bundle (grade-scoped maps) OR max 1 category
      // Subscribed users: unlimited
      const freshUser = await ensureFreshSubscriptionStatus(user);
      const effective = await resolveEffectivePremium(freshUser);
      const isSubscribed = effective.isPremium;

      const buildBundlePayload = (b: Array<{ categoryId: number; grade: string | null }>) => {
        const ids: number[] = [];
        const gradesMap: Record<number, string[]> = {};
        for (const item of b) {
          if (!ids.includes(item.categoryId)) ids.push(item.categoryId);
          gradesMap[item.categoryId] = item.grade !== null ? [item.grade] : [];
        }
        return { ids, gradesMap };
      };

      if (!isSubscribed) {
        if (bundle && bundle.length > 0) {
          const { ids, gradesMap } = buildBundlePayload(bundle);
          await storage.updateUserCategories(userId, ids, gradesMap);
          return res.json({ success: true, message: "Grado asignado correctamente" });
        }

        const safeIds = Array.isArray(categoryIds) ? categoryIds : [];
        if (safeIds.length > 1) {
          return res.status(403).json({
            message: "Solo puedes seleccionar 1 materia con el plan gratuito. Suscríbete para acceder a todas.",
            requiresSubscription: true
          });
        }

        await storage.updateUserCategories(userId, safeIds, categoryGrades);
        return res.json({ success: true, message: "Categorías actualizadas correctamente" });
      }

      if (bundle && bundle.length > 0 && (!categoryGrades || Object.keys(categoryGrades).length === 0)) {
        const { ids, gradesMap } = buildBundlePayload(bundle);
        await storage.updateUserCategories(userId, ids, gradesMap);
        return res.json({ success: true, message: "Grado asignado correctamente" });
      }

      const finalIds = Array.isArray(categoryIds) ? categoryIds : bundle ? buildBundlePayload(bundle).ids : [];
      const finalGrades = categoryGrades || (bundle ? buildBundlePayload(bundle).gradesMap : undefined);
      await storage.updateUserCategories(userId, finalIds, finalGrades);

      res.json({ success: true, message: "Categorías actualizadas correctamente" });
    } catch (error) {
      console.error("Error updating user categories:", error);
      res.status(500).json({ message: "Error al actualizar las materias" });
    }
  });

  // Import public quiz progress
  apiRouter.post("/user/import-progress", async (req: Request, res: Response) => {
    const userId = req.session.userId;
    if (!userId) return res.status(401).json({ message: "Not authenticated" });

    const { quizId, score, answers: userAnswers, totalQuestions } = req.body;

    if (!quizId || score === undefined) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    try {
      // Check if progress already exists to avoid duplicates
      const existingProgress = await storage.getStudentProgressByQuiz(userId, quizId);
      if (existingProgress) {
        return res.json({ message: "Progress already exists", progress: existingProgress });
      }

      // Create progress
      const progress = await storage.createStudentProgress({
        userId,
        quizId,
        status: "completed",
        score: Number(score),
        completedQuestions: totalQuestions || 10, // Default to 10 if missing
        timeSpent: Math.max(Number(req.body.timeSpent) || 60, 60), // Ensure at least 60 seconds (1 min) to avoid NaN/0 min display
        completedAt: new Date(),
        hintsUsed: 0
      });

      // Optionally import answers if provided
      if (Array.isArray(userAnswers)) {
        for (const ans of userAnswers) {
          await storage.createStudentAnswer({
            progressId: progress.id,
            questionId: ans.questionId,
            answerId: ans.answerId, // Fixed: use correct property from client
            isCorrect: ans.isCorrect,
            timeSpent: 0
          });
        }
      }

      res.json({ success: true, progress });
    } catch (error) {
      console.error("Error importing progress:", error);
      res.status(500).json({ message: "Error importing progress" });
    }
  });

  apiRouter.get("/user/won-duels", requireAuth, async (req: Request, res: Response) => {
    try {
      const count = await storage.getWonDuelsCount(req.session.userId!);
      res.json({ count });
    } catch (error) {
      res.status(500).json({ message: "Error al obtener victorias" });
    }
  });

  // Update user profile
  // Update user profile
  apiRouter.patch("/user", async (req: Request, res: Response) => {
    const userId = req.session.userId;
    if (!userId) return res.status(401).json({ message: "Not authenticated" });

    const { username, email, currentPassword, newPassword, tourStatus } = req.body;

    // Validate input
    if (username && (typeof username !== 'string' || username.trim().length < 3)) {
      return res.status(400).json({ message: "El nombre de usuario debe tener al menos 3 caracteres" });
    }

    if (email && (typeof email !== 'string' || !email.includes('@') || !email.includes('.'))) {
      return res.status(400).json({ message: "El correo electrónico no es válido (debe contener '@' y un '.')" });
    }

    try {
      const user = await storage.getUser(userId);
      if (!user) return res.status(404).json({ message: "Usuario no encontrado" });

      // Password Change Logic
      if (newPassword) {
        if (!currentPassword) {
          return res.status(400).json({ message: "Debes ingresar tu contraseña actual" });
        }
        // Verify current password (supports scrypt hash & legacy plaintext)
        if (!verifyPassword(String(currentPassword), user.password)) {
          return res.status(400).json({ message: "La contraseña actual es incorrecta" });
        }
        if (newPassword.length < 6) {
          return res.status(400).json({ message: "La nueva contraseña debe tener al menos 6 caracteres" });
        }
      }

      // Check if username is taken by another user
      if (username && username !== user.username) {
        const existingUser = await storage.getUserByUsername(username);
        if (existingUser && existingUser.id !== userId) {
          return res.status(400).json({ message: "El nombre de usuario ya está en uso" });
        }
      }

      // Check if email is taken by another user (if email is provided)
      if (email && email !== user.email) {
        const existingEmailUser = await storage.getUserByEmail(email);
        if (existingEmailUser && existingEmailUser.id !== userId) {
          return res.status(400).json({ message: "El correo electrónico ya está en uso" });
        }
      }

      const updateData: any = {};
      if (username) updateData.username = username;
      if (email) updateData.email = email;
      if (newPassword) updateData.password = hashPassword(String(newPassword));
      if (tourStatus && typeof tourStatus === 'object') {
        const currentTour = (user.tourStatus && typeof user.tourStatus === 'object')
          ? (user.tourStatus as Record<string, any>)
          : {};
        updateData.tourStatus = { ...currentTour, ...tourStatus };
      }
      if (req.body.avatar !== undefined) updateData.avatar = req.body.avatar;

      const updatedUser = await storage.updateUser(userId, updateData);

      const { password: _, ...userWithoutPassword } = updatedUser;
      res.json(userWithoutPassword);
    } catch (error) {
      console.error("Error updating user:", error);
      res.status(500).json({ message: "Error al actualizar el perfil" });
    }
  });

  // Avatar Endpoints
  apiRouter.post("/user/avatar", async (req: Request, res: Response) => {
    const userId = req.session.userId;
    if (!userId) return res.status(401).json({ message: "No autenticado" });

    const { avatar } = req.body;
    if (avatar !== null && typeof avatar !== 'string') {
      return res.status(400).json({ message: "Formato de avatar inválido" });
    }

    if (typeof avatar === 'string' && avatar.length > 350000) {
      return res.status(400).json({ message: "La imagen es demasiado pesada (máximo 250 KB)" });
    }

    try {
      const updatedUser = await storage.updateUser(userId, { avatar: avatar || null });
      const { password: _, ...userWithoutPassword } = updatedUser;
      res.json(userWithoutPassword);
    } catch (error) {
      console.error("Error al actualizar avatar:", error);
      res.status(500).json({ message: "Error al actualizar la foto de perfil" });
    }
  });

  apiRouter.delete("/user/avatar", async (req: Request, res: Response) => {
    const userId = req.session.userId;
    if (!userId) return res.status(401).json({ message: "No autenticado" });

    try {
      const updatedUser = await storage.updateUser(userId, { avatar: null });
      const { password: _, ...userWithoutPassword } = updatedUser;
      res.json(userWithoutPassword);
    } catch (error) {
      console.error("Error al eliminar avatar:", error);
      res.status(500).json({ message: "Error al eliminar la foto de perfil" });
    }
  });

  // Math Tip Status/Fetch Endpoint
  apiRouter.get("/user/math-tip", async (req: Request, res: Response) => {
    const userId = req.session.userId;
    if (!userId) return res.status(401).json({ message: "Not authenticated" });

    try {
      const user = await storage.getUser(userId);
      if (!user) return res.status(404).json({ message: "User not found" });

      const today = new Date().toISOString().split('T')[0];
      const lastGenerated = user.mathTipLastGeneratedAt ? new Date(user.mathTipLastGeneratedAt).toISOString().split('T')[0] : null;
      const claimed = user.mathTipClaimedAt ? new Date(user.mathTipClaimedAt).toISOString().split('T')[0] === today : false;

      // If we have a tip from today or a previous day that hasn't been claimed yet, return it
      // Actually, if it was generated on a previous day and never claimed, we can still show it.
      // But if it was generated today, it's definitely the "tip of the day".
      
      // Parse JSON content (new format) or handle legacy plain text
      let tipText = user.mathTipContent || "";
      let tipContext = "";
      let tipImage = "";
      try {
        const parsed = JSON.parse(tipText);
        tipText = parsed.tip || tipText;
        tipContext = parsed.context || "";
        tipImage = parsed.imageUrl || "";
      } catch { /* legacy plain text tip, use as-is */ }

      res.json({
        tip: tipText,
        context: tipContext,
        imageUrl: tipImage,
        lastGenerated: user.mathTipLastGeneratedAt,
        claimed: claimed,
        isToday: lastGenerated === today
      });
    } catch (error) {
      console.error("[MathTip Status] Error:", error);
      res.status(500).json({ message: "Error al obtener estado del tip" });
    }
  });

  // Generate Math Tip On Demand
  apiRouter.post("/user/math-tip/generate", async (req: Request, res: Response) => {
    const userId = req.session.userId;
    if (!userId) return res.status(401).json({ message: "Not authenticated" });

    try {
      const user = await storage.getUser(userId);
      if (!user) return res.status(404).json({ message: "User not found" });

      const today = new Date().toISOString().split('T')[0];
      const lastGenerated = user.mathTipLastGeneratedAt ? new Date(user.mathTipLastGeneratedAt).toISOString().split('T')[0] : null;

      // If already generated today, just return existing
      if (lastGenerated === today && user.mathTipContent) {
        try {
          const parsed = JSON.parse(user.mathTipContent);
          return res.json({ 
            tip: parsed.tip || user.mathTipContent, 
            context: parsed.context || "", 
            imageUrl: parsed.imageUrl || "",
            lastGenerated: user.mathTipLastGeneratedAt 
          });
        } catch {
          return res.json({ tip: user.mathTipContent, context: "", imageUrl: "", lastGenerated: user.mathTipLastGeneratedAt });
        }
      }

      // 1. Get context for AI (mistakes in recent quizzes)
      const allProgress = await storage.getStudentProgress(userId);
      const completedProgress = allProgress
        .filter(p => p.status === "completed" && p.score !== null)
        .sort((a, b) => new Date(b.completedAt || 0).getTime() - new Date(a.completedAt || 0).getTime())
        .slice(0, 10);

      let aiContext = "El estudiante está aprendiendo matemáticas. Genera un tip motivador general.";
      let questionReference = ""; // The question shown as reminder in the UI
      let questionImage = "";     // Image for the reminder question

      if (completedProgress.length > 0) {
        const randomProgress = completedProgress[Math.floor(Math.random() * completedProgress.length)];
        const quiz = await storage.getQuiz(randomProgress.quizId);
        
        if (quiz) {
          const answers = await storage.getStudentAnswersByProgress(randomProgress.id);
          const wrongAnswers = answers.filter(a => a.isCorrect === false);

          if (wrongAnswers.length > 0) {
            // Pick one wrong answer question to focus on
            const focusQuestion = await storage.getQuestion(wrongAnswers[0].questionId);
            if (focusQuestion) {
              const cleanQuestion = focusQuestion.content.replace(/¡([^¡]+)¡/g, '$1').replace(/¡/g, '').trim();
              questionReference = `${quiz.title}: ${cleanQuestion}`;
              questionImage = focusQuestion.imageUrl || "";
              aiContext = `El estudiante falló esta pregunta del cuestionario "${quiz.title}": "${cleanQuestion}". Genera un tip que ayude a entender el concepto detrás de esta pregunta específica.`;
            }
          } else {
            aiContext = `El estudiante completó el cuestionario "${quiz.title}" correctamente. Genera un tip avanzado relacionado con ese tema.`;
          }
        }
      }

      // 2. Generate Tip with DeepSeek
      const apiKey = process.env.DEEPSEEK_API_KEY;
      let generatedTip = "Recuerda revisar siempre los signos en tus operaciones matemáticas.";

      if (apiKey) {
        const prompt = `Actúa como AlanMath, profesor experto de matemáticas. Genera un "Chispazo Matemático" pedagógico y motivador.

REGLAS DE FORMATO:
1. Puedes usar exclamaciones españolas normales como "¡Tú puedes!" en el texto.
2. Para fórmulas usa EXCLUSIVAMENTE \\( expresión \\) para inline y \\[ expresión \\] para bloque.
3. PROHIBIDO usar $ como delimitador matemático.
4. Máximo 80 palabras. Sé directo y claro.

TAREA: ${aiContext}

Genera SOLO el tip, sin saludos introductorios. Empieza directo con el concepto o tip clave.`;

        const response = await fetch('https://api.deepseek.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model: 'deepseek-chat',
            messages: [{ role: 'user', content: prompt }],
            temperature: 0.7,
            max_tokens: 300,
          }),
        });

        if (response.ok) {
          const data = await response.json();
          let rawTip = data.choices?.[0]?.message?.content?.trim() || generatedTip;
          // Sanitize AI-generated $ signs:
          rawTip = rawTip.replace(/\$\$([\s\S]*?)\$\$/g, '\\[$1\\]');                      // $$ block → \[ \]
          rawTip = rawTip.replace(/\$\s*((?:\\[a-zA-Z]+|[0-9])[^$\n]*?)\s*\$/g, '\\($1\\)'); // $ math $ → \( \)
          rawTip = rawTip.replace(/^\$/gm, '');                                              // stray $ at line start
          rawTip = rawTip.replace(/\$/g, '');                                               // remaining stray $
          generatedTip = rawTip;
        }
      }

      // 3. Save to DB as JSON with context + tip + image
      const tipPayload = JSON.stringify({ 
        context: questionReference, 
        tip: generatedTip,
        imageUrl: questionImage 
      });
      await storage.updateUser(userId, {
        mathTipContent: tipPayload,
        mathTipLastGeneratedAt: new Date().toISOString(),
        mathTipClaimedAt: null // Reset claim status for the new tip
      });

      res.json({ 
        tip: generatedTip, 
        context: questionReference, 
        imageUrl: questionImage,
        lastGenerated: new Date().toISOString() 
      });

    } catch (error) {
      console.error("[MathTip Generate] Error:", error);
      res.status(500).json({ message: "Error al generar el chispazo matemático" });
    }
  });

  // Claim Math Tip Reward
  apiRouter.post("/user/math-tip/claim", async (req: Request, res: Response) => {
    const userId = req.session.userId;
    if (!userId) return res.status(401).json({ message: "Not authenticated" });

    try {
      const user = await storage.getUser(userId);
      if (!user) return res.status(404).json({ message: "User not found" });

      const today = new Date().toISOString().split('T')[0];
      const claimedAtDate = user.mathTipClaimedAt ? new Date(user.mathTipClaimedAt).toISOString().split('T')[0] : null;

      if (claimedAtDate === today) {
        return res.status(400).json({ message: "Ya has reclamado tu recompensa de hoy" });
      }

      // Add 1 credit and mark as claimed
      await storage.updateUser(userId, {
        hintCredits: (user.hintCredits || 0) + 1,
        mathTipClaimedAt: new Date().toISOString()
      });

      res.json({ 
        message: "¡Recompensa reclamada con éxito! +1 Crédito",
        newCredits: (user.hintCredits || 0) + 1
      });

    } catch (error) {
      console.error("[MathTip Claim] Error:", error);
      res.status(500).json({ message: "Error al reclamar recompensa" });
    }
  });

  // AI Diagnosis Endpoint
  apiRouter.post("/generate-diagnosis", async (req: Request, res: Response) => {
    try {
      const { quizTitle, score, totalQuestions, wrongAnswers } = req.body;

      // Basic validation
      if (typeof score !== 'number' || !Array.isArray(wrongAnswers)) {
        return res.status(400).json({ message: "Invalid data format" });
      }

      // If no errors, return generic positive message
      if (wrongAnswers.length === 0) {
        return res.json({
          diagnosis: "¡Excelente trabajo! Demuestras un dominio sólido de los temas evaluados. Estás listo para avanzar a conceptos más complejos."
        });
      }

      const apiKey = process.env.DEEPSEEK_API_KEY || process.env.VITE_DEEPSEEK_API_KEY;
      if (!apiKey) {
        return res.json({
          diagnosis: "Detectamos algunos errores. Te recomendamos revisar los temas donde fallaste y practicar más."
        });
      }

      // Construct prompt for DeepSeek
      const context = `
        Cuestionario: "${quizTitle}"
        Nota: ${score}/${totalQuestions}
        Preguntas falladas y sus temas/contenido:
        ${wrongAnswers.map((a: any) => `- ${a.question.replace(/¡/g, '')}`).join('\n')}
      `;

      const prompt = `
        Actúa como un profesor de matemáticas experto.
        Analiza los errores del estudiante en el cuestionario "${quizTitle}".
        
        Contexto:
        ${context}

        Tu tarea:
        1. Identifica los 2 o 3 temas PRINCIPALES donde falló.
        2. Para cada tema, da un consejo muy breve (máx 10 palabras).
        3. IMPORTANTE: No uses los signos de exclamación '¡' ni '!' para puntuación de texto. Úsalos ÚNICAMENTE para delimitar fórmulas matemáticas en LaTeX (ejemplo: ¡ x^2 ¡).
        3. IMPORTANTE: No uses los signos de exclamación '¡' ni '!' para puntuación de texto. Úsalos ÚNICAMENTE para delimitar fórmulas matemáticas en LaTeX (ejemplo: ¡ x^2 ¡).
        4. Devuelve SOLO un JSON válido con este formato (sin markdown):
        [
          { "topic": "Nombre del Tema", "status": "danger", "message": "Consejo breve" },
          { "topic": "Nombre del Tema 2", "status": "danger", "message": "Consejo breve" }
        ]
      `;

      const response = await fetch('https://api.deepseek.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'deepseek-chat',
          messages: [{ role: 'user', content: prompt }],
          temperature: 0.5,
          max_tokens: 300,
          response_format: { type: 'json_object' }
        }),
      });

      if (!response.ok) {
        throw new Error("DeepSeek API error");
      }

      const data = await response.json();
      let diagnosis;
      try {
        diagnosis = cleanAiJson(data.choices?.[0]?.message?.content || "[]");
        // Ensure it's an array (DeepSeek might wrap it in an object sometimes)
        if (!Array.isArray(diagnosis) && diagnosis.diagnosis) {
          diagnosis = diagnosis.diagnosis;
        }
      } catch (e) {
        console.error("Error parsing AI JSON:", e);
        diagnosis = "Revisa los temas marcados en rojo en el detalle de abajo.";
      }

      res.json({ diagnosis });

    } catch (error) {
      console.error("[Diagnosis] Error generating diagnosis:", error);
      res.json({
        diagnosis: "Detectamos algunos conceptos que necesitan refuerzo. Con práctica constante y explicaciones claras, subirás de nivel rápidamente."
      });
    }
  });

  // --- ENGINE: GENERADOR MÁGICO DE CUESTIONARIOS IA ---
  apiRouter.post("/ai/generate-quiz", requireAuth, async (req: Request, res: Response) => {
    const userId = req.session.userId!;
    const { categoryId, subcategoryId, topicDescription, questionCount, difficulty, timeLimit } = req.body;

    try {
      // 0. Sincronizar secuencias (Escudo contra importaciones manuales)
      await storage.synchronizeSequences();

      // 1. Verificar permisos y créditos
      const user = await storage.getUser(userId);
      if (!user) return res.status(404).json({ message: "Usuario no encontrado" });

      if (!user.canCreateAiQuizzes && user.role !== 'admin') {
        return res.status(403).json({ message: "No tienes permiso para crear cuestionarios mágicos. Contacta al administrador." });
      }

      const COST = (user.role === 'admin' || userId === 1 || userId === 2) ? 0 : 10;
      if (user.hintCredits < COST) {
        return res.status(403).json({ message: "No tienes suficientes créditos para realizar una creación mágica. ¡Sigue ganando créditos terminando cuestionarios o entrenamientos!" });
      }

      // 2. Generar Datos con IA
      const category = await storage.getCategory(parseInt(categoryId));
      const subcategory = subcategoryId ? await storage.getSubcategory(parseInt(subcategoryId)) : null;

      const quizContent = await generateAiQuizData({
        topicDescription,
        categoryName: category?.name || 'Matemáticas',
        subcategoryName: subcategory?.name,
        difficulty,
        questionCount: questionCount || 10
      });

      // 4. PERSISTENCIA EN TRANSACCIÓN Y COBRO
      const result = await db.transaction(async (tx) => {
        // Descontar créditos
        await tx.update(users)
          .set({ hintCredits: user.hintCredits - COST })
          .where(eq(users.id, userId));

        // Preparar descripción con sugerencia si existe subcategoría
        let finalDescription = quizContent.description || `Generado por IA sobre: ${topicDescription}`;
        if (subcategory) {
          finalDescription += ` [Tema sugerido: ${subcategory.name}]`;
        }

        // Crear el Quiz
        const [newQuiz] = await tx.insert(quizzes).values({
          title: quizContent.title,
          description: finalDescription,
          categoryId: parseInt(categoryId),
          subcategoryId: null, // Siempre NULL para que no aparezca en el mapa hasta ser promovido
          totalQuestions: quizContent.questions.length,
          timeLimit: (parseInt(timeLimit) || 15) * 60,
          difficulty: difficulty || 'medium',
          isPublic: false,
          isAiGenerated: true,
          createdByUserId: userId,
          sortOrder: 999
        }).returning();

        // Crear Preguntas y Respuestas
        for (const q of quizContent.questions) {
          const [createdQuestion] = await tx.insert(questionsTable).values({
            quizId: newQuiz.id,
            content: q.content,
            difficulty: difficulty === 'easy' ? 1 : difficulty === 'hard' ? 3 : 2,
            type: 'multiple_choice',
            points: 1,
            explanation: q.explanation || null
          }).returning();

          // BARAJAR OPCIONES (Fail-safe contra sesgo de la IA)
          const shuffledOptions = [...q.options].sort(() => Math.random() - 0.5);

          await tx.insert(answers).values(
            shuffledOptions.map((opt: any) => ({
              questionId: createdQuestion.id,
              content: opt.text || opt.content,
              isCorrect: opt.isCorrect
            }))
          );
        }
        return newQuiz;
      });

      res.status(201).json({
        message: "¡Cuestionario mágico creado con éxito!",
        quizId: result.id,
        creditsRemaining: user.hintCredits - COST
      });

    } catch (error) {
      console.error("Magic Quiz Generation Error:", error);
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "Error inesperado en la generación mágica." 
      });
    }
  });

  // Create custom exam / simulacro from selected roadmap nodes (Real AlanMath question bank)
  apiRouter.post("/quizzes/create-from-nodes", requireAuth, async (req: Request, res: Response) => {
    const userId = req.session.userId!;
    try {
      const { categoryId, title, topics, questionCount, timeLimitMinutes } = req.body as {
        categoryId: number;
        title?: string;
        topics: Array<{ nodeId: string; label: string; subcategoryIds?: number[]; quizIds?: number[] }>;
        questionCount?: number;
        timeLimitMinutes?: number;
      };

      const parsedCatId = Number(categoryId);
      if (isNaN(parsedCatId) || parsedCatId <= 0) {
        return res.status(400).json({ message: "Categoría inválida." });
      }
      if (!Array.isArray(topics) || topics.length === 0 || topics.length > 25) {
        return res.status(400).json({ message: "Debes seleccionar entre 1 y 25 temas o cuestionarios." });
      }

      const actorUser = await storage.getUser(userId);
      if (!actorUser) return res.status(404).json({ message: "Usuario no encontrado." });
      const isActorAdmin = actorUser.role === "admin";
      const isActorTeacher = actorUser.role === "teacher";

      if (isActorTeacher) {
        const access = await canTeacherAccessCategory(userId, parsedCatId, { allowIfAnyGradeUnlocked: true });
        if (!access.allowed) {
          return res.status(403).json({
            message: access.message || "Esta materia no está incluida en tu plan docente actual.",
          });
        }
      }

      const targetCount = Math.min(25, Math.max(5, Math.round(Number(questionCount) || 15)));
      const clampedMinutes = Math.min(90, Math.max(5, Math.round(Number(timeLimitMinutes) || 25)));

      // Shield against out-of-sync sequences after manual imports
      await storage.synchronizeSequences();

      // Batch-load all candidate quizzes once (no N+1) and exclude other users' private quizzes (IDOR fix)
      const allSubIds = new Set<number>();
      const allExplicitQuizIds = new Set<number>();
      const normalizedTopicMeta = topics.map((t) => {
        const subIds = Array.isArray(t.subcategoryIds)
          ? Array.from(new Set(t.subcategoryIds.map(Number).filter((n) => Number.isFinite(n) && n > 0)))
          : [];
        const quizIds = Array.isArray(t.quizIds)
          ? Array.from(new Set(t.quizIds.map(Number).filter((n) => Number.isFinite(n) && n > 0)))
          : [];
        subIds.forEach((s) => allSubIds.add(s));
        quizIds.forEach((q) => allExplicitQuizIds.add(q));
        return { label: String(t.label || "Tema").trim(), subIds, quizIds };
      });

      const visibilityFilter = isActorAdmin
        ? eq(quizzes.isAiGenerated, false)
        : and(
            eq(quizzes.isAiGenerated, false),
            or(
              eq(quizzes.isPublic, true),
              isNull(quizzes.createdByUserId),
              eq(quizzes.createdByUserId, userId)
            )
          );

      const candidateMap = new Map<
        number,
        { id: number; subcategoryId: number | null; categoryId: number | null; createdByUserId: number | null }
      >();

      if (allSubIds.size > 0) {
        const bySub = await db
          .select({
            id: quizzes.id,
            subcategoryId: quizzes.subcategoryId,
            categoryId: quizzes.categoryId,
            createdByUserId: quizzes.createdByUserId,
          })
          .from(quizzes)
          .where(and(inArray(quizzes.subcategoryId, Array.from(allSubIds)), visibilityFilter));
        for (const r of bySub) candidateMap.set(r.id, r);
      }

      if (allExplicitQuizIds.size > 0) {
        const byId = await db
          .select({
            id: quizzes.id,
            subcategoryId: quizzes.subcategoryId,
            categoryId: quizzes.categoryId,
            createdByUserId: quizzes.createdByUserId,
          })
          .from(quizzes)
          .where(and(inArray(quizzes.id, Array.from(allExplicitQuizIds)), visibilityFilter));
        for (const r of byId) candidateMap.set(r.id, r);
      }

      if (isActorTeacher) {
        const checkedCats = new Set<number>();
        for (const q of Array.from(candidateMap.values())) {
          if (q.createdByUserId !== userId && q.categoryId && !checkedCats.has(Number(q.categoryId))) {
            checkedCats.add(Number(q.categoryId));
            const srcAccess = await canTeacherAccessCategory(userId, Number(q.categoryId), {
              allowIfAnyGradeUnlocked: true,
            });
            if (!srcAccess.allowed) {
              return res.status(403).json({
                message: srcAccess.message || "Uno o más temas pertenecen a una materia bloqueada en tu plan.",
              });
            }
          }
        }
      }

      const allQuizIds = Array.from(candidateMap.keys());
      if (allQuizIds.length === 0) {
        return res.status(404).json({
          message: "Los nodos seleccionados aún no tienen preguntas disponibles en el banco.",
        });
      }

      const allQuestionsRows = await db
        .select()
        .from(questionsTable)
        .where(inArray(questionsTable.quizId, allQuizIds));

      const questionsByQuizId = new Map<number, typeof allQuestionsRows>();
      for (const q of allQuestionsRows) {
        const list = questionsByQuizId.get(q.quizId) || [];
        list.push(q);
        questionsByQuizId.set(q.quizId, list);
      }

      const shuffleArr = <T,>(arr: T[]): T[] => {
        const copy = [...arr];
        for (let i = copy.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [copy[i], copy[j]] = [copy[j], copy[i]];
        }
        return copy;
      };

      const topicPools: Array<{ label: string; questions: any[] }> = [];
      for (const topic of normalizedTopicMeta) {
        const matchedQuizIds = new Set<number>();
        for (const qid of topic.quizIds) {
          if (candidateMap.has(qid)) matchedQuizIds.add(qid);
        }
        for (const q of Array.from(candidateMap.values())) {
          if (q.subcategoryId && topic.subIds.includes(Number(q.subcategoryId))) {
            matchedQuizIds.add(q.id);
          }
        }
        const bucketQs: any[] = [];
        for (const qid of Array.from(matchedQuizIds)) {
          const qs = questionsByQuizId.get(qid);
          if (qs && qs.length > 0) bucketQs.push(...qs);
        }
        if (bucketQs.length > 0) {
          topicPools.push({ label: topic.label, questions: shuffleArr(bucketQs) });
        }
      }

      if (topicPools.length === 0) {
        return res.status(404).json({
          message: "Los nodos seleccionados aún no tienen preguntas disponibles en el banco.",
        });
      }

      // Proportional round-robin selection across topics (dedup inside loop so overlapping topics don't starve)
      const seenQuestionIds = new Set<number>();
      const selected: Array<{ question: any; sourceTopic: string }> = [];
      let round = 0;
      while (selected.length < targetCount) {
        let addedInRound = false;
        for (const pool of topicPools) {
          if (selected.length >= targetCount) break;
          while (round < pool.questions.length && seenQuestionIds.has(pool.questions[round].id)) {
            pool.questions.splice(round, 1);
          }
          if (round < pool.questions.length) {
            const picked = pool.questions[round];
            seenQuestionIds.add(picked.id);
            selected.push({ question: picked, sourceTopic: pool.label });
            addedInRound = true;
          }
        }
        if (!addedInRound) break;
        round++;
      }

      const sourceQuestionIds = selected.map((s) => s.question.id);
      const sourceAnswers = await db
        .select()
        .from(answers)
        .where(inArray(answers.questionId, sourceQuestionIds));

      const answersByQuestion = new Map<number, typeof sourceAnswers>();
      for (const a of sourceAnswers) {
        const list = answersByQuestion.get(a.questionId) || [];
        list.push(a);
        answersByQuestion.set(a.questionId, list);
      }

      const topicLabels = topics.map((t) => String(t.label || "Tema").trim()).filter(Boolean);
      const rawTitle =
        title && String(title).trim().length > 0
          ? String(title).trim()
          : `Simulacro: ${topicLabels.slice(0, 3).join(" · ")}${topicLabels.length > 3 ? ` (+${topicLabels.length - 3})` : ""}`;
      const finalTitle = rawTitle.slice(0, 120);
      const finalDescription = `Simulacro personalizado generado desde el mapa (${topicLabels.join(", ")}).`.slice(0, 480);

      const newQuiz = await db.transaction(async (tx) => {
        const [createdQuiz] = await tx
          .insert(quizzes)
          .values({
            title: finalTitle,
            description: finalDescription,
            categoryId: parsedCatId,
            subcategoryId: null, // Keep out of the map
            totalQuestions: selected.length,
            timeLimit: clampedMinutes * 60,
            difficulty: "medium",
            isPublic: false,
            isAiGenerated: false,
            createdByUserId: userId,
            sortOrder: 999,
          })
          .returning();

        for (const item of selected) {
          const orig = item.question;
          const origVars =
            orig.variables && typeof orig.variables === "object" && !Array.isArray(orig.variables)
              ? orig.variables
              : {};

          const [createdQuestion] = await tx
            .insert(questionsTable)
            .values({
              quizId: createdQuiz.id,
              content: orig.content,
              type: orig.type,
              difficulty: orig.difficulty,
              points: orig.points,
              imageUrl: orig.imageUrl,
              hint1: orig.hint1,
              hint2: orig.hint2,
              hint3: orig.hint3,
              explanation: orig.explanation,
              variables: { ...origVars, sourceTopic: item.sourceTopic },
            })
            .returning();

          const origAnswers = answersByQuestion.get(orig.id) || [];
          if (origAnswers.length > 0) {
            await tx.insert(answers).values(
              origAnswers.map((a) => ({
                questionId: createdQuestion.id,
                content: a.content,
                isCorrect: a.isCorrect,
                explanation: a.explanation,
              }))
            );
          }
        }

        return createdQuiz;
      });

      res.status(201).json({
        quizId: newQuiz.id,
        totalQuestions: selected.length,
        message: "¡Simulacro creado con éxito!",
      });
    } catch (error) {
      console.error("Create exam from nodes error:", error);
      res.status(500).json({
        message: error instanceof Error ? error.message : "Error al crear el simulacro desde el mapa.",
      });
    }
  });

  // Error Notebook ("Zona de Revancha"): list active un-graduated errors
  apiRouter.get("/user/error-notebook", requireAuth, async (req: Request, res: Response) => {
    const userId = req.session.userId!;
    try {
      const catParam = req.query.categoryId ? Number(req.query.categoryId) : undefined;
      const categoryId = catParam && !isNaN(catParam) && catParam > 0 ? catParam : undefined;
      const notebook = await storage.getActiveErrorNotebook(userId, categoryId);
      res.json(notebook);
    } catch (error) {
      console.error("Error fetching error notebook:", error);
      res.status(500).json({ message: "Error al cargar el cuaderno de errores." });
    }
  });

  // Global daily streak + freeze endpoints
  apiRouter.get("/user/streak", requireAuth, async (req: Request, res: Response) => {
    let targetUserId = req.session.userId!;
    try {
      const requestedId = req.query.user_id ? Number(req.query.user_id) : null;
      if (requestedId && !isNaN(requestedId) && requestedId !== targetUserId) {
        const caller = await storage.getUser(targetUserId);
        if (caller?.role === "admin" || caller?.role === "parent" || caller?.role === "teacher") {
          targetUserId = requestedId;
        }
      }
      const streak = await storage.getGlobalStreak(targetUserId);
      res.json(streak);
    } catch (error) {
      console.error("Error fetching global streak:", error);
      res.status(500).json({ message: "Error al cargar la racha diaria." });
    }
  });

  apiRouter.post("/user/streak/buy-freeze", requireAuth, async (req: Request, res: Response) => {
    const userId = req.session.userId!;
    try {
      const result = await storage.buyStreakFreeze(userId);
      res.json({
        ...result,
        message: "¡Protector de Racha adquirido!",
      });
    } catch (error: any) {
      res.status(400).json({
        message: error instanceof Error ? error.message : "No se pudo comprar el Protector de Racha.",
      });
    }
  });

  // --- Verifiable Mastery Certificates (Phase 4) ---
  const generateCertCode = (): string => {
    const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    const year = new Date().getFullYear();
    let suffix = "";
    for (let i = 0; i < 4; i++) {
      suffix += alphabet[Math.floor(Math.random() * alphabet.length)];
    }
    return `AM-${year}-${suffix}`;
  };

  apiRouter.post("/certificates/claim", requireAuth, async (req: Request, res: Response) => {
    const userId = req.session.userId!;
    try {
      const { categoryId, gradeLevel, title, averageScore, totalQuizzes, clientCompleted } = req.body as {
        categoryId: number;
        gradeLevel?: string | null;
        title?: string;
        averageScore?: number;
        totalQuizzes?: number;
        clientCompleted?: boolean;
      };

      const parsedCatId = Number(categoryId);
      if (isNaN(parsedCatId) || parsedCatId <= 0) {
        return res.status(400).json({ message: "Categoría inválida." });
      }
      const normalizedGrade = gradeLevel && String(gradeLevel).trim() ? String(gradeLevel).trim() : null;

      // Return existing certificate if already issued (idempotent)
      const existingRows = await db
        .select()
        .from(certificates)
        .where(
          and(
            eq(certificates.userId, userId),
            eq(certificates.categoryId, parsedCatId),
            normalizedGrade ? eq(certificates.gradeLevel, normalizedGrade) : isNull(certificates.gradeLevel)
          )
        )
        .limit(1);

      if (existingRows.length > 0) {
        return res.json(existingRows[0]);
      }

      // Check completion eligibility
      const user = await storage.getUser(userId);
      if (!user) return res.status(404).json({ message: "Usuario no encontrado." });

      const tourStatus = (user.tourStatus && typeof user.tourStatus === "object" ? user.tourStatus : {}) as Record<string, any>;
      const completedMaps = (tourStatus.completedMaps && typeof tourStatus.completedMaps === "object" ? tourStatus.completedMaps : {}) as Record<string, any>;

      const isCompletedInTour = normalizedGrade
        ? Boolean(completedMaps[normalizedGrade] || completedMaps[`${parsedCatId}_${normalizedGrade}`])
        : Boolean(completedMaps[parsedCatId] || completedMaps[String(parsedCatId)]);

      const completedRows = await db
        .select({
          score: studentProgress.score,
        })
        .from(studentProgress)
        .innerJoin(quizzes, eq(studentProgress.quizId, quizzes.id))
        .where(
          and(
            eq(studentProgress.userId, userId),
            eq(quizzes.categoryId, parsedCatId),
            eq(studentProgress.status, "completed")
          )
        );

      const isAdminUser = user.role === "admin";
      if (!isAdminUser && !isCompletedInTour && !(clientCompleted && completedRows.length > 0)) {
        return res.status(403).json({
          message: "Debes completar el 100% de esta materia o grado para obtener tu certificado oficial.",
        });
      }

      const category = await storage.getCategory(parsedCatId);
      const validScores = completedRows
        .map((r) => Number(r.score))
        .filter((s) => !isNaN(s) && s >= 0);
      const serverAvg =
        validScores.length > 0
          ? Number((validScores.reduce((acc, s) => acc + s, 0) / validScores.length).toFixed(1))
          : 0;

      const finalAvg =
        typeof averageScore === "number" && !isNaN(averageScore) && averageScore > 0
          ? Number(averageScore.toFixed(1))
          : serverAvg || 10.0;
      const finalTotalQuizzes =
        typeof totalQuizzes === "number" && totalQuizzes > 0
          ? Math.round(totalQuizzes)
          : completedRows.length;
      const finalTitle =
        (title && String(title).trim()) ||
        (normalizedGrade ? `${category?.name || "Materia"} (${normalizedGrade})` : category?.name || "Maestría AlanMath");

      // Generate unique code with retry
      let certCode = generateCertCode();
      for (let attempt = 0; attempt < 5; attempt++) {
        const collision = await db
          .select({ id: certificates.id })
          .from(certificates)
          .where(eq(certificates.code, certCode))
          .limit(1);
        if (collision.length === 0) break;
        certCode = generateCertCode();
      }

      const [created] = await db
        .insert(certificates)
        .values({
          code: certCode,
          userId,
          categoryId: parsedCatId,
          gradeLevel: normalizedGrade,
          title: finalTitle.slice(0, 160),
          averageScore: finalAvg,
          totalQuizzes: finalTotalQuizzes,
        })
        .returning();

      // Send certificate email on newly issued certificate (non-blocking)
      if (user.email) {
        const baseUrl = process.env.PUBLIC_APP_URL || process.env.FRONTEND_URL || "https://app.alanmath.com";
        const verifyUrl = `${baseUrl.replace(/\/$/, "")}/certificado/${created.code}`;
        sendCertificateEmail(user.email, {
          studentName: user.name || user.username,
          title: created.title,
          code: created.code,
          averageScore: created.averageScore,
          totalQuizzes: created.totalQuizzes,
          verifyUrl,
        }).catch((e) => console.error("Certificate email error on claim:", e));
      }

      res.status(201).json(created);
    } catch (error) {
      console.error("Error claiming certificate:", error);
      res.status(500).json({ message: "No se pudo emitir el certificado." });
    }
  });

  apiRouter.get("/user/certificates", requireAuth, async (req: Request, res: Response) => {
    const userId = req.session.userId!;
    try {
      const rows = await db
        .select({
          id: certificates.id,
          code: certificates.code,
          categoryId: certificates.categoryId,
          gradeLevel: certificates.gradeLevel,
          title: certificates.title,
          averageScore: certificates.averageScore,
          totalQuizzes: certificates.totalQuizzes,
          issuedAt: certificates.issuedAt,
          categoryName: categories.name,
        })
        .from(certificates)
        .innerJoin(categories, eq(certificates.categoryId, categories.id))
        .where(eq(certificates.userId, userId))
        .orderBy(desc(certificates.issuedAt));

      res.json(rows);
    } catch (error) {
      console.error("Error fetching user certificates:", error);
      res.status(500).json({ message: "Error al cargar certificados." });
    }
  });

  // --- Weekly Parent Report Preferences & Test Send (Phase 5) ---
  apiRouter.patch("/parent/weekly-report-preference", requireAuth, async (req: Request, res: Response) => {
    const userId = req.session.userId!;
    try {
      const { enabled } = req.body as { enabled?: boolean };
      if (typeof enabled !== "boolean") {
        return res.status(400).json({ message: "El valor 'enabled' debe ser booleano." });
      }
      const [updated] = await db
        .update(parents)
        .set({ weeklyReportEnabled: enabled })
        .where(eq(parents.userId, userId))
        .returning({ weeklyReportEnabled: parents.weeklyReportEnabled });

      if (!updated) {
        return res.status(404).json({ message: "No se encontró registro de padre para este usuario." });
      }

      res.json({ weeklyReportEnabled: updated.weeklyReportEnabled });
    } catch (error) {
      console.error("Error updating parent weekly report preference:", error);
      res.status(500).json({ message: "Error al actualizar la preferencia." });
    }
  });

  apiRouter.patch("/admin/users/:userId/weekly-report-permission", requireAdmin, async (req: Request, res: Response) => {
    try {
      const targetUserId = parseInt(req.params.userId, 10);
      const { weeklyReportEnabled } = req.body as { weeklyReportEnabled?: boolean };
      if (isNaN(targetUserId) || typeof weeklyReportEnabled !== "boolean") {
        return res.status(400).json({ message: "Parámetros inválidos." });
      }

      const [existingParent] = await db
        .select({ id: parents.id })
        .from(parents)
        .where(eq(parents.userId, targetUserId))
        .limit(1);

      if (!existingParent) {
        const targetUser = await storage.getUser(targetUserId);
        if (!targetUser || targetUser.role !== "parent") {
          return res.status(404).json({ message: "Este usuario no es una cuenta de padre vinculada." });
        }
        await db.insert(parents).values({
          name: targetUser.name || targetUser.username,
          userId: targetUserId,
          weeklyReportEnabled,
        });
      } else {
        await db
          .update(parents)
          .set({ weeklyReportEnabled })
          .where(eq(parents.userId, targetUserId));
      }

      res.json({ userId: targetUserId, weeklyReportEnabled });
    } catch (error) {
      console.error("Error updating admin weekly report toggle:", error);
      res.status(500).json({ message: "Error al actualizar el interruptor del resumen semanal." });
    }
  });

  apiRouter.get("/admin/weekly-reports/parents", requireAdmin, async (_req: Request, res: Response) => {
    try {
      const rows = await db
        .select({
          parentId: parents.id,
          parentUserId: parents.userId,
          parentName: parents.name,
          childId: parents.childId,
          weeklyReportEnabled: parents.weeklyReportEnabled,
          lastWeeklyReportAt: parents.lastWeeklyReportAt,
          parentEmail: users.email,
        })
        .from(parents)
        .innerJoin(users, eq(parents.userId, users.id));
      res.json(rows);
    } catch (error) {
      console.error("Error listing parent weekly report configs:", error);
      res.status(500).json({ message: "Error al cargar la lista de padres." });
    }
  });

  apiRouter.post("/admin/weekly-reports/test-send", requireAdmin, async (req: Request, res: Response) => {
    try {
      const { childId, toEmail, parentName } = req.body as {
        childId?: number;
        toEmail?: string;
        parentName?: string;
      };
      const parsedChildId = Number(childId);
      if (isNaN(parsedChildId) || parsedChildId <= 0) {
        return res.status(400).json({ message: "Selecciona un estudiante válido." });
      }

      const adminUser = req.session.userId ? await storage.getUser(req.session.userId) : null;
      const recipientEmail = (toEmail && String(toEmail).trim()) || adminUser?.email || "";
      if (!recipientEmail) {
        return res.status(400).json({ message: "Ingresa un correo destino válido." });
      }

      const report = await buildWeeklyStudentReport(
        parsedChildId,
        (parentName && String(parentName).trim()) || "Padre/Madre (Prueba)"
      );
      if (!report) {
        return res.status(404).json({ message: "No se encontró el estudiante." });
      }

      const sent = await sendWeeklyParentReportEmail(recipientEmail, report);
      if (!sent) {
        return res.status(500).json({ message: "No se pudo enviar el correo (revisa SMTP en .env)." });
      }

      res.json({ ok: true, to: recipientEmail, studentName: report.studentName });
    } catch (error) {
      console.error("Error sending test weekly report:", error);
      res.status(500).json({ message: "Error al enviar el correo de prueba." });
    }
  });

  apiRouter.get("/public/certificates/:code", async (req: Request, res: Response) => {
    try {
      const code = String(req.params.code || "").trim().toUpperCase();
      if (!code) return res.status(400).json({ message: "Código inválido." });

      const rows = await db
        .select({
          code: certificates.code,
          title: certificates.title,
          gradeLevel: certificates.gradeLevel,
          averageScore: certificates.averageScore,
          totalQuizzes: certificates.totalQuizzes,
          issuedAt: certificates.issuedAt,
          studentName: users.name,
          categoryName: categories.name,
        })
        .from(certificates)
        .innerJoin(users, eq(certificates.userId, users.id))
        .innerJoin(categories, eq(certificates.categoryId, categories.id))
        .where(eq(certificates.code, code))
        .limit(1);

      if (rows.length === 0) {
        return res.status(404).json({ message: "Certificado no encontrado." });
      }

      res.json(rows[0]);
    } catch (error) {
      console.error("Error verifying certificate:", error);
      res.status(500).json({ message: "Error al verificar el certificado." });
    }
  });

  // Create a private review quiz from active error notebook items
  apiRouter.post("/quizzes/create-error-review", requireAuth, async (req: Request, res: Response) => {
    const userId = req.session.userId!;
    try {
      const { categoryId, questionCount } = req.body as {
        categoryId?: number | null;
        questionCount?: number;
      };
      const parsedCatId =
        categoryId !== null && categoryId !== undefined && !isNaN(Number(categoryId)) && Number(categoryId) > 0
          ? Number(categoryId)
          : undefined;
      const targetCount = Math.min(12, Math.max(3, Number(questionCount) || 8));

      const notebook = await storage.getActiveErrorNotebook(userId, parsedCatId);
      if (notebook.items.length === 0) {
        return res.status(404).json({
          message: "¡Genial! No tienes errores activos pendientes por repasar.",
        });
      }

      const selectedItems = notebook.items.slice(0, targetCount);
      const selectedQIds = selectedItems.map((it) => it.questionId);

      const sourceQuestions = await db
        .select()
        .from(questionsTable)
        .where(inArray(questionsTable.id, selectedQIds));
      const questionById = new Map(sourceQuestions.map((q) => [q.id, q]));

      const sourceAnswers = await db
        .select()
        .from(answers)
        .where(inArray(answers.questionId, selectedQIds));
      const answersByQuestion = new Map<number, typeof sourceAnswers>();
      for (const a of sourceAnswers) {
        const list = answersByQuestion.get(a.questionId) || [];
        list.push(a);
        answersByQuestion.set(a.questionId, list);
      }

      const orderedToClone = selectedItems
        .map((it) => ({ item: it, orig: questionById.get(it.questionId) }))
        .filter((x): x is { item: typeof selectedItems[number]; orig: typeof sourceQuestions[number] } => Boolean(x.orig));

      if (orderedToClone.length === 0) {
        return res.status(404).json({ message: "No se encontraron preguntas válidas para clonar." });
      }

      await storage.synchronizeSequences();

      const finalCategoryId = parsedCatId || orderedToClone[0].item.categoryId;
      const catLabel = parsedCatId
        ? orderedToClone[0].item.categoryName
        : null;
      const title = catLabel
        ? `Revancha de Errores: ${catLabel}`
        : `Zona de Revancha: Mis Errores`;

      const newQuiz = await db.transaction(async (tx) => {
        const [createdQuiz] = await tx
          .insert(quizzes)
          .values({
            title: title.slice(0, 120),
            description: "Cuestionario de repaso espaciado armado automáticamente con tus preguntas falladas pendientes por dominar.",
            categoryId: finalCategoryId,
            subcategoryId: null, // Never pollutes maps
            totalQuestions: orderedToClone.length,
            timeLimit: Math.max(10, orderedToClone.length * 2) * 60,
            difficulty: "medium",
            isPublic: false,
            isAiGenerated: false,
            createdByUserId: userId,
            sortOrder: 999,
          })
          .returning();

        for (const { item, orig } of orderedToClone) {
          const origVars =
            orig.variables && typeof orig.variables === "object" && !Array.isArray(orig.variables)
              ? orig.variables
              : {};

          const [createdQuestion] = await tx
            .insert(questionsTable)
            .values({
              quizId: createdQuiz.id,
              content: orig.content,
              type: orig.type,
              difficulty: orig.difficulty,
              points: orig.points,
              imageUrl: orig.imageUrl,
              hint1: orig.hint1,
              hint2: orig.hint2,
              hint3: orig.hint3,
              explanation: orig.explanation,
              variables: {
                ...origVars,
                sourceQuestionId: orig.id,
                sourceTopic: item.categoryName,
              },
            })
            .returning();

          const origAnswers = answersByQuestion.get(orig.id) || [];
          if (origAnswers.length > 0) {
            await tx.insert(answers).values(
              origAnswers.map((a) => ({
                questionId: createdQuestion.id,
                content: a.content,
                isCorrect: a.isCorrect,
                explanation: a.explanation,
              }))
            );
          }
        }

        return createdQuiz;
      });

      res.status(201).json({
        quizId: newQuiz.id,
        totalQuestions: orderedToClone.length,
        message: "¡Cuestionario de revancha listo!",
      });
    } catch (error) {
      console.error("Create error review quiz error:", error);
      res.status(500).json({ message: "Error al crear el cuestionario de revancha." });
    }
  });

  // Encuesta Feedback Endpoint
  apiRouter.post("/encuesta-feedback", async (req: Request, res: Response) => {
    try {
      const { formData, prediction } = req.body;

      if (!formData || typeof prediction !== 'number') {
        return res.status(400).json({ message: "Invalid data format" });
      }

      const apiKey = process.env.DEEPSEEK_API_KEY;
      if (!apiKey) {
        return res.json({
          feedback: "Para mejorar en matemáticas, te recomendamos establecer un horario de estudio fijo, practicar ejercicios diariamente y no dudar en pedir ayuda a tus profesores cuando no entiendas un tema."
        });
      }

      const prompt = `
        Actúa como un orientador académico experto en matemáticas.
        Analiza el siguiente perfil de estudiante y su predicción de rendimiento:
        
        Datos del estudiante:
        ${Object.entries(formData).map(([k, v]) => `- ${k}: ${v}`).join('\n')}
        
        Predicción de nota (0-20): ${prediction.toFixed(1)}
        
        Tu tarea:
        1. Genera 3 consejos personalizados, prácticos y motivadores para que este estudiante mejore su rendimiento.
        3. IMPORTANTE: No uses los signos de exclamación '¡' ni '!' para puntuación de texto. Úsalos ÚNICAMENTE para delimitar fórmulas matemáticas en LaTeX (ejemplo: ¡ x^2 ¡).
        2. Ten en cuenta sus hábitos (estudio, sueño, salidas), contexto familiar y dificultades previas.
        3. IMPORTANTE: No uses los signos de exclamación '¡' ni '!' para puntuación de texto. Úsalos ÚNICAMENTE para delimitar fórmulas matemáticas en LaTeX (ejemplo: ¡ x^2 ¡).
        4. El tono debe ser empático pero directo.
        5. Devuelve el texto en formato markdown (puedes usar negritas y listas).
        6. Máximo 150 palabras en total.
      `;

      const response = await fetch('https://api.deepseek.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'deepseek-chat',
          messages: [{ role: 'user', content: prompt }],
          temperature: 0.7,
          max_tokens: 400,
        }),
      });

      if (!response.ok) {
        throw new Error("DeepSeek API error");
      }

      const data = await response.json();
      const feedback = data.choices?.[0]?.message?.content?.trim();

      res.json({ feedback });

    } catch (error) {
      console.error("[Encuesta Feedback] Error:", error);
      res.json({
        feedback: "Estamos teniendo problemas para generar tus consejos personalizados en este momento. Sin embargo, recuerda que la constancia es clave para el éxito en matemáticas."
      });
    }
  });

  // Get all users (Admin only) - Legacy and New Aliases
  const getAllUsersHandler = async (req: Request, res: Response) => {
    try {
      const usersList = await storage.getUsers();
      const parentRows = await db
        .select({
          userId: parents.userId,
          childId: parents.childId,
          weeklyReportEnabled: parents.weeklyReportEnabled,
          lastWeeklyReportAt: parents.lastWeeklyReportAt,
        })
        .from(parents);
      const parentByUserId = new Map(parentRows.map((p) => [p.userId, p]));
      const { studentOrigins, teacherOrigins } = await getUserOriginMap();

      const now = new Date();
      const safeUsers = usersList.map((user) => {
        const { password: _, ...userWithoutPassword } = user;
        const pRow = parentByUserId.get(user.id);
        const sOrig = studentOrigins.get(user.id);
        const tOrig = teacherOrigins.get(user.id);

        let originType: "admin" | "school_teacher" | "independent_teacher" | "school_student" | "teacher_student" | "direct_parent" | "direct_student" = "direct_student";
        let originLabel = "Estudiante particular";
        let schoolId: number | null = null;
        let schoolName: string | null = null;
        let teacherId: number | null = null;
        let teacherName: string | null = null;
        let classroomNames: string[] = [];

        if (user.role === "admin") {
          originType = "admin";
          originLabel = "Administrador";
        } else if (user.role === "teacher") {
          if (tOrig?.school_id) {
            originType = "school_teacher";
            schoolId = Number(tOrig.school_id);
            schoolName = tOrig.school_name || null;
            originLabel = schoolName ? `Profesor (${schoolName})` : "Profesor de colegio";
          } else {
            originType = "independent_teacher";
            originLabel = "Profesor independiente";
          }
        } else if (user.role === "parent") {
          originType = "direct_parent";
          originLabel = "Padre de familia";
        } else if (sOrig) {
          classroomNames = sOrig.classroomNames || [];
          schoolId = sOrig.schoolId;
          schoolName = sOrig.schoolName;
          teacherId = sOrig.teacherId;
          teacherName = sOrig.teacherName;
          if (sOrig.schoolId) {
            originType = "school_student";
            originLabel = sOrig.schoolName ? `Colegio: ${sOrig.schoolName}` : "Alumno de colegio";
          } else if (sOrig.teacherId) {
            originType = "teacher_student";
            originLabel = sOrig.teacherName ? `Profe: ${sOrig.teacherName}` : "Alumno de profesor";
          }
        }

        // Compute effectivePremium synchronously in memory (avoids N+1 DB queries)
        let effectivePremium = false;
        let premiumSource: "admin" | "personal" | "school" | "teacher" | null = null;
        let premiumSponsorName: string | null = null;

        if (user.role === "admin") {
          effectivePremium = true;
          premiumSource = "admin";
          premiumSponsorName = "AlanMath Admin";
        } else if (hasPersonalActiveSubscription(user, now)) {
          effectivePremium = true;
          premiumSource = "personal";
        } else if (user.role === "teacher" && tOrig && tOrig.is_active !== false) {
          if (tOrig.school_id) {
            if (tOrig.school_status === "active" && isDateNotExpired(tOrig.school_end_date, now)) {
              effectivePremium = true;
              premiumSource = "school";
              premiumSponsorName = tOrig.school_name || "Colegio";
            }
          } else if (
            (tOrig.subscription_status === "active" || tOrig.subscription_status === "trial") &&
            isDateNotExpired(tOrig.subscription_end_date, now)
          ) {
            effectivePremium = true;
            premiumSource = "teacher";
            premiumSponsorName =
              tOrig.subscription_status === "trial" ? "Prueba Docente (14 días)" : "Licencia Docente";
          }
        } else if (sOrig?.sponsoredBySchool) {
          effectivePremium = true;
          premiumSource = "school";
          premiumSponsorName = sOrig.sponsoredBySchool;
        } else if (sOrig?.sponsoredByTeacher) {
          effectivePremium = true;
          premiumSource = "teacher";
          premiumSponsorName = sOrig.sponsoredByTeacher;
        }

        return {
          ...userWithoutPassword,
          weeklyReportEnabled: pRow ? Boolean(pRow.weeklyReportEnabled) : false,
          parentChildId: pRow?.childId ?? null,
          lastWeeklyReportAt: pRow?.lastWeeklyReportAt ?? null,
          hasParentRecord: Boolean(pRow),
          originType,
          originLabel,
          schoolId,
          schoolName,
          teacherId,
          teacherName,
          classroomNames,
          isSchoolCoordinator: Boolean(tOrig?.is_school_coordinator),
          effectivePremium,
          premiumSource,
          premiumSponsorName,
          isOnline: DuelServer.instance?.isUserOnline(user.id) || false,
        };
      });
      res.json(safeUsers);
    } catch (error) {
      console.error("Error fetching users:", error);
      res.status(500).json({ message: "Error fetching users" });
    }
  };

  apiRouter.get("/users", requireAdmin, getAllUsersHandler);
  apiRouter.get("/admin/users", requireAdmin, getAllUsersHandler);

  // Promote AI Quiz to official roadmap (Admin only)
  apiRouter.patch("/admin/quizzes/:id/promote", requireAdmin, async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { categoryId, subcategoryId } = req.body;

      if (!categoryId || !subcategoryId) {
        return res.status(400).json({ message: "Materia y Tema destino son requeridos." });
      }

      const updatedQuiz = await storage.updateQuiz(parseInt(id), {
        categoryId: parseInt(categoryId),
        subcategoryId: parseInt(subcategoryId),
        isPublic: true,
        // Optional: you might want to reset the sortOrder to something logical
      });

      res.json({ message: "Cuestionario promovido con éxito", quiz: updatedQuiz });
    } catch (error) {
      console.error("Error promoting quiz:", error);
      res.status(500).json({ message: "Error al promover el cuestionario." });
    }
  });

  // Bulk Delete Quizzes (Admin only)
  apiRouter.delete("/admin/quizzes/bulk", requireAdmin, async (req: Request, res: Response) => {
    try {
      const { ids } = req.body;
      if (!Array.isArray(ids) || ids.length === 0) {
        return res.status(400).json({ message: "No se proporcionaron IDs válidos para eliminar." });
      }
      for (const id of ids) {
        await storage.deleteQuiz(Number(id));
      }
      res.json({ message: `${ids.length} cuestionarios eliminados con éxito` });
    } catch (error) {
      console.error("Error bulk deleting quizzes:", error);
      res.status(500).json({ message: "Error al eliminar los cuestionarios." });
    }
  });

  // Delete Quiz (Admin only)
  apiRouter.delete("/admin/quizzes/:id", requireAdmin, async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      await storage.deleteQuiz(parseInt(id));
      res.json({ message: "Cuestionario eliminado con éxito" });
    } catch (error) {
      console.error("Error deleting quiz:", error);
      res.status(500).json({ message: "Error al eliminar el cuestionario." });
    }
  });

  // Get specific user progress (Admin only)
  apiRouter.get("/users/:userId/progress", requireAdmin, async (req: Request, res: Response) => {
    const userId = parseInt(req.params.userId);
    if (isNaN(userId)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }

    try {
      const progress = await storage.getStudentProgress(userId);
      res.json(progress);
    } catch (error) {
      console.error("Error fetching user progress:", error);
      res.status(500).json({ message: "Error fetching user progress" });
    }
  });

  apiRouter.get("/admin/managed-challenges", requireAdmin, async (req: Request, res: Response) => {
    try {
      const adminId = req.session.userId!;
      const list = await storage.getManagedChallengesByAdmin(adminId);
      res.json(list.sort((a, b) => b.id - a.id));
    } catch (error) {
      res.status(500).json({ message: "Error al obtener historial de retos" });
    }
  });

  apiRouter.delete("/admin/managed-challenges", requireAdmin, async (req: Request, res: Response) => {
    try {
      const adminId = req.session.userId!;
      await storage.deleteAllManagedChallenges(adminId);
      res.json({ message: "Historial borrado completamente" });
    } catch (error) {
      console.error("Error deleting all managed challenges:", error);
      res.status(500).json({ message: "Error al borrar el historial" });
    }
  });

  // Update quiz response mode (Admin only)
  apiRouter.patch("/users/:userId/quizzes/:quizId/mode", requireAdmin, async (req: Request, res: Response) => {
    const userId = parseInt(req.params.userId);
    const quizId = parseInt(req.params.quizId);
    const { mode } = req.body;

    if (isNaN(userId) || isNaN(quizId) || !mode) {
      return res.status(400).json({ message: "Invalid data provided" });
    }

    try {
      await storage.updateUserQuizMode(userId, quizId, mode);
      res.json({ message: "Modo de cuestionario actualizado con éxito" });
    } catch (error) {
      console.error("Error updating quiz mode:", error);
      res.status(500).json({ message: "Error actualizando el modo del cuestionario" });
    }
  });

  // Delete user (Admin only)
  apiRouter.delete("/users/:userId", requireAdmin, async (req: Request, res: Response) => {
    const userId = parseInt(req.params.userId);
    if (isNaN(userId)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }

    // PROTECTED ACCOUNTS: Prevent deletion of Admin (1) and Alan (2)
    if (userId === 1 || userId === 2) {
      console.warn(`⛔ Attempted to delete protected user ${userId}`);
      return res.status(403).json({ message: "This user account is protected and cannot be deleted." });
    }

    try {
      await storage.deleteUser(userId);
      res.json({ message: "User deleted successfully" });
    } catch (error) {
      console.error("Error deleting user:", error);
      res.status(500).json({ message: "Error deleting user" });
    }
  });

  apiRouter.post("/auth/logout", (req: Request, res: Response) => {
    req.session.destroy((err: Error | null) => {
      if (err) {
        return res.status(500).json({ message: "Error during logout" });
      }

      // Elimina la cookie de sesión en el navegador
      res.clearCookie("connect.sid", {
        path: "/",
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
      });

      res.status(200).json({ message: "Logged out successfully" });
    });
  });

  // Admin Send Email Endpoint
  apiRouter.post("/admin/send-email", requireAdmin, async (req: Request, res: Response) => {
    const { to, subject, message } = req.body;

    if (!to || !subject || !message) {
      return res.status(400).json({ message: "To, Subject, and Message are required" });
    }

    try {
      if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
        throw new Error("SMTP credentials not configured");
      }

      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: parseInt(process.env.SMTP_PORT || "587"),
        secure: parseInt(process.env.SMTP_PORT || "587") === 465,
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        },
      });

      await transporter.sendMail({
        from: `"AlanMath" <${process.env.SMTP_USER}>`,
        to: to,
        subject: subject,
        html: `<p>${message.replace(/\n/g, "<br>")}</p>`, // Simple text to HTML conversion
      });

      console.log(`📧 Admin sent email to ${to}`);
      res.json({ message: "Email sent successfully" });
    } catch (error) {
      console.error("Error sending email:", error);
      res.status(500).json({ message: "Error sending email" });
    }
  });

  // Mercado Pago Routes
  const SUBSCRIPTION_PLANS: Record<string, { price: number; months: number; bonusCredits: number }> = {
    "Premium Mensual": { price: 16500, months: 1, bonusCredits: 120 },
    "Premium Anual": { price: 165000, months: 12, bonusCredits: 120 },
  };

  async function activateApprovedPayment(payment: any, paymentId: string): Promise<{ alreadyProcessed: boolean; userId: number; plan: string; endDate: string }> {
    const userId = Number(payment.external_reference);
    if (!Number.isFinite(userId) || userId <= 0) {
      throw new Error("Invalid external_reference on payment");
    }

    const rawPlan = String(payment.metadata?.plan || "Premium Mensual");
    const isAnnual = rawPlan.toLowerCase().includes("anual") || Number(payment.transaction_amount) >= 100000;
    const plan = isAnnual ? "Premium Anual" : rawPlan;
    const monthsToAdd = isAnnual ? 12 : 1;
    const bonusCredits = SUBSCRIPTION_PLANS[plan]?.bonusCredits ?? 120;

    return await db.transaction(async (tx) => {
      const [currentUser] = await tx
        .select({
          id: users.id,
          subscriptionEndDate: users.subscriptionEndDate,
          hintCredits: users.hintCredits,
          tourStatus: users.tourStatus,
        })
        .from(users)
        .where(eq(users.id, userId))
        .limit(1);

      if (!currentUser) {
        throw new Error(`User ${userId} not found for payment activation`);
      }

      const tourStatusObj = (currentUser.tourStatus && typeof currentUser.tourStatus === "object")
        ? { ...(currentUser.tourStatus as Record<string, any>) }
        : {};
      const processedIds: string[] = Array.isArray(tourStatusObj.processedPaymentIds)
        ? tourStatusObj.processedPaymentIds.map(String)
        : [];

      const normalizedPaymentId = String(paymentId);
      if (processedIds.includes(normalizedPaymentId)) {
        return {
          alreadyProcessed: true,
          userId,
          plan,
          endDate: currentUser.subscriptionEndDate || new Date().toISOString(),
        };
      }

      // Extender desde la fecha actual o desde el vencimiento previo si aún sigue vigente
      const now = new Date();
      const existingEnd = currentUser.subscriptionEndDate ? new Date(currentUser.subscriptionEndDate) : null;
      const baseDate = existingEnd && !isNaN(existingEnd.getTime()) && existingEnd > now ? existingEnd : now;
      const endDate = new Date(baseDate.getTime());
      endDate.setMonth(endDate.getMonth() + monthsToAdd);

      const updatedProcessedIds = [...processedIds, normalizedPaymentId].slice(-50);
      tourStatusObj.processedPaymentIds = updatedProcessedIds;

      await tx
        .update(users)
        .set({
          subscriptionStatus: "active",
          subscriptionPlan: plan,
          subscriptionEndDate: endDate.toISOString(),
          hintCredits: (currentUser.hintCredits ?? 0) + bonusCredits,
          tourStatus: tourStatusObj,
        })
        .where(eq(users.id, userId));

      return {
        alreadyProcessed: false,
        userId,
        plan,
        endDate: endDate.toISOString(),
      };
    });
  }

  apiRouter.post("/create-preference", requireAuth, async (req: Request, res: Response) => {
    try {
      const user = req.user!;
      const { planName } = req.body;
      const planConfig = typeof planName === "string" ? SUBSCRIPTION_PLANS[planName] : undefined;

      if (!planConfig) {
        return res.status(400).json({ message: "Plan inválido" });
      }

      const preference = await createSubscriptionPreference(user, planName, planConfig.price);
      const isSandbox =
        process.env.MP_SANDBOX === "true" ||
        (process.env.MP_ACCESS_TOKEN || "").startsWith("TEST-");
      const checkoutUrl =
        (isSandbox ? preference.sandbox_init_point : preference.init_point) ||
        preference.init_point ||
        preference.sandbox_init_point ||
        `https://www.mercadopago.com.co/checkout/v1/redirect?pref_id=${preference.id}`;

      res.json({
        id: preference.id,
        init_point: preference.init_point || null,
        sandbox_init_point: preference.sandbox_init_point || null,
        checkoutUrl,
        isSandbox,
      });
    } catch (error) {
      console.error("Error creating preference:", error);
      res.status(500).json({ message: "Error creating preference" });
    }
  });

  let loggedMissingMpWebhookSecret = false;

  apiRouter.post("/webhook/mercadopago", async (req: Request, res: Response) => {
    const { type, data } = req.body || {};
    const topic = req.query.topic || type;
    const id = req.query["data.id"] || req.query.id || data?.id;

    const sigCheck = verifyMercadoPagoWebhookSignature({
      xSignature: req.headers["x-signature"] as string | undefined,
      xRequestId: req.headers["x-request-id"] as string | undefined,
      dataId: id ? String(id) : undefined,
    });

    if (!sigCheck.ok) {
      console.warn(`[Webhook] Rejected Mercado Pago webhook (${sigCheck.reason}) for id=${id || "unknown"}.`);
      return res.status(401).json({ message: "Invalid webhook signature" });
    }
    if (sigCheck.reason === "missing_secret" && !loggedMissingMpWebhookSecret) {
      loggedMissingMpWebhookSecret = true;
      console.warn("[Webhook] MP_WEBHOOK_SECRET no está definido; validando pagos únicamente vía API getPayment().");
    }

    try {
      if (topic === 'payment' && id) {
        const payment = await getPayment(id as string);

        if (payment.status === 'approved') {
          const result = await activateApprovedPayment(payment, String(id));
          if (result.alreadyProcessed) {
            console.log(`[Webhook] Payment ${id} already processed for user ${result.userId}.`);
          } else {
            console.log(`[Webhook] User ${result.userId} activated (${result.plan}) until ${result.endDate} (+120 credits).`);
          }
        }
      }
      res.sendStatus(200);
    } catch (error) {
      console.error("Webhook error:", error);
      res.sendStatus(500);
    }
  });

  // Manual verification endpoint (called on /payment-success redirect)
  apiRouter.post("/verify-payment", requireAuth, async (req: Request, res: Response) => {
    const { paymentId } = req.body;

    if (!paymentId) {
      return res.status(400).json({ message: "Payment ID is required" });
    }

    try {
      const payment = await getPayment(paymentId);

      if (payment.status === 'approved') {
        const userId = Number(payment.external_reference);

        // Verify the user is verifying their own payment
        if (userId !== req.user!.id) {
          return res.status(403).json({ message: "Unauthorized verification" });
        }

        const result = await activateApprovedPayment(payment, String(paymentId));
        if (result.alreadyProcessed) {
          console.log(`[Verify] Payment ${paymentId} already processed for user ${userId}.`);
        } else {
          console.log(`[Verify] User ${userId} activated (${result.plan}) until ${result.endDate} (+120 credits).`);
        }

        res.json({ success: true, status: 'approved', plan: result.plan, endDate: result.endDate });
      } else {
        res.json({ success: false, status: payment.status });
      }
    } catch (error) {
      console.error("Manual verification error:", error);
      res.status(500).json({ message: "Error verifying payment" });
    }
  });

  // --- SOCIAL & NOTIFICATIONS ---

  apiRouter.get("/social/search", requireAuth, async (req: Request, res: Response) => {
    const { q } = req.query;
    if (!q || typeof q !== 'string') return res.json([]);
    try {
      const userId = req.session.userId!;
      const currentUser = await storage.getUser(userId);
      let usersFound: any[] = [];

      if (currentUser?.role === 'student') {
        const reqPolicy = await getStudentChatPolicy(userId);
        const peerIds = await getPeerStudentIds(userId);

        if (!reqPolicy.allowExternalSearch) {
          // Filter in SQL BEFORE LIMIT 20 so peers are never crowded out
          usersFound = await storage.searchUsers(q, userId, Array.from(peerIds));
        } else {
          usersFound = await storage.searchUsers(q, userId);
          // Symmetrically hide students who belong to a closed classroom unless they are peers
          const candidateIds = usersFound.map((u: any) => Number(u.id)).filter((id: number) => Number.isFinite(id) && id > 0);
          if (candidateIds.length > 0) {
            const restrictedRows = Array.from(
              await db.execute(sql`
                SELECT DISTINCT cm.student_id
                FROM classroom_members cm
                JOIN classrooms c ON c.id = cm.classroom_id AND c.is_archived = false
                WHERE cm.status = 'active'
                  AND c.allow_external_search = false
                  AND cm.student_id IN (${sql.join(candidateIds.map((id) => sql`${id}`), sql`, `)})
              `)
            ) as any[];
            const restrictedIds = new Set<number>(restrictedRows.map((r) => Number(r.student_id)));
            usersFound = usersFound.filter((u: any) => !restrictedIds.has(Number(u.id)) || peerIds.has(Number(u.id)));
          }
        }
      } else {
        usersFound = await storage.searchUsers(q, userId);
      }

      res.json(usersFound);
    } catch (error) {
      console.error("Error in /social/search:", error);
      res.status(500).json({ message: "Error al buscar usuarios" });
    }
  });

  apiRouter.get("/social/chat-policy", requireAuth, async (req: Request, res: Response) => {
    try {
      const userId = req.session.userId!;
      const currentUser = await storage.getUser(userId);
      if (currentUser?.role === 'student') {
        const policy = await getStudentChatPolicy(userId);
        return res.json(policy);
      }
      return res.json({
        canChatWithStudents: true,
        allowExternalSearch: true,
        pausedByClassroomName: null,
        restrictedClassroomName: null,
        activeClassroomIds: [],
        activeSchoolIds: [],
      });
    } catch (error) {
      console.error("Error fetching chat policy:", error);
      res.status(500).json({ message: "Error al obtener política de chat" });
    }
  });

  apiRouter.get("/social/friends", requireAuth, async (req: Request, res: Response) => {
    try {
      const userId = req.session.userId!;
      const friends = await storage.getFriends(userId);
      
      const friendsWithStatus = friends.map(f => ({
        ...f,
        isOnline: DuelServer.instance?.isUserOnline(f.id) || false
      }));

      console.log(`🔍 [API] Friends list for user ${userId}:`, friendsWithStatus.map(f => `${f.name}(${f.id}): ${f.isOnline ? 'ON' : 'OFF'}`).join(', '));
      res.json(friendsWithStatus);
    } catch (error) {
      console.error("Error fetching friends:", error);
      res.status(500).json({ message: "Error al obtener amigos" });
    }
  });

  apiRouter.get("/social/pending-requests", requireAuth, async (req: Request, res: Response) => {
    try {
      const requests = await storage.getPendingFriendRequests(req.session.userId!);
      res.json(requests);
    } catch (error) {
      res.status(500).json({ message: "Error al obtener solicitudes" });
    }
  });

  apiRouter.get("/social/friendships", requireAuth, async (req: Request, res: Response) => {
    try {
      const allFriendships = await storage.getFriendships(req.session.userId!);
      res.json(allFriendships);
    } catch (error) {
      res.status(500).json({ message: "Error al obtener amistades" });
    }
  });

  apiRouter.post("/social/request", requireAuth, async (req: Request, res: Response) => {
    const { friendId } = req.body;
    if (!friendId) return res.status(400).json({ message: "ID del amigo requerido" });
    
    const targetId = parseInt(friendId);
    const userId = req.session.userId!;

    try {
      const currentUser = await storage.getUser(userId);
      if (currentUser?.role === 'student') {
        const targetUser = await storage.getUser(targetId);
        if (targetUser?.role === 'student') {
          const check = await canUserSearchOrRequestStudent(userId, targetId);
          if (!check.allowed) {
            return res.status(403).json({ message: check.reason || "No puedes enviar solicitud a este usuario." });
          }
        }
      }

      // 1. Verificar si ya existe una solicitud inversa (de friendId hacia userId)
      //    Si existe, la aceptamos automáticamente en lugar de crear una nueva.
      const friendshipsList = await storage.getFriendships(userId);
      const reverseRequest = friendshipsList.find(f => 
        f.userId === targetId && f.friendId === userId && f.status === 'pending'
      );

      if (reverseRequest) {
        console.log(`[SOCIAL] Auto-accepting request from ${targetId} to ${userId}`);
        await storage.acceptFriendRequest(reverseRequest.id);
        
        if (DuelServer.instance) {
          DuelServer.instance.broadcastToUser(userId, { type: 'social:refresh' });
          DuelServer.instance.broadcastToUser(targetId, { type: 'social:refresh' });
        }
        return res.json({ message: "¡Ahora son amigos!", accepted: true });
      }

      // 2. Si no hay solicitud inversa, enviamos una normal
      await storage.sendFriendRequest(userId, targetId);
      
      // Notificar al destinatario mediante WebSocket si está online
      if (DuelServer.instance) {
        DuelServer.instance.broadcastToUser(targetId, { type: 'social:refresh' });
      }

      res.json({ message: "Solicitud de amistad enviada" });
    } catch (error: any) {
      console.error("Error in social/request:", error);
      res.status(500).json({ message: error.message || "Error al enviar solicitud" });
    }
  });

  apiRouter.patch("/social/request/:id/accept", requireAuth, async (req: Request, res: Response) => {
    try {
      const requestId = parseInt(req.params.id);
      const userId = req.session.userId!;
      if (!Number.isFinite(requestId)) return res.status(400).json({ message: "ID inválido" });

      const friendshipsList = await storage.getFriendships(userId);
      const rel = friendshipsList.find(f => f.id === requestId);
      if (!rel) return res.status(404).json({ message: "Solicitud no encontrada" });
      if (rel.friendId !== userId || rel.status !== 'pending') {
        return res.status(403).json({ message: "Solo el destinatario puede aceptar esta solicitud." });
      }

      await storage.acceptFriendRequest(requestId);
      
      if (DuelServer.instance) {
        DuelServer.instance.broadcastToUser(userId, { type: 'social:refresh' });
        const senderId = rel.userId === userId ? rel.friendId : rel.userId;
        DuelServer.instance.broadcastToUser(senderId, { type: 'social:refresh' });
      }
      res.json({ success: true, message: "Solicitud aceptada" });
    } catch (error) {
      res.status(500).json({ message: "Error al aceptar solicitud" });
    }
  });

  apiRouter.delete("/social/request/:id/reject", requireAuth, async (req: Request, res: Response) => {
    try {
      const requestId = parseInt(req.params.id);
      const userId = req.session.userId!;
      if (!Number.isFinite(requestId)) return res.status(400).json({ message: "ID inválido" });

      const friendshipsList = await storage.getFriendships(userId);
      const rel = friendshipsList.find(f => f.id === requestId);
      if (!rel) return res.status(404).json({ message: "Solicitud no encontrada" });
      if (rel.userId !== userId && rel.friendId !== userId) {
        return res.status(403).json({ message: "No tienes permiso sobre esta solicitud." });
      }

      await storage.rejectFriendRequest(requestId);

      if (DuelServer.instance) {
        DuelServer.instance.broadcastToUser(userId, { type: 'social:refresh' });
        const senderId = rel.userId === userId ? rel.friendId : rel.userId;
        DuelServer.instance.broadcastToUser(senderId, { type: 'social:refresh' });
      }
      res.json({ success: true, message: "Solicitud rechazada/cancelada" });
    } catch (error) {
      res.status(500).json({ message: "Error al rechazar solicitud" });
    }
  });

  apiRouter.post("/social/block/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const targetId = parseInt(req.params.id);
      const userId = req.session.userId!;
      await storage.blockUser(userId, targetId);
      
      if (DuelServer.instance) {
        DuelServer.instance.broadcastToUser(userId, { type: 'social:refresh' });
        DuelServer.instance.broadcastToUser(targetId, { type: 'social:refresh' });
      }
      res.json({ success: true, message: "Usuario bloqueado" });
    } catch (error) {
      res.status(500).json({ message: "Error al bloquear usuario" });
    }
  });

  apiRouter.delete("/social/unblock/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const targetId = parseInt(req.params.id);
      const userId = req.session.userId!;
      await storage.unblockUser(userId, targetId);
      
      if (DuelServer.instance) {
        DuelServer.instance.broadcastToUser(userId, { type: 'social:refresh' });
        DuelServer.instance.broadcastToUser(targetId, { type: 'social:refresh' });
      }
      res.json({ success: true, message: "Usuario desbloqueado" });
    } catch (error) {
      res.status(500).json({ message: "Error al desbloquear usuario" });
    }
  });

  apiRouter.get("/notifications", requireAuth, async (req: Request, res: Response) => {
    try {
      const list = await storage.getNotifications(req.session.userId!);
      res.json(list);
    } catch (error) {
      res.status(500).json({ message: "Error al obtener notificaciones" });
    }
  });

  apiRouter.get("/social/profile/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const targetId = parseInt(req.params.id);
      
      const user = await storage.getUser(targetId);
      if (!user) return res.status(404).json({ message: "Usuario no encontrado" });

      const userId = req.session.userId!;
      const requester = await storage.getUser(userId);
      if (requester?.role === 'student') {
        if (user.role !== 'student') {
          return res.status(403).json({ message: "No puedes ver el perfil de progreso de este usuario." });
        }
        const check = await canUserSearchOrRequestStudent(userId, targetId);
        if (!check.allowed) {
          return res.status(403).json({ message: check.reason || "No tienes permiso para ver este perfil." });
        }
      }

      const wonDuels = await storage.getWonDuelsCount(targetId);
      const assignedCategories = await storage.getUserAssignedCategories(targetId);
      const allProgress = await storage.getQuizzesByUserId(targetId);

      // Check friendship status
      const friendshipsList = await storage.getFriendships(userId);
      const friendship = friendshipsList.find(f => (f.userId === targetId || f.friendId === targetId) && f.status === 'accepted');

      const wins = friendship ? (friendship.userId === userId ? friendship.userWins : friendship.friendWins) : 0;
      const losses = friendship ? (friendship.userId === userId ? friendship.friendWins : friendship.userWins) : 0;

      // Sanitizar progreso del amigo para proteger privacidad (sin notas numéricas)
      const sanitizedProgress = allProgress.map(p => ({
        id: p.id,
        title: p.title,
        categoryId: p.categoryId,
        subcategoryId: p.subcategoryId,
        status: p.status,
        completedAt: p.completedAt,
        totalQuestions: p.totalQuestions,
        score: p.status === 'completed' ? 10 : 0
      }));

      res.json({
        user: {
          id: user.id,
          name: user.name,
          username: user.username,
          hintCredits: user.hintCredits,
          avatar: user.avatar,
          tourStatus: user.tourStatus || {},
          role: user.role
        },
        wonDuels,
        assignedCategories,
        allProgress: sanitizedProgress,
        isFriend: !!friendship,
        personalRecord: { wins, losses }
      });
    } catch (error) {
      console.error("Error fetching friend profile:", error);
      res.status(500).json({ message: "Error al obtener perfil del amigo" });
    }
  });

  apiRouter.delete("/social/friends/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const friendId = parseInt(req.params.id);
      const userId = req.session.userId!;

      await storage.removeFriend(userId, friendId);

      if (DuelServer.instance) {
        DuelServer.instance.broadcastToUser(userId, { type: 'social:refresh' });
        DuelServer.instance.broadcastToUser(friendId, { type: 'social:refresh' });
      }

      res.json({ success: true, message: "Amistad eliminada correctamente" });
    } catch (error) {
      console.error("Error removing friend:", error);
      res.status(500).json({ message: "Error al eliminar amigo" });
    }
  });

  apiRouter.get("/social/chat/:friendId", requireAuth, async (req: Request, res: Response) => {
    try {
      const userId = req.session.userId!;
      const friendId = parseInt(req.params.friendId);

      const history = await storage.getChatHistory(userId, friendId);
      if (history.length === 0) {
        const check = await canUsersChat(userId, friendId);
        if (!check.allowed) {
          // Still allow accepted friends to view an empty chat while paused
          const friendshipsList = await storage.getFriendships(userId);
          const isAcceptedFriend = friendshipsList.some(
            (f) => (f.userId === friendId || f.friendId === friendId) && f.status === 'accepted'
          );
          if (!isAcceptedFriend) {
            return res.status(403).json({ message: check.reason || "No tienes permiso para ver este chat." });
          }
        }
      }
      await storage.markMessagesAsRead(userId, friendId);
      res.json(history);
    } catch (error) {
      console.error("Error fetching chat history:", error);
      res.status(500).json({ message: "Error al obtener historial de chat" });
    }
  });

  apiRouter.get("/user/unread-messages", requireAuth, async (req: Request, res: Response) => {
    try {
      const count = await storage.getUnreadMessageCount(req.session.userId!);
      res.json({ count });
    } catch (error) {
      res.status(500).json({ message: "Error al obtener mensajes no leídos" });
    }
  });

  apiRouter.get("/user/unread-messages/details", requireAuth, async (req: Request, res: Response) => {
    try {
      const counts = await storage.getUnreadMessageCountsBySender(req.session.userId!);
      res.json(counts);
    } catch (error) {
      res.status(500).json({ message: "Error al obtener detalles de mensajes no leídos" });
    }
  });

  apiRouter.patch("/notifications/:id/read", requireAuth, async (req: Request, res: Response) => {
    try {
      const notifId = parseInt(req.params.id);
      const userId = req.session.userId!;
      if (!Number.isFinite(notifId)) return res.status(400).json({ message: "ID inválido" });
      const [notif] = await db.select({ id: notifications.id, userId: notifications.userId }).from(notifications).where(eq(notifications.id, notifId));
      if (!notif) return res.status(404).json({ message: "Notificación no encontrada" });
      if (notif.userId !== userId) return res.status(403).json({ message: "No tienes permiso sobre esta notificación." });
      await storage.markNotificationRead(notifId);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ message: "Error al marcar como leída" });
    }
  });

  apiRouter.delete("/notifications/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const notifId = parseInt(req.params.id);
      const userId = req.session.userId!;
      if (!Number.isFinite(notifId)) return res.status(400).json({ message: "ID inválido" });
      const [notif] = await db.select({ id: notifications.id, userId: notifications.userId }).from(notifications).where(eq(notifications.id, notifId));
      if (!notif) return res.status(404).json({ message: "Notificación no encontrada" });
      if (notif.userId !== userId) return res.status(403).json({ message: "No tienes permiso sobre esta notificación." });
      await storage.deleteNotification(notifId);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ message: "Error al eliminar notificación" });
    }
  });

  apiRouter.post("/social/challenge/offline", requireAuth, async (req: Request, res: Response) => {
    try {
      const { friendId } = req.body;
      const userId = req.session.userId!;
      const targetId = parseInt(friendId);

      if (!friendId || !Number.isFinite(targetId)) {
        return res.status(400).json({ message: "ID de amigo requerido" });
      }
      if (targetId === userId) {
        return res.status(400).json({ message: "No puedes retarte a ti mismo." });
      }

      const [challenger, receiver] = await Promise.all([
        storage.getUser(userId),
        storage.getUser(targetId),
      ]);
      if (!challenger || !receiver) {
        return res.status(404).json({ message: "Usuario no encontrado." });
      }
      if (challenger.role !== 'student' || receiver.role !== 'student') {
        return res.status(403).json({ message: "Los duelos 1v1 solo están disponibles entre estudiantes." });
      }

      const friendshipsList = await storage.getFriendships(userId);
      const rel = friendshipsList.find(f => f.userId === targetId || f.friendId === targetId);
      if (!rel || rel.status !== 'accepted') {
        return res.status(403).json({ message: "Deben ser amigos para enviarse retos." });
      }

      await storage.createNotification(targetId, 'offline_challenge', userId);

      if (DuelServer.instance) {
        DuelServer.instance.broadcastToUser(targetId, { type: 'social:refresh' });
      }

      res.json({ success: true });
    } catch (error) {
      console.error("Error creating offline challenge notification:", error);
      res.status(500).json({ message: "Error al enviar notificación" });
    }
  });

  //Obtener el nombre del usuario
  app.get("/api/me", requireAuth, async (req, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: "Usuario no autenticado" });
      }

      const userId = req.user.id;

      const user = await storage.getUserById(userId);
      if (!user) {
        return res.status(404).json({ error: "Usuario no encontrado" });
      }

      res.json({
        id: user.id,
        name: user.name,
        username: user.username,
        email: user.email,
        hintCredits: user.hintCredits,
      });
    } catch (error) {
      console.error("Error al obtener datos del usuario:", error);
      res.status(500).json({ error: "Error interno del servidor" });
    }
  });


  // Categories endpoints
  apiRouter.get("/categories", async (_req: Request, res: Response) => {
    try {
      const categories = await storage.getCategories();
      res.json(categories);
    } catch (error) {
      console.error("Categories fetch error:", error);
      res.status(500).json({ message: "Error fetching categories" });
    }
  });

  //Subcategories endpoints
  // Obtener todas las subcategorías
  app.get('/api/admin/subcategories', async (req, res) => {
    try {
      const subcategories = await storage.getAllSubcategories();
      //console.log("✅ Subcategorías obtenidas:", subcategories);
      res.json(subcategories);
    } catch (err) {
      console.error("❌ Error al obtener los Temas:", err);
      res.status(500).json({ error: "Error al obtener los Temas" });
    }
  });


  // Crear una nueva subcategoría
  app.post('/api/admin/subcategories', async (req, res) => {
    const { name, categoryId, description, youtube_sublink } = req.body;

    try {
      const subcategory = await storage.createSubcategory({ name, categoryId, description, youtube_sublink });
      res.json(subcategory);
    } catch (err) {
      console.error("❌ Error al crear subcategoría:", err);
      res.status(500).json({ error: "Error al crear el tema" });
    }
  });

  // Obtener subcategorías por categoría
  app.get('/api/admin/subcategories/by-category/:categoryId', async (req, res) => {
    const categoryId = Number(req.params.categoryId);
    if (isNaN(categoryId)) return res.json([]);
    //console.log("🔍 Buscando subcategorías de la categoría:", categoryId);

    try {
      const subcategories = await storage.getSubcategoriesByCategory(categoryId);
      //console.log(`✅ Subcategorías para categoría ${categoryId}:`, subcategories);
      res.json(subcategories);
    } catch (err) {
      console.error("❌ Error al obtener los Temas por Materia:", err);
      res.status(500).json({ error: "Error al obtener los Temas por Materia" });
    }
  });

  // Eliminar una subcategoría
  app.delete('/api/admin/subcategories/:id', async (req, res) => {
    const id = Number(req.params.id);
    //console.log("🗑️ Eliminando subcategoría con ID:", id);

    try {
      await storage.deleteSubcategory(id);
      //console.log("✅ Subcategoría eliminada");
      res.json({ success: true });
    } catch (err) {
      console.error("❌ Error al eliminar el tema:", err);
      res.status(500).json({ error: "Error al eliminar el tema" });
    }
  });

  app.put('/api/admin/subcategories/:id', async (req, res) => {
    const id = Number(req.params.id);
    const { name, description, youtube_sublink } = req.body;

    if (!name || isNaN(id)) {
      return res.status(400).json({ error: "Datos inválidos" });
    }

    try {
      await storage.updateSubcategory(id, name, description, youtube_sublink);
      res.json({ success: true });
    } catch (err) {
      console.error("❌ Error al actualizar el tema:", err);
      res.status(500).json({ error: "Error al actualizar el tema" });
    }
  });

  // Helper to sanitize/validate YouTube URLs
  const normalizeYoutubeInput = (raw: unknown): { ok: true; value: string | null } | { ok: false; error: string } => {
    if (raw === null || raw === undefined) return { ok: true, value: null };
    if (typeof raw !== "string") return { ok: false, error: "Formato de enlace inválido" };
    const trimmed = raw.trim();
    if (!trimmed || trimmed.toUpperCase() === "NULL") return { ok: true, value: null };
    if (!/^https?:\/\/(www\.|m\.)?(youtube\.com|youtu\.be|youtube-nocookie\.com)\//i.test(trimmed)) {
      return { ok: false, error: "Ingresa un enlace válido de YouTube (youtube.com o youtu.be)" };
    }
    return { ok: true, value: trimmed };
  };

  // Fast admin endpoint: update only a subcategory's YouTube link
  apiRouter.patch("/admin/subcategories/:id/youtube-link", requireAdmin, async (req: Request, res: Response) => {
    const id = Number(req.params.id);
    if (isNaN(id)) return res.status(400).json({ message: "ID de tema inválido" });

    const parsed = normalizeYoutubeInput(req.body?.youtube_sublink ?? req.body?.youtubeLink);
    if (!parsed.ok) return res.status(400).json({ message: parsed.error });

    try {
      const [updated] = await db
        .update(subcategories)
        .set({ youtube_sublink: parsed.value })
        .where(eq(subcategories.id, id))
        .returning({ id: subcategories.id, name: subcategories.name, youtube_sublink: subcategories.youtube_sublink });

      if (!updated) return res.status(404).json({ message: "Tema no encontrado" });
      res.json({ success: true, subcategory: updated });
    } catch (err) {
      console.error("Error updating subcategory youtube link:", err);
      res.status(500).json({ message: "Error al guardar enlace de YouTube del tema" });
    }
  });

  // Fast admin endpoint: update only a quiz's YouTube link
  apiRouter.patch("/admin/quizzes/:id/youtube-link", requireAdmin, async (req: Request, res: Response) => {
    const id = Number(req.params.id);
    if (isNaN(id)) return res.status(400).json({ message: "ID de cuestionario inválido" });

    const parsed = normalizeYoutubeInput(req.body?.youtubeLink ?? req.body?.youtube_link);
    if (!parsed.ok) return res.status(400).json({ message: parsed.error });

    try {
      const [updated] = await db
        .update(quizzes)
        .set({ youtubeLink: parsed.value })
        .where(eq(quizzes.id, id))
        .returning({ id: quizzes.id, title: quizzes.title, youtubeLink: quizzes.youtubeLink, subcategoryId: quizzes.subcategoryId });

      if (!updated) return res.status(404).json({ message: "Cuestionario no encontrado" });
      res.json({ success: true, quiz: updated });
    } catch (err) {
      console.error("Error updating quiz youtube link:", err);
      res.status(500).json({ message: "Error al guardar enlace de YouTube del cuestionario" });
    }
  });

  // Smart recommended YouTube video for dashboard following exact 4-tier priority:
  // 1) Pending activity quiz/sub video -> 2) Last completed quiz/sub video ->
  // 3) Most recent wrong answer quiz/sub video -> 4) Any worked quiz/sub video in last worked subject ->
  // (Fallback to category playlists in that same order, then enrolled/any category playlist)
  const playlistThumbCache = new Map<string, { thumbnailUrl: string | null; title: string | null; expiresAt: number }>();

  const resolveYoutubeThumbnail = async (url: string): Promise<{ thumbnailUrl: string | null; title: string | null }> => {
    const vidMatch = url.match(/(?:v=|youtu\.be\/|\/embed\/|\/shorts\/|\/live\/)([a-zA-Z0-9_-]{11})/);
    if (vidMatch) {
      return { thumbnailUrl: `https://i.ytimg.com/vi/${vidMatch[1]}/hqdefault.jpg`, title: null };
    }

    const cached = playlistThumbCache.get(url);
    if (cached && cached.expiresAt > Date.now()) {
      return { thumbnailUrl: cached.thumbnailUrl, title: cached.title };
    }

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 4000);
      const oeRes = await fetch(`https://www.youtube.com/oembed?url=${encodeURIComponent(url)}&format=json`, {
        signal: controller.signal,
      });
      clearTimeout(timeout);
      if (oeRes.ok) {
        const data = await oeRes.json() as any;
        const result = {
          thumbnailUrl: typeof data?.thumbnail_url === "string" ? data.thumbnail_url : null,
          title: typeof data?.title === "string" ? data.title : null,
        };
        playlistThumbCache.set(url, { ...result, expiresAt: Date.now() + 6 * 60 * 60 * 1000 });
        return result;
      }
    } catch {
      // Cache brief negative result to avoid hammering on offline/blocked networks
    }

    playlistThumbCache.set(url, { thumbnailUrl: null, title: null, expiresAt: Date.now() + 10 * 60 * 1000 });
    return { thumbnailUrl: null, title: null };
  };

  apiRouter.get("/user/recommended-video", async (req: Request, res: Response) => {
    const userId = req.session.userId;
    if (!userId) return res.status(401).json({ message: "Authentication required" });

    const cleanYt = (v?: string | null): string | null => {
      if (!v) return null;
      const t = String(v).trim();
      if (!t || t.toUpperCase() === "NULL") return null;
      if (!/^https?:\/\/(www\.|m\.)?(youtube\.com|youtu\.be|youtube-nocookie\.com)\//i.test(t)) return null;
      return t;
    };

    try {
      type Candidate = {
        reason: "pending" | "last_completed" | "last_error" | "last_category" | "enrolled" | "featured";
        reasonLabel: string;
        quizId: number | null;
        quizTitle: string | null;
        quizYt: string | null;
        subcategoryId: number | null;
        subcategoryName: string | null;
        subYt: string | null;
        categoryId: number | null;
        categoryName: string | null;
        catYt: string | null;
      };

      const fetchCandidateRows = async (rawSql: any, reason: Candidate["reason"], reasonLabel: string): Promise<Candidate[]> => {
        const rows = Array.from(await db.execute(rawSql)) as any[];
        return rows.map((r) => ({
          reason,
          reasonLabel,
          quizId: r.quiz_id != null ? Number(r.quiz_id) : null,
          quizTitle: r.quiz_title || null,
          quizYt: cleanYt(r.quiz_yt),
          subcategoryId: r.sub_id != null ? Number(r.sub_id) : null,
          subcategoryName: r.sub_name || null,
          subYt: cleanYt(r.sub_yt),
          categoryId: r.cat_id != null ? Number(r.cat_id) : null,
          categoryName: r.cat_name || null,
          catYt: cleanYt(r.cat_yt),
        }));
      };

      // 1) Pending activities
      const pendingCandidates = await fetchCandidateRows(sql`
        SELECT q.id AS quiz_id, q.title AS quiz_title, q.youtube_link AS quiz_yt,
               s.id AS sub_id, s.name AS sub_name, s.youtube_sublink AS sub_yt,
               c.id AS cat_id, c.name AS cat_name, c.youtube_link AS cat_yt
        FROM student_progress sp
        JOIN quizzes q ON q.id = sp.quiz_id
        LEFT JOIN subcategories s ON s.id = q.subcategory_id
        LEFT JOIN categories c ON c.id = q.category_id
        WHERE sp.user_id = ${userId} AND sp.status = 'in_progress'
        ORDER BY sp.id DESC
        LIMIT 20
      `, "pending", "Para tu actividad pendiente");

      // 2) Last completed quiz/topic
      const completedCandidates = await fetchCandidateRows(sql`
        SELECT q.id AS quiz_id, q.title AS quiz_title, q.youtube_link AS quiz_yt,
               s.id AS sub_id, s.name AS sub_name, s.youtube_sublink AS sub_yt,
               c.id AS cat_id, c.name AS cat_name, c.youtube_link AS cat_yt
        FROM student_progress sp
        JOIN quizzes q ON q.id = sp.quiz_id
        LEFT JOIN subcategories s ON s.id = q.subcategory_id
        LEFT JOIN categories c ON c.id = q.category_id
        WHERE sp.user_id = ${userId} AND sp.status = 'completed'
        ORDER BY sp.completed_at DESC NULLS LAST, sp.id DESC
        LIMIT 25
      `, "last_completed", "De tu último tema trabajado");

      // 3) Most recent wrong answer
      const errorCandidates = await fetchCandidateRows(sql`
        SELECT q.id AS quiz_id, q.title AS quiz_title, q.youtube_link AS quiz_yt,
               s.id AS sub_id, s.name AS sub_name, s.youtube_sublink AS sub_yt,
               c.id AS cat_id, c.name AS cat_name, c.youtube_link AS cat_yt
        FROM student_answers sa
        JOIN student_progress sp ON sp.id = sa.progress_id
        JOIN quizzes q ON q.id = sp.quiz_id
        LEFT JOIN subcategories s ON s.id = q.subcategory_id
        LEFT JOIN categories c ON c.id = q.category_id
        WHERE sp.user_id = ${userId} AND sa.is_correct = false
        ORDER BY sa.id DESC
        LIMIT 25
      `, "last_error", "Para reforzar tu último error");

      // 4) Last worked category: other reviewed/worked quizzes in that category
      const lastCatId = pendingCandidates[0]?.categoryId || completedCandidates[0]?.categoryId || errorCandidates[0]?.categoryId || null;
      const lastCatCandidates = lastCatId
        ? await fetchCandidateRows(sql`
            SELECT q.id AS quiz_id, q.title AS quiz_title, q.youtube_link AS quiz_yt,
                   s.id AS sub_id, s.name AS sub_name, s.youtube_sublink AS sub_yt,
                   c.id AS cat_id, c.name AS cat_name, c.youtube_link AS cat_yt
            FROM student_progress sp
            JOIN quizzes q ON q.id = sp.quiz_id
            LEFT JOIN subcategories s ON s.id = q.subcategory_id
            LEFT JOIN categories c ON c.id = q.category_id
            WHERE sp.user_id = ${userId} AND q.category_id = ${lastCatId}
              AND (
                (q.youtube_link IS NOT NULL AND trim(q.youtube_link) <> '' AND upper(trim(q.youtube_link)) <> 'NULL')
                OR (s.youtube_sublink IS NOT NULL AND trim(s.youtube_sublink) <> '' AND upper(trim(s.youtube_sublink)) <> 'NULL')
              )
            ORDER BY sp.completed_at DESC NULLS LAST, sp.id DESC
            LIMIT 10
          `, "last_category", "De tu última materia trabajada")
        : [];

      const formatPick = (c: Candidate, url: string, source: "quiz" | "subcategory" | "category") => ({
        url,
        source,
        reason: c.reason,
        reasonLabel: c.reasonLabel,
        quizId: c.quizId,
        quizTitle: c.quizTitle,
        subcategoryId: c.subcategoryId,
        subcategoryName: c.subcategoryName,
        categoryId: c.categoryId,
        categoryName: c.categoryName,
        title:
          source === "quiz"
            ? c.quizTitle || c.subcategoryName || c.categoryName || "Video de la clase"
            : source === "subcategory"
              ? c.subcategoryName || c.quizTitle || c.categoryName || "Video del tema"
              : c.categoryName ? `Videos de ${c.categoryName}` : "Videos de AlanMath",
      });

      const sendWithThumb = async (payload: any) => {
        const meta = await resolveYoutubeThumbnail(payload.url);
        return res.json({
          ...payload,
          thumbnailUrl: meta.thumbnailUrl,
        });
      };

      // Pass 1: Specific lesson videos (quiz or subcategory) in exact priority order
      for (const group of [pendingCandidates, completedCandidates, errorCandidates, lastCatCandidates]) {
        for (const c of group) {
          if (c.quizYt) return await sendWithThumb(formatPick(c, c.quizYt, "quiz"));
          if (c.subYt) return await sendWithThumb(formatPick(c, c.subYt, "subcategory"));
        }
      }

      // Pass 2: Category playlists in exact priority order
      for (const group of [pendingCandidates, completedCandidates, errorCandidates]) {
        for (const c of group) {
          if (c.catYt) {
            return await sendWithThumb(formatPick({ ...c, reason: c.reason === "last_completed" ? "last_category" : c.reason, reasonLabel: `Lista de ${c.categoryName || "tu materia"}` }, c.catYt, "category"));
          }
        }
      }

      // Pass 3: Any enrolled category playlist
      const enrolledRows = Array.from(await db.execute(sql`
        SELECT c.id AS cat_id, c.name AS cat_name, c.youtube_link AS cat_yt
        FROM user_categories uc
        JOIN categories c ON c.id = uc.category_id
        WHERE uc.user_id = ${userId}
          AND c.youtube_link IS NOT NULL
          AND trim(c.youtube_link) <> ''
          AND upper(trim(c.youtube_link)) <> 'NULL'
        ORDER BY c.sort_order, c.id
        LIMIT 5
      `)) as any[];

      for (const r of enrolledRows) {
        const yt = cleanYt(r.cat_yt);
        if (yt) {
          return await sendWithThumb({
            url: yt,
            source: "category",
            reason: "enrolled",
            reasonLabel: "De tus materias",
            quizId: null,
            quizTitle: null,
            subcategoryId: null,
            subcategoryName: null,
            categoryId: Number(r.cat_id),
            categoryName: r.cat_name,
            title: `Videos de ${r.cat_name}`,
          });
        }
      }

      // Pass 4: Any valid category playlist in platform
      const anyCatRows = Array.from(await db.execute(sql`
        SELECT id AS cat_id, name AS cat_name, youtube_link AS cat_yt
        FROM categories
        WHERE youtube_link IS NOT NULL
          AND trim(youtube_link) <> ''
          AND upper(trim(youtube_link)) <> 'NULL'
        ORDER BY sort_order, id
        LIMIT 5
      `)) as any[];

      for (const r of anyCatRows) {
        const yt = cleanYt(r.cat_yt);
        if (yt) {
          return await sendWithThumb({
            url: yt,
            source: "category",
            reason: "featured",
            reasonLabel: "Destacado de AlanMath",
            quizId: null,
            quizTitle: null,
            subcategoryId: null,
            subcategoryName: null,
            categoryId: Number(r.cat_id),
            categoryName: r.cat_name,
            title: `Videos de ${r.cat_name}`,
          });
        }
      }

      return res.json(null);
    } catch (err) {
      console.error("Error resolving recommended video:", err);
      return res.status(500).json({ message: "Error al obtener video recomendado" });
    }
  });

  //Entrenamiento por Subcategorías:
  app.get('/api/training-subcategory/:categoryId/:subcategoryId', async (req, res) => {
    const categoryId = Number(req.params.categoryId);
    const subcategoryId = Number(req.params.subcategoryId);


    if (isNaN(categoryId) || isNaN(subcategoryId)) {
      console.error('❌ IDs inválidos:', {
        categoryId,
        subcategoryId,
        rawParams: req.params
      });
      return res.status(400).json({
        error: "IDs inválidos",
        details: {
          received: req.params,
          converted: { categoryId, subcategoryId }
        }
      });
    }

    try {

      const questions = await storage.getTrainingQuestionsByCategoryAndSubcategory(categoryId, subcategoryId);

      res.json({
        questions,
        metadata: {
          categoryId,
          subcategoryId,
          questionCount: questions.length
        }
      });

    } catch (err) {
      console.error('❌ Error al obtener preguntas entrenamiento:', err);
      res.status(500).json({ error: "Error al obtener preguntas" });
    }
  });

  // Training Persistence and Rewards
  app.post('/api/training/reward', async (req, res) => {
    const userId = req.session.userId;
    if (!userId) return res.status(401).json({ error: "Not authenticated" });

    try {
      const { categoryId, score, totalPoints, totalQuestions, answers, questionsData, timeSpent } = req.body;
      
      // Calculemos el puntaje basado en la cantidad de aciertos para que coincida con la vista de resultados (9.2 vs 9.0)
      const correctCount = Array.isArray(answers) ? answers.filter((a: any) => a.isCorrect).length : 0;
      const totalCount = totalQuestions || (Array.isArray(answers) ? answers.length : 1);
      const finalScore = (correctCount / (totalCount || 1)) * 10;
      
      // Save detailed result for persistence/review
      await storage.saveTrainingResult(userId, categoryId, finalScore, totalQuestions || 0, answers || [], questionsData || [], timeSpent);
      storage.recordDailyActivity(userId).catch((e) => console.error("Streak update error (training):", e));

      // Reward logic (3 times per day per category)
      const dailyCount = await storage.getDailyTrainingRewardCount(userId, categoryId);
      let creditsPlus = 0;
      let limitReached = userId === 2 ? false : dailyCount >= 3;

      if (!limitReached) {
        if (finalScore >= 9) creditsPlus = 5;
        else if (finalScore >= 8) creditsPlus = 4;
        else if (finalScore >= 7) creditsPlus = 3;
        else creditsPlus = 2;

        if (creditsPlus > 0) {
          const user = await storage.getUser(userId);
          if (user) {
            await storage.updateUserCredits(userId, user.hintCredits + creditsPlus);
            await storage.saveTrainingHistory({
              userId,
              categoryId,
              score: finalScore,
              earnedCredits: creditsPlus,
              completedAt: new Date()
            });
          }
        }
      }

      res.json({
        success: true,
        creditsPlus,
        limitReached,
        finalScore
      });
    } catch (error) {
      console.error("Error in training reward:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.get('/api/training/last-result/:categoryId', async (req, res) => {
    const userId = req.session.userId;
    const categoryId = Number(req.params.categoryId);
    if (!userId) return res.status(401).json({ error: "Not authenticated" });

    try {
      const result = await storage.getTrainingResult(userId, categoryId);
      res.json(result);
    } catch (error) {
      console.error("Error fetching last training result:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.get('/api/results/training/:categoryId', async (req, res) => {
    const userId = req.session.userId;
    const categoryId = Number(req.params.categoryId);
    if (!userId) return res.status(401).json({ error: "Not authenticated" });

    try {
      const data = await storage.getTrainingResult(userId, categoryId);
      if (!data) return res.status(404).json({ error: "Result not found" });

      const category = await storage.getCategory(categoryId);

      // Model as a standard QuizResult
      const result = {
        progress: {
          id: `training-${categoryId}`, // Virtual ID for progress
          userId,
          quizId: 0,
          status: 'completed' as const,
          score: data.score,
          completedQuestions: data.totalQuestions,
          timeSpent: data.timeSpent || 0,
          completedAt: data.completedAt?.toISOString() || new Date().toISOString(),
        },
        quiz: {
          id: 0,
          title: `Entrenamiento: ${category?.name || 'Materia'}`,
          totalQuestions: data.totalQuestions,
          categoryId: categoryId,
          subcategoryId: 0,
        },
        answers: data.answers.map((a: any) => {
          const qData = data.questionsData.find((q: any) => q.id === a.questionId);
          // Map selectedOption index to content for the frontend 'answerDetails'
          const selectedOption = qData?.options?.[a.selectedOption];
          return {
            ...a,
            question: qData,
            answerDetails: selectedOption ? { 
              content: selectedOption.text 
            } : null
          };
        })
      };

      res.json(result);
    } catch (error) {
      console.error("Error fetching training result for view:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  const filterQuizzesForTeacher = async (teacherId: number, list: any[]) => {
    const profile = await getTeacherProfileWithSchool(teacherId);
    if (!profile || !profile.licenseActive) {
      return list.filter((q: any) => Number(q.createdByUserId) === Number(teacherId));
    }
    if (profile.isUnlimitedCategories) {
      return list;
    }
    const usedIds = (profile.usedCategoryIds || []).map(Number);
    const allowedIds: number[] | null =
      Array.isArray(profile.effectiveAllowedCategoryIds) && profile.effectiveAllowedCategoryIds.length > 0
        ? profile.effectiveAllowedCategoryIds.map(Number)
        : profile.effectiveMaxCategories !== null
          ? profile.needsCategoryOnboarding
            ? []
            : usedIds.length < profile.effectiveMaxCategories
              ? null
              : usedIds
          : null;
    if (!allowedIds) return list;
    return list.filter(
      (q: any) =>
        Number(q.createdByUserId) === Number(teacherId) ||
        (q.categoryId != null && allowedIds.includes(Number(q.categoryId)))
    );
  };

  // Quizzes endpoints
  apiRouter.get("/quizzes", async (req: Request, res: Response) => {
    try {
      const allQuizzes = await storage.getQuizzes();
      const userId = req.session?.userId;
      let actorRole: string | undefined;
      if (userId) {
        const actor = await storage.getUser(userId);
        actorRole = actor?.role;
        if (actor?.role === "admin") {
          return res.json(allQuizzes);
        }
      }
      const visible = allQuizzes.filter((q: any) =>
        Boolean(q.isPublic) ||
        q.createdByUserId == null ||
        (userId != null && Number(q.createdByUserId) === Number(userId))
      );
      if (userId && actorRole === "teacher") {
        return res.json(await filterQuizzesForTeacher(userId, visible));
      }
      res.json(visible);
    } catch (error) {
      console.error("Quizzes fetch error:", error);
      res.status(500).json({ message: "Error fetching quizzes" });
    }
  });

  // Ruta para obtener cuestionarios públicos
  apiRouter.get("/public/quizzes", async (_req: Request, res: Response) => {
    try {
      const quizzes = await storage.getPublicQuizzes();
      res.json(quizzes);
    } catch (error) {
      console.error("Public quizzes fetch error:", error);
      res.status(500).json({ message: "Error fetching public quizzes" });
    }
  });

  // ── Vista Previa Pública ────────────────────────────────────────────────────
  // GET /api/preview/:quizId — sin autenticación, solo si isPublic = true
  apiRouter.get("/preview/:quizId", async (req: Request, res: Response) => {
    const quizId = parseInt(req.params.quizId);
    if (isNaN(quizId)) return res.status(400).json({ message: "ID inválido" });

    try {
      const quiz = await storage.getQuiz(quizId);
      if (!quiz) return res.status(404).json({ message: "Cuestionario no encontrado" });
      if (!quiz.isPublic) return res.status(403).json({ message: "Este cuestionario no está disponible en modo vista previa" });

      const questions = await storage.getQuestionsByQuiz(quizId);
      // Incluir las respuestas para que sean visibles (solo lectura)
      const questionsWithAnswers = await Promise.all(
        questions.map(async (q) => {
          const answers = await storage.getAnswersByQuestion(q.id);
          return { ...q, answers };
        })
      );

      res.json({ quiz, questions: questionsWithAnswers });
    } catch (error) {
      console.error("Preview fetch error:", error);
      res.status(500).json({ message: "Error al cargar la vista previa" });
    }
  });

  // PATCH /api/admin/quizzes/:id/toggle-preview — solo admin, activa/desactiva is_public
  apiRouter.patch("/admin/quizzes/:id/toggle-preview", requireAdmin, async (req: Request, res: Response) => {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ message: "ID inválido" });

    try {
      const quiz = await storage.getQuiz(id);
      if (!quiz) return res.status(404).json({ message: "Cuestionario no encontrado" });

      const newValue = !quiz.isPublic;
      const updated = await storage.updateQuiz(id, { isPublic: newValue });
      res.json({ isPublic: newValue, quiz: updated });
    } catch (error) {
      console.error("Toggle preview error:", error);
      res.status(500).json({ message: "Error al cambiar el modo vista previa" });
    }
  });
  // Helper para escapar HTML de forma segura
  function escapeHtml(str: string): string {
    return (str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  // Helper para formatear todo el quiz en Markdown optimizado para prompts de IA
  function formatQuizForAI(quiz: any, questions: any[]): string {
    let md = `# CUESTIONARIO: ${quiz.title}\n`;
    if (quiz.description) {
      md += `**Descripción:** ${quiz.description}\n`;
    }
    md += `**Total de preguntas:** ${questions.length}\n`;
    if (quiz.timeLimit) {
      md += `**Tiempo sugerido:** ${Math.round(quiz.timeLimit / 60)} minutos\n`;
    }
    md += `\nInstrucciones para el asistente de IA:\n`;
    md += `1. Evalúa la precisión matemática, la formulación pedagógica y la calidad de este cuestionario (claridad de enunciados, corrección de la respuesta marcada como correcta y pertinencia de los distractores).\n`;
    md += `2. Al final, muestra en un resumen solo las preguntas que deben ser revisadas o corregidas dado algún problema con la pregunta o las respuestas (indicando el motivo o la corrección sugerida), para no tener que leer el diagnóstico de cada pregunta si no se desea.\n\n`;
    md += `---\n\n`;

    questions.forEach((q, qIndex) => {
      md += `### Pregunta ${qIndex + 1}\n`;
      md += `**Enunciado:**\n${q.content}\n\n`;

      if (q.imageUrl) {
        md += `*Imagen de referencia:* ${q.imageUrl}\n\n`;
      }

      if (q.answers && q.answers.length > 0) {
        md += `**Opciones de respuesta:**\n`;
        q.answers.forEach((ans: any, aIndex: number) => {
          const letter = String.fromCharCode(65 + aIndex);
          if (ans.isCorrect) {
            md += `- [x] **Opción ${letter} (CORRECTA):** ${ans.content}\n`;
          } else {
            md += `- [ ] **Opción ${letter} (Distractor):** ${ans.content}\n`;
          }
        });
        md += `\n`;
      }

      if (q.explanation) {
        md += `*Explicación/Solución:* ${q.explanation}\n\n`;
      }

      md += `---\n\n`;
    });

    return md.trim();
  }

  // Helper para renderizar HTML semántico pre-renderizado (visible para crawlers sin JS)
  function renderQuizSemanticHtml(quiz: any, questions: any[]): string {
    return `
    <article class="ai-preview-content" style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 820px; margin: 0 auto; padding: 24px; color: #1e293b; line-height: 1.6;">
      <header style="border-bottom: 2px solid #e2e8f0; padding-bottom: 16px; margin-bottom: 24px;">
        <span style="display: inline-block; background: #fef3c7; color: #92400e; font-weight: 700; font-size: 11px; padding: 4px 10px; border-radius: 9999px; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 8px;">
          Vista Previa Pública de Cuestionario
        </span>
        <h1 style="font-size: 26px; font-weight: 800; color: #0f172a; margin: 8px 0;">${escapeHtml(quiz.title)}</h1>
        ${quiz.description ? `<p style="font-size: 15px; color: #475569; margin: 4px 0 12px;">${escapeHtml(quiz.description)}</p>` : ''}
        <div style="display: flex; gap: 16px; font-size: 13px; color: #64748b;">
          <span><strong>Total de preguntas:</strong> ${questions.length}</span>
          ${quiz.timeLimit ? `<span><strong>Tiempo:</strong> ${Math.round(quiz.timeLimit / 60)} min</span>` : ''}
        </div>
      </header>

      <section>
        ${questions.map((q, idx) => {
          return `
          <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 20px; margin-bottom: 24px;">
            <div style="font-weight: 700; font-size: 14px; color: #2563eb; margin-bottom: 10px; text-transform: uppercase;">
              Pregunta ${idx + 1}
            </div>
            <div style="font-size: 16px; color: #1e293b; margin-bottom: 16px; white-space: pre-wrap;">${escapeHtml(q.content)}</div>
            ${q.imageUrl ? `<div style="margin-bottom: 16px;"><img src="${escapeHtml(q.imageUrl)}" alt="Imagen de pregunta ${idx + 1}" style="max-width: 100%; border-radius: 8px; border: 1px solid #cbd5e1;" /></div>` : ''}
            ${q.answers && q.answers.length > 0 ? `
              <div style="display: flex; flex-direction: column; gap: 10px;">
                ${q.answers.map((a: any, aIdx: number) => {
                  const letter = String.fromCharCode(65 + aIdx);
                  const isCorrect = !!a.isCorrect;
                  return `
                  <div style="display: flex; align-items: flex-start; gap: 12px; padding: 12px 14px; border-radius: 8px; border: 1px solid ${isCorrect ? '#86efac' : '#e2e8f0'}; background: ${isCorrect ? '#f0fdf4' : '#ffffff'};">
                    <span style="font-weight: 800; font-size: 13px; color: ${isCorrect ? '#166534' : '#64748b'}; width: 22px;">${letter})</span>
                    <div style="flex: 1; font-size: 14px; color: ${isCorrect ? '#14532d' : '#334155'}; font-weight: ${isCorrect ? '600' : '400'};">
                      ${escapeHtml(a.content)}
                      ${isCorrect ? `<span style="margin-left: 8px; font-size: 11px; font-weight: 700; color: #15803d; background: #dcfce7; padding: 2px 6px; border-radius: 4px;">RESPUESTA CORRECTA</span>` : `<span style="margin-left: 8px; font-size: 11px; color: #94a3b8;">(Distractor)</span>`}
                    </div>
                  </div>
                  `;
                }).join('')}
              </div>
            ` : ''}
            ${q.explanation ? `
              <div style="margin-top: 14px; padding: 10px 12px; background: #eff6ff; border-left: 4px solid #3b82f6; border-radius: 4px; font-size: 13px; color: #1e40af;">
                <strong>Explicación:</strong> ${escapeHtml(q.explanation)}
              </div>
            ` : ''}
          </div>
          `;
        }).join('')}
      </section>
    </article>
    `;
  }

  // Endpoint de texto puro para IAs: /preview/:quizId/text o /preview/:quizId.txt o /api/preview/:quizId/text
  app.get(["/preview/:quizId/text", "/preview/:quizId.txt", "/api/preview/:quizId/text"], async (req: Request, res: Response) => {
    const quizId = parseInt(req.params.quizId);
    if (isNaN(quizId)) return res.status(400).send("ID inválido");

    try {
      const quiz = await storage.getQuiz(quizId);
      if (!quiz) return res.status(404).send("Cuestionario no encontrado");
      if (!quiz.isPublic && req.session?.role !== 'admin') {
        return res.status(403).send("Este cuestionario no está en modo público");
      }

      const questions = await storage.getQuestionsByQuiz(quizId);
      const questionsWithAnswers = await Promise.all(
        questions.map(async (q) => {
          const answers = await storage.getAnswersByQuestion(q.id);
          return { ...q, answers };
        })
      );

      const text = formatQuizForAI(quiz, questionsWithAnswers);
      res.setHeader("Content-Type", "text/plain; charset=utf-8");
      return res.send(text);
    } catch (error) {
      console.error("Error generating preview text:", error);
      return res.status(500).send("Error al generar texto de vista previa");
    }
  });

  // GET /preview/:quizId — Pre-renderizado en HTML y detección de bots de IA
  app.get("/preview/:quizId", async (req: Request, res: Response, next: any) => {
    const quizId = parseInt(req.params.quizId);
    if (isNaN(quizId)) return next();

    const userAgent = req.headers['user-agent'] || '';
    const accept = req.headers['accept'] || '';
    const isAiBot = /chatgpt|gptbot|claude|anthropic|perplexity|bot|spider|crawler|python|curl|wget|urllib|headless/i.test(userAgent) || req.query.raw === '1' || accept.includes('text/plain');

    try {
      const quiz = await storage.getQuiz(quizId);
      if (!quiz || (!quiz.isPublic && req.session?.role !== 'admin')) {
        return next();
      }

      const questions = await storage.getQuestionsByQuiz(quizId);
      const questionsWithAnswers = await Promise.all(
        questions.map(async (q) => {
          const answers = await storage.getAnswersByQuestion(q.id);
          return { ...q, answers };
        })
      );

      // Si es un bot o scraper de IA que pide texto o identificable
      if (isAiBot) {
        const text = formatQuizForAI(quiz, questionsWithAnswers);
        res.setHeader("Content-Type", "text/plain; charset=utf-8");
        return res.send(text);
      }

      // Para navegadores / scrapers que leen HTML:
      const candidates = [
        path.resolve(__dirname, "../client/index.html"),
        path.resolve(__dirname, "../../client/index.html"),
        path.resolve(process.cwd(), "dist/client/index.html"),
        path.resolve(process.cwd(), "client/index.html"),
      ];
      let indexPath: string | null = null;
      for (const p of candidates) {
        if (fs.existsSync(p)) {
          indexPath = p;
          break;
        }
      }

      if (indexPath) {
        let html = fs.readFileSync(indexPath, "utf-8");
        const semanticHtml = renderQuizSemanticHtml(quiz, questionsWithAnswers);
        html = html.replace(
          '<div id="root"></div>',
          `<div id="root">${semanticHtml}</div><noscript>${semanticHtml}</noscript>`
        );
        res.setHeader("Content-Type", "text/html; charset=utf-8");
        return res.send(html);
      }

      return next();
    } catch (err) {
      console.error("Error serving preview route:", err);
      return next();
    }
  });
  // ───────────────────────────────────────────────────────────────────────────

  apiRouter.get("/categories/:categoryId/quizzes", async (req: Request, res: Response) => {
    const categoryId = parseInt(req.params.categoryId);

    if (isNaN(categoryId)) {
      return res.status(400).json({ message: "Invalid category ID" });
    }

    try {
      const category = await storage.getCategory(categoryId);

      if (!category) {
        return res.status(404).json({ message: "Category not found" });
      }

      const userId = req.session.userId;
      if (userId) {
        const actor = await storage.getUser(userId);
        if (actor?.role === "teacher") {
          const access = await canTeacherAccessCategory(userId, categoryId, { allowIfAnyGradeUnlocked: true });
          if (!access.allowed) {
            return res.status(403).json({
              message: access.message || "Esta materia no está incluida en tu plan docente actual.",
              lockedByTeacherPlan: true,
              reason: access.reason,
            });
          }
        }
      }
      const quizzes = await storage.getQuizzesByCategory(categoryId, userId);
      res.json(quizzes);
    } catch (error) {
      console.error("Category quizzes fetch error:", error);
      res.status(500).json({ message: "Error fetching quizzes for category" });
    }
  });

  // Quiz details endpoint
  apiRouter.get("/quizzes/:quizId", async (req: Request, res: Response) => {
    const quizId = parseInt(req.params.quizId);

    if (isNaN(quizId)) {
      return res.status(400).json({ message: "Invalid quiz ID" });
    }

    try {
      const quiz = await storage.getQuiz(quizId);

      if (!quiz) {
        return res.status(404).json({ message: "Quiz not found" });
      }

      const viewerId = req.session.userId;
      if (viewerId && quiz.createdByUserId !== viewerId && quiz.categoryId) {
        const actor = await storage.getUser(viewerId);
        if (actor?.role === "teacher") {
          const access = await canTeacherAccessCategory(viewerId, Number(quiz.categoryId), {
            allowIfAnyGradeUnlocked: true,
          });
          if (!access.allowed) {
            return res.status(403).json({
              message: access.message || "Esta materia no está incluida en tu plan docente actual.",
              lockedByTeacherPlan: true,
              reason: access.reason,
            });
          }
        }
      }

      const cleanUrl = (v?: string | null): string | null => {
        if (!v) return null;
        const trimmed = String(v).trim();
        if (!trimmed || trimmed.toUpperCase() === "NULL") return null;
        return trimmed;
      };

      const quizYoutube = cleanUrl((quiz as any).youtubeLink);
      let subcategoryYoutube: string | null = null;
      if (quiz.subcategoryId) {
        const [subRow] = await db
          .select({ youtube_sublink: subcategories.youtube_sublink })
          .from(subcategories)
          .where(eq(subcategories.id, quiz.subcategoryId))
          .limit(1);
        subcategoryYoutube = cleanUrl(subRow?.youtube_sublink);
      }

      const effectiveYoutubeLink = quizYoutube || subcategoryYoutube || null;
      const effectiveYoutubeSource = quizYoutube ? "quiz" : subcategoryYoutube ? "subcategory" : null;

      res.json({
        ...quiz,
        youtubeLink: quizYoutube,
        subcategoryYoutubeLink: subcategoryYoutube,
        effectiveYoutubeLink,
        effectiveYoutubeSource,
      });
    } catch (error) {
      console.error("Quiz fetch error:", error);
      res.status(500).json({ message: "Error fetching quiz" });
    }
  });

  // Toggle quiz verification (accessible by admin id=1 and Alan id=2)
  apiRouter.patch("/quizzes/:quizId/verify", async (req: Request, res: Response) => {
    const quizId = parseInt(req.params.quizId);
    const userId = req.session.userId;

    if (!userId) return res.status(401).json({ message: "Authentication required" });
    if (userId !== 1 && userId !== 2) return res.status(403).json({ message: "Not authorized to verify quizzes" });
    if (isNaN(quizId)) return res.status(400).json({ message: "Invalid quiz ID" });

    try {
      const quiz = await storage.getQuiz(quizId);
      if (!quiz) return res.status(404).json({ message: "Quiz not found" });

      const targetState = req.body.isVerified !== undefined ? req.body.isVerified : !quiz.isVerified;

      if (quiz.isVerified === targetState) {
        return res.json({ isVerified: quiz.isVerified });
      }

      const updated = await storage.updateQuiz(quizId, { isVerified: targetState });
      res.json({ isVerified: updated.isVerified });
    } catch (error) {
      console.error("Quiz verify error:", error);
      res.status(500).json({ message: "Error toggling quiz verification" });
    }
  });

  // Change response mode for a user assignment (Admin only)
  apiRouter.patch("/admin/users/:userId/quizzes/:quizId/mode", requireAdmin, async (req: Request, res: Response) => {
    const userId = parseInt(req.params.userId);
    const quizId = parseInt(req.params.quizId);
    const { mode } = req.body;

    if (isNaN(userId) || isNaN(quizId) || !mode) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    try {
      await storage.updateUserQuizMode(userId, quizId, mode);
      res.json({ success: true });
    } catch (error) {
      console.error("Error updating quiz mode:", error);
      res.status(500).json({ message: "Error updating quiz mode" });
    }
  });

  apiRouter.get("/quizzes/:quizId/questions", async (req: Request, res: Response) => {
    const quizId = parseInt(req.params.quizId);

    if (isNaN(quizId)) {
      return res.status(400).json({ message: "Invalid quiz ID" });
    }

    // Check authentication
    if (!req.session.userId && !publicQuizIds.includes(quizId) && !surveyPublicQuizIds.includes(quizId)) {
      return res.status(401).json({ message: "Authentication required" });
    }

    try {
      const quiz = await storage.getQuiz(quizId);

      if (!quiz) {
        return res.status(404).json({ message: "Quiz not found" });
      }

      const viewerId = req.session.userId;
      if (viewerId && quiz.createdByUserId !== viewerId && quiz.categoryId) {
        const actor = await storage.getUser(viewerId);
        if (actor?.role === "teacher") {
          const access = await canTeacherAccessCategory(viewerId, Number(quiz.categoryId), {
            allowIfAnyGradeUnlocked: true,
          });
          if (!access.allowed) {
            return res.status(403).json({
              message: access.message || "Esta materia no está incluida en tu plan docente actual.",
              lockedByTeacherPlan: true,
              reason: access.reason,
            });
          }
        }
      }

      const questions = await storage.getQuestionsByQuiz(quizId);
      const mode = req.query.mode as string;

      // If mini mode, shuffle and take 50%
      let selectedQuestions = questions;

      // Special handling for Placement Tests (Category 21) or Public Quizzes
      if (quiz.categoryId === 21 || publicQuizIds.includes(quizId)) {
        // Group by difficulty
        const diff1 = questions.filter(q => q.difficulty === 1);
        const diff2 = questions.filter(q => q.difficulty === 2);
        const diff3 = questions.filter(q => q.difficulty === 3);

        // Determine distribution based on total questions
        let count1 = 3, count2 = 4, count3 = 3; // Default for 10 questions

        if (quiz.totalQuestions === 12) {
          count1 = 4;
          count2 = 4;
          count3 = 4;
        } else if (quiz.totalQuestions === 15) {
          count1 = 5;
          count2 = 5;
          count3 = 5;
        } else if (quiz.totalQuestions === 20) {
          count1 = 6;
          count2 = 8;
          count3 = 6;
        }

        // Fisher-Yates shuffle function
        const shuffleArray = <T>(array: T[]): T[] => {
          const newArray = [...array];
          for (let i = newArray.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [newArray[i], newArray[j]] = [newArray[j], newArray[i]];
          }
          return newArray;
        };

        // Select random subset from each difficulty using proper shuffle
        const selectedDiff1 = shuffleArray(diff1).slice(0, Math.min(count1, diff1.length));
        const selectedDiff2 = shuffleArray(diff2).slice(0, Math.min(count2, diff2.length));
        const selectedDiff3 = shuffleArray(diff3).slice(0, Math.min(count3, diff3.length));

        // Combine and sort by difficulty ascending
        selectedQuestions = [...selectedDiff1, ...selectedDiff2, ...selectedDiff3]
          .sort((a, b) => a.difficulty - b.difficulty);
      } else if (mode === 'mini') {
        const count = Math.ceil(questions.length * 0.5);
        selectedQuestions = questions
          .sort(() => 0.5 - Math.random())
          .slice(0, count);
      }

      // Generate actual questions with random values
      const randomizedQuestions = await Promise.all(selectedQuestions.map(async (question) => {
        // Clone question to avoid modifying original
        const { variables, ...questionData } = question;

        // Generate random values for variables
        const variableValues: Record<string, number> = {};
        let processedContent = questionData.content;

        if (variables) {
          for (const [varName, varRange] of Object.entries(variables)) {
            const min = varRange.min;
            const max = varRange.max;
            const value = Math.floor(Math.random() * (max - min + 1)) + min;
            variableValues[varName] = value;

            // Replace placeholders in content
            processedContent = processedContent.replace(
              new RegExp(`\\{${varName}\\}`, 'g'),
              value.toString()
            );
          }
        }

        // Get answers for this question
        const answers = await storage.getAnswersByQuestion(question.id);

        // Process answers with variables
        const processedAnswers = answers.map(answer => {
          let processedContent = answer.content;
          let processedExplanation = answer.explanation || '';

          if (variables && variableValues) {
            // Process correct answer's content (calculate actual answer)
            if (answer.isCorrect && answer.content.includes('{answer}')) {
              // For simple linear equations like ax + b = c
              if (question.type === 'equation') {
                let a = variableValues['a'] || 1;
                let b = variableValues['b'] || 0;
                let c = variableValues['c'] || 0;

                // Calculate x = (c - b) / a
                const actualAnswer = (c - b) / a;
                processedContent = processedContent.replace('{answer}', actualAnswer.toString());
              }
            }

            // Generate wrong answers that are close to correct
            if (!answer.isCorrect) {
              if (answer.content.includes('{wrongAnswer1}')) {
                const a = variableValues['a'] || 1;
                const b = variableValues['b'] || 0;
                const c = variableValues['c'] || 0;

                // Slightly off answer - add 1 or 2 to correct answer
                const correctAnswer = (c - b) / a;
                const wrongAnswer = correctAnswer + (Math.random() > 0.5 ? 1 : 2);
                processedContent = processedContent.replace('{wrongAnswer1}', wrongAnswer.toString());
              }

              if (answer.content.includes('{wrongAnswer2}')) {
                const a = variableValues['a'] || 1;
                const b = variableValues['b'] || 0;
                const c = variableValues['c'] || 0;

                // Different wrong approach - subtract instead of add
                const wrongAnswer = (c + b) / a;
                processedContent = processedContent.replace('{wrongAnswer2}', wrongAnswer.toString());
              }

              if (answer.content.includes('{wrongAnswer3}')) {
                const a = variableValues['a'] || 1;
                const b = variableValues['b'] || 0;
                const c = variableValues['c'] || 0;

                // Another wrong approach - invert the operation
                const wrongAnswer = (b - c) / a;
                processedContent = processedContent.replace('{wrongAnswer3}', Math.abs(wrongAnswer).toString());
              }
            }

            // Replace any remaining variables in content and explanation
            for (const [varName, value] of Object.entries(variableValues)) {
              processedContent = processedContent.replace(
                new RegExp(`\\{${varName}\\}`, 'g'),
                value.toString()
              );

              processedExplanation = processedExplanation.replace(
                new RegExp(`\\{${varName}\\}`, 'g'),
                value.toString()
              );
            }
          }

          return {
            ...answer,
            content: processedContent,
            explanation: processedExplanation
          };
        });

        return {
          ...questionData,
          content: processedContent,
          answers: processedAnswers,
          variables: variableValues
        };
      }));

      res.json(randomizedQuestions);
    } catch (error) {
      console.error("Quiz questions fetch error:", error);
      res.status(500).json({ message: "Error fetching quiz questions" });
    }
  });

  // ChiquiTest endpoints
  apiRouter.get("/chiquitest/questions/:categoryId", async (req: Request, res: Response) => {
    let userId = req.session.userId;
    if (!userId) return res.status(401).json({ message: "No autenticado" });

    // Allow parents or admins to query other users' questions
    const targetUserId = req.query.user_id ? parseInt(req.query.user_id as string) : null;
    if (targetUserId && targetUserId !== userId) {
      const currentUser = await storage.getUser(userId);
      if (currentUser?.role === 'admin') {
        userId = targetUserId;
      } else if (currentUser?.role === 'parent') {
        const child = await storage.getChildByParentId(userId);
        if (child && child.id === targetUserId) {
          userId = targetUserId;
        } else {
          return res.status(403).json({ message: "No tienes permiso para ver estas preguntas" });
        }
      } else {
        return res.status(403).json({ message: "No tienes permiso para realizar esta acción" });
      }
    }

    try {
      const categoryId = parseInt(req.params.categoryId);
      const questions = await storage.getChiquiQuestions(userId, categoryId);
      res.json(questions);
    } catch (error) {
      console.error("Error fetching chiquitest questions:", error);
      res.status(500).json({ message: "Error al obtener preguntas del Repasito" });
    }
  });

  apiRouter.post("/chiquitest/result", async (req: Request, res: Response) => {
    const userId = req.session.userId;
    if (!userId) return res.status(401).json({ message: "No autenticado" });
    try {
      const { categoryId, score, answers } = req.body;
      await storage.saveChiquiResult(userId, categoryId, score, answers || []);
      storage.recordDailyActivity(userId).catch((e) => console.error("Streak update error (chiqui):", e));
      res.json({ message: "Resultado guardado correctamente" });
    } catch (error) {
      console.error("Error saving chiquitest result:", error);
      res.status(500).json({ message: "Error al guardar resultado del Repasito" });
    }
  });

  apiRouter.get("/chiquitest/results", async (req: Request, res: Response) => {
    let userId = req.session.userId;
    if (!userId) return res.status(401).json({ message: "No autenticado" });

    // Allow parents or admins to query other users' results
    const targetUserId = req.query.user_id ? parseInt(req.query.user_id as string) : null;
    if (targetUserId && targetUserId !== userId) {
      const currentUser = await storage.getUser(userId);
      if (currentUser?.role === 'admin') {
        userId = targetUserId;
      } else if (currentUser?.role === 'parent') {
        const child = await storage.getChildByParentId(userId);
        if (child && child.id === targetUserId) {
          userId = targetUserId;
        } else {
          return res.status(403).json({ message: "No tienes permiso para ver estos resultados" });
        }
      } else {
        return res.status(403).json({ message: "No tienes permiso para realizar esta acción" });
      }
    }

    try {
      const results = await storage.getChiquiResults(userId);
      res.json(results);
    } catch (error) {
      console.error("Error fetching chiquitest results:", error);
      res.status(500).json({ message: "Error al obtener resultados del Repasito" });
    }
  });

  apiRouter.get("/chiquitest/history", async (req: Request, res: Response) => {
    let userId = req.session.userId;
    if (!userId) return res.status(401).json({ message: "No autenticado" });

    const targetUserId = req.query.user_id ? parseInt(req.query.user_id as string) : null;
    if (targetUserId && targetUserId !== userId) {
      const currentUser = await storage.getUser(userId);
      if (currentUser?.role === 'admin') {
        userId = targetUserId;
      } else if (currentUser?.role === 'parent') {
        const child = await storage.getChildByParentId(userId);
        if (child && child.id === targetUserId) {
          userId = targetUserId;
        } else {
          return res.status(403).json({ message: "No tienes permiso para ver este historial" });
        }
      } else {
        return res.status(403).json({ message: "No tienes permiso para realizar esta acción" });
      }
    }

    try {
      const categoryId = req.query.category_id ? parseInt(req.query.category_id as string) : undefined;
      const history = await storage.getChiquiHistory(userId, categoryId);
      res.json(history);
    } catch (error) {
      console.error("Error fetching chiquitest history:", error);
      res.status(500).json({ message: "Error al obtener historial del Repasito" });
    }
  });

  apiRouter.get("/parent/child/chiquitest/results", async (req: Request, res: Response) => {
    const userId = req.session.userId;
    if (!userId) return res.status(401).json({ message: "No autenticado" });
    try {
      // Find parent record to get childId
      const parentRecord = await storage.getChildByParentId(userId);
      if (!parentRecord) return res.status(404).json({ message: "Hijo no encontrado" });

      const results = await storage.getChiquiResults(parentRecord.id);
      res.json(results);
    } catch (error) {
      console.error("Error fetching child chiquitest results:", error);
      res.status(500).json({ message: "Error al obtener resultados del Repasito del hijo" });
    }
  });

  // Student progress endpoints
  apiRouter.get("/progress", async (req: Request, res: Response) => {
    const userId = req.session.userId;
    const targetUserId = req.query.user_id ? parseInt(req.query.user_id as string) : userId;

    if (!userId) {
      return res.status(401).json({ message: "Authentication required" });
    }

    try {
      // Security Check if requesting another user's progress
      if (targetUserId !== userId) {
        const user = await storage.getUser(userId);
        if (user?.role === 'parent') {
          // Verify child relationship
          const parentChild = await storage.getChildByParentId(userId);
          if (!parentChild || parentChild.id !== targetUserId) {
            return res.status(403).json({ message: "Not authorized to view this student's progress" });
          }
        } else if (user?.role === 'teacher') {
          const allowed = await canTeacherManageStudent(userId, targetUserId!);
          if (!allowed) {
            return res.status(403).json({ message: "Not authorized to view this student's progress" });
          }
        } else if (user?.role !== 'admin') {
          return res.status(403).json({ message: "Not authorized" });
        }
      }

      const progress = await storage.getStudentProgress(targetUserId!);

      // Enrich progress data with quiz information
      const enrichedProgress = await Promise.all(progress.map(async (p) => {
        const quiz = await storage.getQuiz(p.quizId);
        return {
          ...p,
          quiz
        };
      }));

      res.json(enrichedProgress);
    } catch (error) {
      console.error("Progress fetch error:", error);
      res.status(500).json({ message: "Error fetching student progress" });
    }
  });

  apiRouter.get("/progress/:quizId", async (req: Request, res: Response) => {
    const userId = req.session.userId;
    const quizId = parseInt(req.params.quizId);

    if (!userId) {
      return res.status(401).json({ message: "Authentication required" });
    }

    if (isNaN(quizId)) {
      return res.status(400).json({ message: "Invalid quiz ID" });
    }

    try {
      const progress = await storage.getStudentProgressByQuiz(userId, quizId);

      if (!progress) {
        return res.json(null); // No progress yet
      }

      const answers = await storage.getStudentAnswersByProgress(progress.id);

      res.json({
        ...progress,
        answers
      });
    } catch (error) {
      console.error("Quiz progress fetch error:", error);
      res.status(500).json({ message: "Error fetching quiz progress" });
    }
  });

  //deep seek mejora active-quiz:
  apiRouter.post("/progress", async (req: Request, res: Response) => {
    const userId = req.session.userId;

    if (!userId) {
      return res.status(401).json({ message: "Authentication required" });
    }

    // Admin Mode: Ignore progress saving
    if (userId === 1) {
      return res.json({
        id: -1,
        userId: 1,
        quizId: req.body.quizId,
        status: 'in_progress',
        completedQuestions: 0,
        timeSpent: 0
      });
    }

    try {
      // Validar datos con Zod (completedAt es tipo Date)
      const progressData = insertStudentProgressSchema.parse({
        ...req.body,
        userId,
      });

      const mode = req.body.mode || 'standard';

      // Verificar progreso existente
      const existingProgress = await storage.getStudentProgressByQuiz(
        userId,
        progressData.quizId
      );

      // Convertir Date a string solo si existe
      const progressForStorage = {
        ...progressData,
        completedAt: progressData.completedAt
          ? progressData.completedAt.toISOString()
          : undefined,
        mode, // Add mode to storage object
      };

      if (existingProgress) {
        // Actualizar progreso existente
        const updatedProgress = await storage.updateStudentProgress(
          existingProgress.id,
          progressForStorage
        );

        // Si se completó (y no estaba completo antes), guardar en quizSubmissions y dar crédito
        if (progressForStorage.status === 'completed' && existingProgress.status !== 'completed') {
          storage.recordDailyActivity(userId).catch((e) => console.error("Streak update error (quiz update):", e));
          // PASO 1: Si el cliente envía finalAnswers, hacer upsert antes de recalcular
          // Esto previene el race condition donde la última respuesta aún no llegó al servidor
          const clientFinalAnswers = Array.isArray(req.body.finalAnswers) ? req.body.finalAnswers : null;
          if (clientFinalAnswers && clientFinalAnswers.length > 0) {
            for (const ans of clientFinalAnswers) {
              if (ans.questionId && ans.progressId === existingProgress.id) {
                await storage.createStudentAnswer({
                  progressId: existingProgress.id,
                  questionId: ans.questionId,
                  answerId: ans.answerId ?? null,
                  isCorrect: ans.isCorrect ?? null,
                  timeSpent: ans.timeSpent ?? 0,
                });
              }
            }
          }

          // PASO 2: FUENTE DE VERDAD: recalcular score desde las respuestas reales en DB
          // (previene discrepancias por estado local desincronizado en el cliente)
          const dbAnswers = await storage.getStudentAnswersByProgress(existingProgress.id);
          const dbQuestions = await storage.getQuestionsByQuiz(progressData.quizId);
          const totalQuestionsInDB = dbQuestions.length;
          const correctAnswersInDB = dbAnswers.filter(a => a.isCorrect === true).length;
          const authoritative_score = totalQuestionsInDB > 0
            ? Number(Math.min((correctAnswersInDB / totalQuestionsInDB) * 10, 10).toFixed(1))
            : (progressData.score || 0);

          // Re-save with the authoritative score if it differs from the client-sent score
          if (authoritative_score !== progressForStorage.score) {
            progressForStorage.score = authoritative_score;
            await storage.updateStudentProgress(existingProgress.id, { score: authoritative_score });
          }

          await storage.saveQuizSubmission({
            userId: userId,
            quizId: progressData.quizId,
            score: authoritative_score,
            progressId: existingProgress.id
          });

          // Calculate credits based on score and mode
          let creditsEarned = 0;
          const score = authoritative_score;

          if (mode === 'mini') {
            if (score > 8) creditsEarned = 2;
          } else {
            // Standard
            if (score >= 9) creditsEarned = 3;
            else if (score >= 8) creditsEarned = 2;
            else if (score >= 7) creditsEarned = 1;
          }

          // Check for "All Tasks Completed" bonus
          const assignedQuizzes = await storage.getQuizzesByUserId(userId);
          const userProgress = await storage.getStudentProgress(userId);

          // Check if there are any quizzes that are NOT completed
          // We just updated the current quiz to completed, so it should be reflected in userProgress if we re-fetched, 
          // but userProgress here is from the *start* of the request (if we fetched it). 
          // Actually we didn't fetch all progress, only specific progress.
          // So we need to fetch all progress now to be sure.
          const allUserProgress = await storage.getStudentProgress(userId);

          const hasPendingTasks = assignedQuizzes.some(q => {
            const p = allUserProgress.find(prog => prog.quizId === q.id);
            return !p || p.status !== 'completed';
          });

          if (!hasPendingTasks) {
            creditsEarned += 5;
          }

          if (creditsEarned > 0) {
            const user = await storage.getUser(userId);
            if (user) {
              await storage.updateUserHintCredits(userId, user.hintCredits + creditsEarned);
            }
          }

          // Trigger AI evaluation if direct input mode
          if (existingProgress.responseMode === 'direct_input') {
            evaluateProgressDirectAnswers(existingProgress.id, storage).catch(err =>
              console.error("Error al disparar evaluación por IA:", err)
            );
          }
        }

        return res.json(updatedProgress);
      }

      // Crear nuevo progreso
      const newProgress = await storage.createStudentProgress(progressData);

      // Si se completó, guardar en quizSubmissions y dar crédito
      if (progressForStorage.status === 'completed') {
        storage.recordDailyActivity(userId).catch((e) => console.error("Streak update error (quiz create):", e));
        // PASO 1: Si el cliente envía finalAnswers, hacer upsert antes de recalcular
        const clientFinalAnswers2 = Array.isArray(req.body.finalAnswers) ? req.body.finalAnswers : null;
        if (clientFinalAnswers2 && clientFinalAnswers2.length > 0) {
          for (const ans of clientFinalAnswers2) {
            if (ans.questionId && ans.progressId === newProgress.id) {
              await storage.createStudentAnswer({
                progressId: newProgress.id,
                questionId: ans.questionId,
                answerId: ans.answerId ?? null,
                isCorrect: ans.isCorrect ?? null,
                timeSpent: ans.timeSpent ?? 0,
              });
            }
          }
        }

        // PASO 2: FUENTE DE VERDAD: recalcular score desde las respuestas reales en DB
        const dbAnswers2 = await storage.getStudentAnswersByProgress(newProgress.id);
        const dbQuestions2 = await storage.getQuestionsByQuiz(progressData.quizId);
        const totalQuestionsInDB2 = dbQuestions2.length;
        const correctAnswersInDB2 = dbAnswers2.filter(a => a.isCorrect === true).length;
        const authoritative_score2 = totalQuestionsInDB2 > 0
          ? Number(Math.min((correctAnswersInDB2 / totalQuestionsInDB2) * 10, 10).toFixed(1))
          : (progressData.score || 0);

        // Re-save with the authoritative score if it differs
        if (authoritative_score2 !== progressData.score) {
          await storage.updateStudentProgress(newProgress.id, { score: authoritative_score2 });
        }

        await storage.saveQuizSubmission({
          userId: userId,
          quizId: progressData.quizId,
          score: authoritative_score2,
          progressId: newProgress.id
        });

        // Calculate credits based on score and mode
        let creditsEarned = 0;
        const score = authoritative_score2;

        if (mode === 'mini') {
          if (score > 8) creditsEarned = 2;
        } else {
          // Standard
          if (score >= 9) creditsEarned = 3;
          else if (score >= 8) creditsEarned = 2;
          else if (score >= 7) creditsEarned = 1;
        }

        // Check for "All Tasks Completed" bonus
        const assignedQuizzes = await storage.getQuizzesByUserId(userId);
        const allUserProgress = await storage.getStudentProgress(userId);

        const hasPendingTasks = assignedQuizzes.some(q => {
          const p = allUserProgress.find(prog => prog.quizId === q.id);
          return !p || p.status !== 'completed';
        });

        if (!hasPendingTasks) {
          creditsEarned += 5;
        }

        if (creditsEarned > 0) {
          const user = await storage.getUser(userId);
          if (user) {
            await storage.updateUserHintCredits(userId, user.hintCredits + creditsEarned);
          }
        }

        // Trigger AI evaluation if direct input mode
        if (newProgress.responseMode === 'direct_input') {
          evaluateProgressDirectAnswers(newProgress.id, storage).catch(err =>
            console.error("Error al disparar evaluación por IA:", err)
          );
        }
      }

      res.status(201).json(newProgress);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({
          message: "Invalid progress data",
          errors: error.errors,
        });
      }

      console.error("Progress creation error:", error);
      res.status(500).json({
        message: "Error creating/updating progress",
        error: error instanceof Error ? error.message : String(error),
      });
    }
  });

  // Delete progress (Reset)
  apiRouter.delete("/progress/:id", requireAdmin, async (req: Request, res: Response) => {
    const progressId = parseInt(req.params.id);
    if (isNaN(progressId)) {
      return res.status(400).json({ message: "Invalid progress ID" });
    }

    try {
      await storage.deleteStudentProgress(progressId);
      res.status(204).end();
    } catch (error) {
      console.error("Error deleting progress:", error);
      res.status(500).json({ message: "Error deleting progress" });
    }
  });



  // Eliminar asignación de cuestionario (Eliminar definitivamente)
  apiRouter.delete("/admin/assignments", requireAdmin, async (req, res) => {
    const { userId, quizId } = req.body;

    if (!userId || !quizId) {
      return res.status(400).json({ message: "UserId and QuizId are required" });
    }

    try {
      // Primero eliminar el progreso si existe
      const progress = await storage.getStudentProgressByQuiz(userId, quizId);
      if (progress) {
        await storage.deleteStudentProgress(progress.id);
      }

      // Luego eliminar la asignación
      await storage.removeQuizFromUser(userId, quizId);

      res.status(204).end();
    } catch (err) {
      console.error("Error removing assignment:", err);
      res.status(500).json({ message: "Error removing assignment" });
    }
  });

  // Eliminar cuestionario de un usuario (asignación + progreso) desde admin Usuarios
  // El frontend llama a DELETE /api/admin/users/quizzes con body { userId, quizId }
  apiRouter.delete("/admin/users/quizzes", requireAdmin, async (req, res) => {
    const { userId, quizId } = req.body;

    if (!userId || !quizId) {
      return res.status(400).json({ message: "userId y quizId son requeridos" });
    }

    const uid = parseInt(String(userId));
    const qid = parseInt(String(quizId));

    if (isNaN(uid) || isNaN(qid)) {
      return res.status(400).json({ message: "userId y quizId deben ser números válidos" });
    }

    try {
      // 1. Eliminar progreso si existe (incluye student_answers en cascada via deleteStudentProgress)
      const progress = await storage.getStudentProgressByQuiz(uid, qid);
      if (progress) {
        await storage.deleteStudentProgress(progress.id);
      }

      // 2. Eliminar asignación de user_quizzes (si fue asignado por admin)
      await storage.removeQuizFromUser(uid, qid);

      res.status(204).end();
    } catch (err) {
      console.error("Error eliminando cuestionario de usuario:", err);
      res.status(500).json({ message: "Error al eliminar el cuestionario del usuario" });
    }
  });

  // Eliminar TODA la actividad completada del usuario (bulk)
  apiRouter.delete("/admin/users/:userId/progress/completed", requireAdmin, async (req: Request, res: Response) => {
    const uid = parseInt(req.params.userId);
    if (isNaN(uid)) return res.status(400).json({ message: "userId inválido" });

    try {
      // Get all completed progress records for this user
      const allProgress = await storage.getStudentProgress(uid);
      const completed = allProgress.filter(p => p.status === "completed");

      for (const p of completed) {
        // deleteStudentProgress borra student_answers en cascada + el progreso
        await storage.deleteStudentProgress(p.id);
        // También limpiar quiz_submissions si existe
        await storage.deleteSubmissionByProgressId(p.id).catch(() => { });
      }

      console.log(`[BulkDelete] Eliminated ${completed.length} completed progress records for user ${uid}`);
      res.json({ deleted: completed.length });
    } catch (err) {
      console.error("Error en bulk delete completed:", err);
      res.status(500).json({ message: "Error al eliminar el progreso completado" });
    }
  });

  // Eliminar TODAS las asignaciones pendientes/en-curso del usuario (bulk)
  apiRouter.delete("/admin/users/:userId/progress/pending", requireAdmin, async (req: Request, res: Response) => {
    const uid = parseInt(req.params.userId);
    if (isNaN(uid)) return res.status(400).json({ message: "userId inválido" });

    try {
      // Get all non-completed progress (in_progress) and delete them
      const allProgress = await storage.getStudentProgress(uid);
      const notCompleted = allProgress.filter(p => p.status !== "completed");

      for (const p of notCompleted) {
        await storage.deleteStudentProgress(p.id);
        await storage.deleteSubmissionByProgressId(p.id).catch(() => { });
      }

      // Also remove ALL user_quizzes assignments for this user
      // (both started and never-started pending assignments)
      await db.delete(userQuizzes).where(eq(userQuizzes.userId, uid));

      console.log(`[BulkDelete] Eliminated ${notCompleted.length} in-progress records + all pending assignments for user ${uid}`);
      res.json({ deleted: notCompleted.length });
    } catch (err) {
      console.error("Error en bulk delete pending:", err);
      res.status(500).json({ message: "Error al eliminar las asignaciones pendientes" });
    }
  });



  // fin deep seek mejora active-quiz

  // DeepSeek API proxy endpoint (Exclusivo Premium / Admin / Docente)
  apiRouter.post("/explain-answer", async (req: Request, res: Response) => {
    const userId = req.session.userId;
    if (!userId) {
      return res.status(401).json({ message: "Inicia sesión para acceder a las explicaciones", isPremiumRequired: true });
    }

    try {
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ message: "Usuario no encontrado" });
      }

      const freshUser = await ensureFreshSubscriptionStatus(user);
      const effective = await resolveEffectivePremium(freshUser);
      const isPremium = effective.isPremium;
      if (!isPremium) {
        return res.status(403).json({
          message: "Las explicaciones detalladas son exclusivas para usuarios con suscripción Premium activa",
          isPremiumRequired: true
        });
      }

      const { questionId, question, correctAnswer, quizTitle } = req.body;

      if (!question || !correctAnswer || !quizTitle) {
        return res.status(400).json({ message: "Missing required fields" });
      }

      // 1. Check if explanation already exists in DB (if questionId provided)
      if (questionId) {
        const existingQuestion = await storage.getQuestion(questionId);
        if (existingQuestion && existingQuestion.explanation) {
          console.log(`Returning cached explanation for question ${questionId}`);
          return res.json({ content: existingQuestion.explanation });
        }
      }

      const prompt = `Eres un tutor experto en ${quizTitle}. Resuelve este problema paso a paso:

**Contexto del Cuestionario:** ${quizTitle}
**Problema:** ${question.replace(/¡/g, '')}
**Respuesta Correcta:** ${correctAnswer.replace(/¡/g, '')}

Instrucciones:
1. Usa métodos específicos de ${quizTitle}
2. Muestra máximo 6 pasos numerados
3. Usa notación LaTeX (¡...¡) para matemáticas inline y (¡¡...¡¡) para bloque. NO uses $ o $$.
4. IMPORTANTE: No uses nunca los signos de exclamación '¡' ni '!' para puntuación de texto. Solo usa '¡' como delimitador de fórmulas.
5. Comienza directamente con la solución, no escribas "Solución", simplemente inicia con los pasos correspondientes
6. Cuando escribas algo como:  a = x y b = y No olvides usar Latex dos veces, una para a = x y otra para b = y, de modo que la "y" de la conjunción queda por fuera del Latex
7. No uses ninguna palabra en inglés nunca, asegúrate de escribir las palabras correspondientes y adecuadas en español

Ejemplo de formato:
1. Identificamos: ¡x^2 + bx + c! (problema de ${quizTitle})
2. Aplicamos: ¡fórmula!
3. Resolvemos: ¡operación!`;

      const apiKey = process.env.DEEPSEEK_API_KEY || process.env.VITE_DEEPSEEK_API_KEY;

      if (!apiKey) {
        console.error("DeepSeek API key not found in environment variables");
        return res.status(500).json({ message: "Server configuration error" });
      }

      const response = await fetch('https://api.deepseek.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'deepseek-chat',
          messages: [{ role: 'user', content: prompt }],
          temperature: 0.3,
          max_tokens: 500,
        }),
      });

      if (!response.ok) {
        const errorData = await response.text();
        console.error(`DeepSeek API error: ${response.status} ${response.statusText}`, errorData);
        throw new Error(`DeepSeek API error: ${response.status}`);
      }

      const data = await response.json();

      if (!data.choices?.[0]?.message?.content) {
        throw new Error('La API no devolvió contenido');
      }

      let generatedExplanation = data.choices[0].message.content;

      // Post-process to enforce symmetric delimiters ¡...¡
      // Fix block math: ¡¡...!! -> ¡¡...¡¡
      generatedExplanation = generatedExplanation.replace(/¡¡([\s\S]*?)!!/g, '¡¡$1¡¡');
      // Fix inline math: ¡...! -> ¡...¡
      generatedExplanation = generatedExplanation.replace(/¡([^¡]+?)!/g, '¡$1¡');
      // Fix mixed or dollar signs if any: $...$ -> ¡...¡ (basic fallback)
      generatedExplanation = generatedExplanation.replace(/\$([^$]+?)\$/g, '¡$1¡');

      // 2. Save explanation to DB (if questionId provided)
      if (questionId) {
        try {
          await storage.updateQuestionExplanation(questionId, generatedExplanation);
          console.log(`Cached explanation for question ${questionId}`);
        } catch (dbError) {
          console.error("Error caching explanation:", dbError);
          // Continue execution, don't fail the request if caching fails
        }
      }

      res.json({ content: generatedExplanation });
    } catch (error) {
      console.error("Error generating explanation:", error);
      res.status(500).json({ message: "Error generating explanation" });
    }
  });

  // Contextual AI Tutor follow-up chat inside ExplanationModal (max 3 follow-up turns)
  apiRouter.post("/tutor/followup", async (req: Request, res: Response) => {
    const userId = req.session.userId;
    if (!userId) {
      return res.status(401).json({ message: "Inicia sesión para conversar con el Tutor IA", isPremiumRequired: true });
    }

    try {
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ message: "Usuario no encontrado" });
      }

      const freshUser = await ensureFreshSubscriptionStatus(user);
      const effective = await resolveEffectivePremium(freshUser);
      const isPremium = effective.isPremium;
      if (!isPremium) {
        return res.status(403).json({
          message: "El Tutor IA contextual es exclusivo para usuarios con suscripción Premium activa.",
          isPremiumRequired: true,
        });
      }

      const {
        question,
        correctAnswer,
        studentAnswer,
        isCorrect,
        baseExplanation,
        quizTitle,
        history,
        userMessage,
      } = req.body as {
        question?: string;
        correctAnswer?: string;
        studentAnswer?: string | null;
        isCorrect?: boolean;
        baseExplanation?: string | null;
        quizTitle?: string;
        history?: Array<{ role: "user" | "assistant"; content: string }>;
        userMessage?: string;
      };

      const trimmedMsg = (userMessage || "").trim();
      if (!question || !correctAnswer || !trimmedMsg) {
        return res.status(400).json({ message: "Faltan datos requeridos para el Tutor IA." });
      }
      if (trimmedMsg.length > 500) {
        return res.status(400).json({ message: "La pregunta es demasiado larga (máximo 500 caracteres)." });
      }

      const safeHistory = Array.isArray(history) ? history.slice(-6) : [];
      const priorUserTurns = safeHistory.filter((m) => m?.role === "user").length;
      if (priorUserTurns >= 3) {
        return res.status(400).json({ message: "Ya alcanzaste el límite de 3 repreguntas para este ejercicio." });
      }

      const apiKey = process.env.DEEPSEEK_API_KEY || process.env.VITE_DEEPSEEK_API_KEY;
      if (!apiKey) {
        console.error("DeepSeek API key not found in environment variables");
        return res.status(500).json({ message: "Server configuration error" });
      }

      const systemPrompt = `Eres el Tutor IA de AlanMath, amable, claro y directo, experto en ${quizTitle || "Matemáticas e Ingeniería"}.
Tu objetivo es ayudar al estudiante a comprender exactamente este ejercicio específico:

- **Problema:** ${String(question).replace(/¡/g, "")}
- **Respuesta Correcta:** ${String(correctAnswer).replace(/¡/g, "")}
- **Respuesta del Estudiante:** ${studentAnswer ? String(studentAnswer).replace(/¡/g, "") : "No respondida"} (${isCorrect ? "Correcta" : "Incorrecta"})
- **Explicación base ya mostrada:** ${baseExplanation ? String(baseExplanation).slice(0, 1200) : "No disponible"}

REGLAS ESTRICTAS:
1. Responde siempre en español, de forma concisa y pedagógica (máximo 180 palabras).
2. Si el estudiante pregunta por qué falló su respuesta, identifica el error algebraico o conceptual más probable detrás de "${studentAnswer ? String(studentAnswer).replace(/¡/g, "") : "su opción"}" y compáralo con el camino correcto.
3. Si pide una explicación más fácil, usa una analogía o pasos más simples.
4. Si pide un ejemplo parecido, propón uno corto con su respuesta final.
5. Usa notación LaTeX con delimitadores simétricos ¡...¡ para fórmulas inline y ¡¡...¡¡ para bloques. NUNCA uses $ ni $$, y NUNCA uses '¡' ni '!' como signos de exclamación en texto.`;

      const messages: Array<{ role: "system" | "user" | "assistant"; content: string }> = [
        { role: "system", content: systemPrompt },
      ];
      for (const m of safeHistory) {
        if ((m?.role === "user" || m?.role === "assistant") && typeof m.content === "string" && m.content.trim()) {
          messages.push({ role: m.role, content: m.content.trim().slice(0, 800) });
        }
      }
      messages.push({ role: "user", content: trimmedMsg });

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 20000);
      let aiRes: globalThis.Response;
      try {
        aiRes = await fetch("https://api.deepseek.com/v1/chat/completions", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: "deepseek-chat",
            messages,
            temperature: 0.35,
            max_tokens: 450,
          }),
          signal: controller.signal,
        });
      } finally {
        clearTimeout(timeoutId);
      }

      if (!aiRes.ok) {
        const errText = await aiRes.text().catch(() => "");
        console.error(`DeepSeek tutor error: ${aiRes.status}`, errText);
        throw new Error(`DeepSeek API error: ${aiRes.status}`);
      }

      const data = await aiRes.json();
      let reply: string = data?.choices?.[0]?.message?.content || "";
      if (!reply) {
        throw new Error("La API no devolvió contenido");
      }

      // Enforce symmetric ¡...¡ / ¡¡...¡¡ delimiters
      reply = reply.replace(/¡¡([\s\S]*?)!!/g, "¡¡$1¡¡");
      reply = reply.replace(/\$\$([\s\S]*?)\$\$/g, "¡¡$1¡¡");
      reply = reply.replace(/¡([^¡]+?)!/g, "¡$1¡");
      reply = reply.replace(/\$([^$]+?)\$/g, "¡$1¡");

      res.json({ reply });
    } catch (error) {
      console.error("Error in /api/tutor/followup:", error);
      res.status(500).json({ message: "No se pudo obtener respuesta del Tutor IA. Intenta de nuevo." });
    }
  });

  // Hint System Endpoint
  apiRouter.post("/hints/request", async (req: Request, res: Response) => {
    // console.error("DEBUG: Received hint request:", JSON.stringify(req.body));
    const userId = req.session.userId;
    const { questionId, hintType, hintIndex, progressId } = req.body;

    // if (!userId) return res.status(401).json({ message: "Authentication required" });
    if (!questionId || !hintType || !hintIndex) return res.status(400).json({ message: "Missing required fields" });

    try {
      // 1. Check if question belongs to a public quiz
      const question = await storage.getQuestion(questionId);
      if (!question) return res.status(404).json({ message: "Question not found" });

      // const publicQuizIds = [278, 279, 280]; // Removed to use global variable
      const isPublicQuiz = publicQuizIds.includes(question.quizId) || surveyPublicQuizIds.includes(question.quizId);

      if (!userId && !isPublicQuiz) {
        return res.status(401).json({ message: "Authentication required" });
      }

      // If public quiz and no user, skip credit check and tracking
      if (isPublicQuiz && !userId) {
        let hintContent = '';
        let hintField: 'hint1' | 'hint2' | 'hint3' | null = null;

        if (hintIndex === 1) hintField = 'hint1';
        else if (hintIndex === 2) hintField = 'hint2';
        else if (hintIndex === 3) hintField = 'hint3';

        if (!hintField) return res.status(400).json({ message: "Invalid hint index" });

        const isGenericHint = question[hintField] && (question[hintField] as string).includes("Lee atentamente el enunciado");

        if (question[hintField] && !isGenericHint) {
          hintContent = question[hintField] as string;
        } else {
          // Generate with DeepSeek (Copying logic from below)
          // Note: We might want to refactor this into a helper function to avoid duplication
          // For now, I'll just duplicate the generation logic or rely on the existing flow if I can structure it right.
          // Let's restructure to reuse the generation logic below.
        }

        // Actually, let's just let it fall through to the generation logic
        // We just need to bypass the user/credit checks.
      }

      let user: any = null;
      if (userId) {
        user = await storage.getUser(userId);
        if (!user) return res.status(404).json({ message: "User not found" });
      }

      // Check if hint already unlocked (only for logged in users)
      let isAlreadyUnlocked = false;
      let studentAnswer: any = null;

      if (userId && progressId) {
        studentAnswer = (await storage.getStudentAnswersByProgress(progressId)).find(a => a.questionId === questionId);

        if (!studentAnswer) {
          // console.log("Creating new student answer for hint request...");
          studentAnswer = await storage.createStudentAnswer({
            progressId,
            questionId,
            answerId: null,
            isCorrect: null,
            hintsUsed: 0,
            variables: {}
          });
        }
        isAlreadyUnlocked = studentAnswer.hintsUsed >= hintIndex;
      }

      // 1. Check Credits (only if not unlocked and not public/guest)
      const cost = hintType === 'super' ? 2 : 1;
      if (userId && !isAlreadyUnlocked && user.hintCredits < cost) {
        return res.status(403).json({ message: "No tienes suficientes créditos para pedir más pistas. ¡Te invitamos a ganar créditos completando cuestionarios o entrenamientos!", currentCredits: user.hintCredits });
      }

      // 2. Check Cache
      // Question already fetched above

      let hintContent = '';
      let hintField: 'hint1' | 'hint2' | 'hint3' | null = null;

      if (hintIndex === 1) hintField = 'hint1';
      else if (hintIndex === 2) hintField = 'hint2';
      else if (hintIndex === 3) hintField = 'hint3';

      if (!hintField) return res.status(400).json({ message: "Invalid hint index" });

      // Check if hint exists and is NOT a generic placeholder
      const isGenericHint = question[hintField] && (question[hintField] as string).includes("Lee atentamente el enunciado");

      if (question[hintField] && !isGenericHint) {
        hintContent = question[hintField] as string;
      } else {
        // Generate with DeepSeek
        console.log(`Generating ${hintField} for question ${questionId} using DeepSeek...`);
        const quiz = await storage.getQuiz(question.quizId);
        const answers = await storage.getAnswersByQuestion(questionId);
        const correctAnswer = answers.find(a => a.isCorrect)?.content || "No especificada";

        const prompt = `Eres un tutor experto. El estudiante necesita una pista para esta pregunta de ${quiz?.title || 'Matemáticas'}:
        
        Pregunta: ${question.content.replace(/¡/g, '')}
        Respuesta Correcta: ${correctAnswer.replace(/¡/g, '')}
        
        Genera una ${hintType === 'super' ? 'SÚPER PISTA (muy reveladora pero sin dar la respuesta directa)' : 'PISTA (una ayuda sutil para guiar al estudiante)'}.
        La pista debe ser breve (máximo 2 frases) y en Español.
        IMPORTANTE: No uses nunca los signos de exclamación '¡' ni '!' para puntuación de texto. Úsalos ÚNICAMENTE para delimitar fórmulas matemáticas en LaTeX (ejemplo: ¡ x^2 ¡).
        NO des la respuesta final.`;

        const apiKey = process.env.DEEPSEEK_API_KEY || process.env.VITE_DEEPSEEK_API_KEY;
        if (!apiKey) {
          console.error("DeepSeek API key missing in environment variables");
          throw new Error("DeepSeek API key missing");
        }

        const response = await fetch('https://api.deepseek.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model: 'deepseek-chat',
            messages: [{ role: 'user', content: prompt }],
            temperature: 0.4,
            max_tokens: 150,
          }),
        });

        if (!response.ok) {
          const errorText = await response.text();
          console.error("DeepSeek API error:", response.status, errorText);
          throw new Error(`DeepSeek API error: ${response.status}`);
        }

        const data = await response.json();
        hintContent = data.choices?.[0]?.message?.content || "No se pudo generar la pista.";

        console.log(`Generated hint content: ${hintContent}`);

        // Save to DB (Cache)
        await storage.updateQuestionHints(questionId, { [hintField]: hintContent });
      }

      // 5. Deduct Credits & Update Usage (only if not unlocked AND user exists)
      if (userId && user && !isAlreadyUnlocked && studentAnswer) {
        console.log("Updating user hint credits...");
        console.log(`userId: ${userId}, newCredits: ${user.hintCredits - cost}`);
        await storage.updateUserHintCredits(userId, user.hintCredits - cost);

        console.log("Updating hintsUsed in studentAnswer...");
        console.log(`studentAnswerId: ${studentAnswer.id}, hintsUsed: ${hintIndex}`);
        // Update hintsUsed in studentAnswer
        await db.update(studentAnswers)
          .set({ hintsUsed: hintIndex })
          .where(eq(studentAnswers.id, studentAnswer.id));
      }

      console.log("Sending response...");
      res.json({
        content: hintContent,
        remainingCredits: (userId && user && !isAlreadyUnlocked) ? user.hintCredits - cost : (user ? user.hintCredits : null)
      });

    } catch (error) {
      console.error("Hint request error:", error);
      const errorMessage = error instanceof Error ? error.message : "Unknown error";
      res.status(500).json({ message: `Error processing hint request: ${errorMessage}` });
    }
  });

  // Student answers endpoint
  apiRouter.post("/answers", async (req: Request, res: Response) => {
    const userId = req.session.userId;

    if (!userId) {
      return res.status(401).json({ message: "Authentication required" });
    }

    // Admin Mode: Ignore answer saving
    if (userId === 1) {
      return res.json({ message: "Admin answer ignored" });
    }

    try {
      const answerData = insertStudentAnswerSchema.parse(req.body);

      // Verify progress belongs to user
      const progress = await storage.getStudentProgress(userId)
        .then(progresses => progresses.find(p => p.id === answerData.progressId));

      if (!progress) {
        return res.status(403).json({ message: "Not authorized to submit answers for this progress" });
      }

      // Guard: reject answer submissions for already-completed quizzes.
      // This prevents a stale quiz session on another device from corrupting
      // the score after the quiz was properly finished elsewhere.
      if (progress.status === 'completed') {
        console.warn(`[ANSWER GUARD] Rejected late answer for completed progress ${progress.id} (user ${userId})`);
        return res.status(409).json({ message: "Quiz already completed. Answer not saved." });
      }

      const answer = await storage.createStudentAnswer(answerData);

      // Disparar evaluación por IA de forma asíncrona si es una respuesta directa
      if (answer.userResponse && answer.answerId === null) {
        evaluateSingleAnswer(answer, storage).catch(err =>
          console.error("[AI Evaluation] Error en evaluación asíncrona inmediata:", err)
        );
      }

      res.status(201).json(answer);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid answer data", errors: error.errors });
      }
      console.error("Answer creation error:", error);
      res.status(500).json({ message: "Error submitting answer" });
    }
  });

  apiRouter.get("/results/:progressId", async (req: Request, res: Response) => {
    const userId = req.session.userId;
    const progressId = parseInt(req.params.progressId);
    const childId = req.query.user_id ? parseInt(req.query.user_id as string) : null;

    if (!userId) {
      return res.status(401).json({ message: "Authentication required" });
    }

    if (isNaN(progressId)) {
      return res.status(400).json({ message: "Invalid progress ID" });
    }

    // Fetch user to confirm role
    const user = await storage.getUser(userId);
    const userRole = user?.role;

    try {
      let progress;

      console.log(`[DEBUG] /results/${progressId} - User: ${userId}, Role: ${userRole}`);

      if (userRole === "admin") {
        // Admin puede ver cualquier progreso
        console.log(`[DEBUG] Fetching progress ${progressId} for admin`);
        progress = await storage.getStudentProgressById(progressId);
        console.log(`[DEBUG] Progress found:`, progress ? "Yes" : "No");
      } else if (userRole === "teacher") {
        const candidate = await storage.getStudentProgressById(progressId);
        if (!candidate) {
          return res.status(404).json({ message: "Progress not found" });
        }
        if (candidate.userId === userId) {
          progress = candidate;
        } else {
          const allowed = await canTeacherManageStudent(userId, candidate.userId);
          if (!allowed) {
            return res.status(403).json({ message: "Not authorized to view these results" });
          }
          progress = candidate;
        }
      } else if (userRole === "parent" && childId) {
        // Verificar que el childId pertenece al padre autenticado
        const parentChild = await storage.getChildByParentId(userId);
        if (!parentChild || parentChild.id !== childId) {
          return res.status(403).json({ message: "Not authorized to view these results" });
        }

        // Obtener el progreso del hijo
        const childProgresses = await storage.getStudentProgress(childId);
        progress = childProgresses.find((p) => p.id === progressId);
      } else if (userRole === "student" || userRole === "user") {
        // Usuario normal solo puede ver sus propios progresos
        const userProgresses = await storage.getStudentProgress(userId);
        progress = userProgresses.find((p) => p.id === progressId);
      } else {
        return res.status(403).json({ message: "Not authorized to view these results" });
      }

      if (!progress) {
        return res.status(404).json({ message: "Progress not found" });
      }

      let quiz = await storage.getQuiz(progress.quizId);
      if (!quiz) {
        console.warn(`[WARNING] Quiz ID ${progress.quizId} not found in DB for progress ID ${progressId}`);
        quiz = {
          id: progress.quizId,
          title: "Cuestionario eliminado",
          description: "Este cuestionario ya no está disponible",
          categoryId: 1,
          timeLimit: 3600,
          difficulty: "easy",
          totalQuestions: progress.completedQuestions || 10,
          isPublic: false,
          subcategoryId: 0,
          url: null,
          sortOrder: 0,
          isVerified: false,
          isAiGenerated: false,
          createdByUserId: null,
          theoryNotes: null,
          youtubeLink: null,
        };
      }
      const answers = await storage.getStudentAnswersByProgress(progressId);

      // Auto-heal: recalculate the authoritative score from real DB answers and fix
      // progress.score + quizSubmission.score if they are stale/inconsistent.
      // This corrects scores that may have been corrupted by a late answer from
      // a stale quiz session on another device.
      if (progress.status === 'completed' && !isNaN(progress.quizId)) {
        const quizQuestions = await storage.getQuestionsByQuiz(progress.quizId);
        const totalQ = quizQuestions.length;
        if (totalQ > 0) {
          const correctQ = answers.filter(a => a.isCorrect === true).length;
          const healedScore = Number(Math.min((correctQ / totalQ) * 10, 10).toFixed(1));
          if (Math.abs(healedScore - (Number(progress.score) || 0)) > 0.05) {
            console.log(`[SCORE HEAL] progress ${progressId}: stored=${progress.score} → healed=${healedScore} (${correctQ}/${totalQ})`);
            await storage.updateStudentProgress(progressId, { score: healedScore });
            await storage.saveQuizSubmission({
              userId: progress.userId,
              quizId: progress.quizId,
              score: healedScore,
              progressId: progressId
            });
            progress.score = healedScore;
          }
        }
      }

      // Obtener detalles de las preguntas para cada respuesta
      const detailedAnswers = await Promise.all(
        answers.map(async (answer) => {
          let question = await storage.getQuestion(answer.questionId);
          if (!question) {
            console.warn(`[WARNING] Question ID ${answer.questionId} not found in DB for student answer ID ${answer.id} (progressId: ${progressId})`);
            question = {
              id: answer.questionId,
              quizId: progress.quizId,
              content: "Pregunta eliminada o modificada",
              type: "multiple_choice",
              difficulty: 1,
              points: 0,
              variables: null,
              imageUrl: null,
              hint1: null,
              hint2: null,
              hint3: null,
              explanation: null,
            };
          }
          const answerDetails = answer.answerId ? await storage.getAnswer(answer.answerId) : null;

          return {
            ...answer,
            question,
            answerDetails,
          };
        })
      );

      res.json({
        progress,
        quiz,
        answers: detailedAnswers,
      });
    } catch (error) {
      console.error("Results fetch error:", error);
      res.status(500).json({ message: "Error fetching quiz results" });
    }
  });





  apiRouter.get("/admin/categories", requireAdmin, async (req: Request, res: Response) => {
    try {
      const allCategories = await storage.getCategories();
      res.json(allCategories);
    } catch (error) {
      console.error("Error fetching categories:", error);
      res.status(500).json({ message: "Error fetching categories" });
    }
  });
  apiRouter.post("/admin/categories", requireAdmin, async (req: Request, res: Response) => {
    try {
      const categoryData = req.body;
      const newCategory = await storage.createCategory(categoryData);
      res.status(201).json(newCategory);
    } catch (error) {
      console.error("Category creation error:", error);
      res.status(500).json({ message: "Error creating category" });
    }
  });

  apiRouter.put("/admin/categories/:id", requireAdmin, async (req: Request, res: Response) => {
    const categoryId = parseInt(req.params.id);

    if (isNaN(categoryId)) {
      return res.status(400).json({ message: "Invalid category ID" });
    }

    try {
      const categoryData = req.body;
      const category = await storage.updateCategory(categoryId, categoryData);
      res.json(category);
    } catch (error) {
      console.error("Category update error:", error);
      res.status(500).json({ message: "Error updating category" });
    }
  });

  apiRouter.delete("/admin/categories/:id", requireAdmin, async (req: Request, res: Response) => {
    const categoryId = parseInt(req.params.id);

    if (isNaN(categoryId)) {
      return res.status(400).json({ message: "Invalid category ID" });
    }

    try {
      await storage.deleteCategory(categoryId);
      res.status(204).end();
    } catch (error) {
      console.error("Category deletion error:", error);
      res.status(500).json({ message: "Error deleting category" });
    }
  });

  apiRouter.get("/users/:userId/categories", requireAdmin, async (req, res) => {
    const userId = parseInt(req.params.userId);
    //console.log("🧪 userId recibido1:", req.params.userId, "➡️ convertido a:", userId);
    if (isNaN(userId)) {
      return res.status(400).json({ message: "ID de usuario inválido" });
    }

    try {
      const userCats = await db
        .select()
        .from(userCategories)
        .where(eq(userCategories.userId, userId))
        .leftJoin(categories, eq(userCategories.categoryId, categories.id));

      res.json(userCats || []); // Siempre devuelve un array
    } catch (error) {
      console.error("Error:", error);
      res.status(500).json({
        message: "Error al obtener materias",
        details: error instanceof Error ? error.message : String(error)
      });
    }
  });

  apiRouter.put("/users/:userId/categories", requireAdmin, async (req: Request, res: Response) => {
    const userId = parseInt(req.params.userId);
    const { categoryIds, categoryGrades } = req.body;
    //console.log("🧪 userId recibido2:", req.params.userId, "➡️ convertido a:", userId);
    if (isNaN(userId)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }

    if (!Array.isArray(categoryIds)) {
      return res.status(400).json({ message: "categoryIds must be an array" });
    }

    try {
      await storage.updateUserCategories(userId, categoryIds, categoryGrades);
      res.json({ success: true });
    } catch (error) {
      console.error("User categories update error:", error);
      res.status(500).json({ message: "Error updating user categories" });
    }
  });
  //fin deep seek

  //turno chatgpt
  apiRouter.get("/admin/users-with-categories", requireAdmin, async (req, res) => {
    try {
      // Obtener todos los usuarios
      const allUsers = await db.select().from(users);

      // Obtener todas las relaciones usuario-categoría
      const userCats = await db
        .select()
        .from(userCategories)
        .leftJoin(categories, eq(userCategories.categoryId, categories.id));

      // Agrupar categorías por usuario
      const userMap = new Map<number, any[]>();

      for (const uc of userCats) {
        const uid = uc.user_categories.userId;
        const cat = uc.categories;

        if (!userMap.has(uid)) {
          userMap.set(uid, []);
        }

        if (cat) {
          userMap.get(uid)!.push(cat);
        }
      }

      // Combinar usuarios con sus categorías
      const result = allUsers.map(user => ({
        user,
        categories: userMap.get(user.id) || []
      }));

      res.json(result);
    } catch (error) {
      console.error("Error al obtener usuarios con materias:", error);
      res.status(500).json({ message: "Error al obtener usuarios con materias" });
    }
  });

  //fin chatgpt



  // API para gestionar quizzes
  apiRouter.post("/admin/quizzes", requireAdmin, async (req: Request, res: Response) => {
    try {
      const quizData = req.body;
      const newQuiz = await storage.createQuiz(quizData);
      res.status(201).json(newQuiz);
    } catch (error) {
      console.error("Quiz creation error:", error);
      res.status(500).json({ message: "Error creating quiz" });
    }
  });

  apiRouter.put("/admin/quizzes/:id", requireAdmin, async (req: Request, res: Response) => {
    const quizId = parseInt(req.params.id);

    if (isNaN(quizId)) {
      return res.status(400).json({ message: "Invalid quiz ID" });
    }

    try {
      const quizData = req.body;
      const quiz = await storage.updateQuiz(quizId, quizData);
      res.json(quiz);
    } catch (error) {
      console.error("Quiz update error:", error);
      res.status(500).json({ message: "Error updating quiz" });
    }
  });

  apiRouter.delete("/admin/quizzes/:id", requireAdmin, async (req: Request, res: Response) => {
    const quizId = parseInt(req.params.id);

    if (isNaN(quizId)) {
      return res.status(400).json({ message: "Invalid quiz ID" });
    }

    try {
      await storage.deleteQuiz(quizId);
      res.status(204).end();
    } catch (error) {
      console.error("Quiz deletion error:", error);
      res.status(500).json({ message: "Error deleting quiz" });
    }
  });

  apiRouter.patch("/admin/quizzes/reorder", requireAdmin, async (req: Request, res: Response) => {
    try {
      const { orders } = req.body;
      if (!Array.isArray(orders)) {
        return res.status(400).json({ message: "Invalid data format. Expected an array of orders." });
      }
      await storage.reorderQuizzes(orders);
      res.json({ success: true });
    } catch (error) {
      console.error("Quiz reorder error:", error);
      res.status(500).json({ message: "Error reordering quizzes" });
    }
  });

  apiRouter.patch("/admin/subcategories/reorder", requireAdmin, async (req: Request, res: Response) => {
    try {
      const { orders } = req.body;
      if (!Array.isArray(orders)) {
        return res.status(400).json({ message: "Invalid data format. Expected an array of orders." });
      }
      await storage.reorderSubcategories(orders);
      res.json({ success: true });
    } catch (error) {
      console.error("Subcategory reorder error:", error);
      res.status(500).json({ message: "Error reordering subcategories" });
    }
  });

  apiRouter.patch("/admin/categories/reorder", requireAdmin, async (req: Request, res: Response) => {
    try {
      const { orders } = req.body;
      if (!Array.isArray(orders)) {
        return res.status(400).json({ message: "Invalid data format. Expected an array of orders." });
      }
      await storage.reorderCategories(orders);
      res.json({ success: true });
    } catch (error) {
      console.error("Category reorder error:", error);
      res.status(500).json({ message: "Error reordering categories" });
    }
  });

  apiRouter.get("/quizzes/by-subcategory/:subcategoryId", async (req, res) => {
    try {
      const subcategoryId = parseInt(req.params.subcategoryId);
      const list = await storage.getQuizzesBySubcategory(subcategoryId);
      const userId = req.session?.userId;
      if (userId) {
        const actor = await storage.getUser(userId);
        if (actor?.role === "teacher") {
          return res.json(await filterQuizzesForTeacher(userId, list));
        }
      }
      res.json(list);
    } catch (err) {
      console.error("Error fetching quizzes by subcategory:", err);
      res.status(500).json({ message: "Error fetching quizzes" });
    }
  });

  // Eliminar usuario y todos sus datos asociados
  apiRouter.delete("/admin/users/:userId", requireAdmin, async (req, res) => {
    const userId = parseInt(req.params.userId);
    if (isNaN(userId)) return res.status(400).json({ message: "Invalid user ID" });

    // CUENTAS PROTEGIDAS: Evitar eliminación accidental del admin principal y cuenta root
    if (userId === 1 || userId === 2) {
      console.warn(`⛔ Attempted to delete protected user ${userId} via admin panel`);
      return res.status(403).json({ message: "Esta cuenta está protegida y no puede eliminarse." });
    }

    try {
      await storage.deleteUser(userId);
      res.status(204).end();
    } catch (err) {
      console.error("Error deleting user:", err);
      res.status(500).json({ message: "Error deleting user" });
    }
  });

  // Rutas para Calificar (Quiz Submissions)
  apiRouter.post("/admin/backfill-submissions", requireAdmin, async (req, res) => {
    try {
      await storage.backfillQuizSubmissions();
      res.json({ message: "Backfill completed successfully" });
    } catch (error) {
      console.error("Backfill error:", error);
      res.status(500).json({ message: "Error backfilling submissions" });
    }
  });

  apiRouter.get("/admin/quiz-submissions", requireAdmin, async (req, res) => {
    try {
      console.log("Fetching quiz submissions...");
      const submissions = await storage.getAllQuizSubmissions();
      console.log(`Found ${submissions.length} submissions.`);
      res.json(submissions);
    } catch (err) {
      console.error("Error fetching quiz submissions:", err);
      res.status(500).json({ message: "Error fetching quiz submissions" });
    }
  });

  apiRouter.patch("/quiz-submissions/:progressId/reviewed", requireAdmin, async (req, res) => {
    const progressId = parseInt(req.params.progressId);
    if (isNaN(progressId)) return res.status(400).json({ message: "Invalid progress ID" });

    try {
      await storage.markSubmissionAsReviewed(progressId);
      res.json({ success: true });
    } catch (err) {
      console.error("Error marking submission as reviewed:", err);
      res.status(500).json({ message: "Error updating submission" });
    }
  });

  apiRouter.delete("/quiz-submissions/:progressId", requireAdmin, async (req, res) => {
    const progressId = parseInt(req.params.progressId);
    if (isNaN(progressId)) return res.status(400).json({ message: "Invalid progress ID" });

    try {
      await storage.deleteSubmissionByProgressId(progressId);
      res.status(204).end();
    } catch (err) {
      console.error("Error deleting submission:", err);
      res.status(500).json({ message: "Error deleting submission" });
    }
  });

  // Actualizar categorías de usuario
  apiRouter.put("/admin/users/:userId/categories", requireAdmin, async (req, res) => {
    const userId = parseInt(req.params.userId);
    const { categoryIds } = req.body;

    if (isNaN(userId) || !Array.isArray(categoryIds)) {
      return res.status(400).json({ message: "Invalid input" });
    }

    try {
      await storage.updateUserCategories(userId, categoryIds);
      res.json({ success: true });
    } catch (err) {
      console.error("Error updating user categories:", err);
      res.status(500).json({ message: "Error updating user categories" });
    }
  });

  // Eliminar progreso de usuario (admin)
  apiRouter.delete("/admin/progress/:progressId", requireAdmin, async (req, res) => {
    const progressId = parseInt(req.params.progressId);
    if (isNaN(progressId)) return res.status(400).json({ message: "Invalid progress ID" });

    try {
      await storage.deleteStudentProgress(progressId);
      res.status(204).end();
    } catch (err) {
      console.error("Error deleting progress:", err);
      res.status(500).json({ message: "Error deleting progress" });
    }
  });

  // Obtener datos del dashboard de un usuario específico (para admin)
  apiRouter.get("/admin/users/:userId/dashboard", requireAdmin, async (req, res) => {
    const userId = parseInt(req.params.userId);
    if (isNaN(userId)) return res.status(400).json({ message: "Invalid user ID" });

    try {
      const [quizzes, categories] = await Promise.all([
        storage.getQuizzesByUserId(userId),
        storage.getCategoriesByUserId(userId)
      ]);

      res.json({ quizzes, categories });
    } catch (err) {
      console.error("Error fetching user dashboard data:", err);
      res.status(500).json({ message: "Error fetching user dashboard data" });
    }
  });

  apiRouter.patch("/users/:id/credits", requireAdmin, async (req, res) => {
    const userId = parseInt(req.params.id);
    const { credits } = req.body;

    if (isNaN(userId)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }

    if (typeof credits !== 'number') {
      return res.status(400).json({ message: "Credits must be a number" });
    }

    try {
      const updatedUser = await storage.updateUserCredits(userId, credits);
      res.json(updatedUser);
    } catch (error) {
      console.error("Error updating user credits:", error);
      res.status(500).json({ message: "Error updating user credits" });
    }
  });

  // Admin: Send bonus credits to a student with a message
  apiRouter.post("/admin/users/:userId/bonus", requireAdmin, async (req: Request, res: Response) => {
    const targetUserId = parseInt(req.params.userId);
    const { credits, message } = req.body;

    if (isNaN(targetUserId)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }
    if (typeof credits !== 'number' || credits <= 0) {
      return res.status(400).json({ message: "Credits must be a positive number" });
    }
    if (!message || typeof message !== 'string' || !message.trim()) {
      return res.status(400).json({ message: "A bonus message is required" });
    }

    try {
      const targetUser = await storage.getUser(targetUserId);
      if (!targetUser) {
        return res.status(404).json({ message: "User not found" });
      }

      // Store pending bonus in tourStatus (credits are claimed by the student when they click "Recibir premio" in dashboard)
      const currentTourStatus = (targetUser.tourStatus as any) || {};
      const updatedTourStatus = {
        ...currentTourStatus,
        pendingBonus: {
          credits,
          message: message.trim(),
          grantedAt: new Date().toISOString(),
        }
      };

      const updatedUser = await storage.updateUser(targetUserId, {
        tourStatus: updatedTourStatus,
      });

      const { password: _, ...userWithoutPassword } = updatedUser;
      res.json({ success: true, user: userWithoutPassword, creditsPending: credits });
    } catch (error) {
      console.error("Error sending bonus:", error);
      res.status(500).json({ message: "Error sending bonus" });
    }
  });

  apiRouter.patch("/users/:id/report-permission", requireAdmin, async (req, res) => {
    const userId = parseInt(req.params.id);
    const { canReport } = req.body;

    if (isNaN(userId)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }

    if (typeof canReport !== 'boolean') {
      return res.status(400).json({ message: "canReport must be a boolean" });
    }

    try {
      const updatedUser = await storage.updateUser(userId, { canReport });
      res.json(updatedUser);
    } catch (error) {
      console.error("Error updating user report permission:", error);
      res.status(500).json({ message: "Error updating user report permission" });
    }
  });

  apiRouter.patch("/users/:id/ai-permission", requireAdmin, async (req, res) => {
    const userId = parseInt(req.params.id);
    const { canCreateAiQuizzes } = req.body;

    if (isNaN(userId)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }

    if (typeof canCreateAiQuizzes !== 'boolean') {
      return res.status(400).json({ message: "canCreateAiQuizzes must be a boolean" });
    }

    try {
      const updatedUser = await storage.updateUser(userId, { canCreateAiQuizzes });
      res.json(updatedUser);
    } catch (error) {
      console.error("Error updating user AI permission:", error);
      res.status(500).json({ message: "Error updating user AI permission" });
    }
  });

  apiRouter.patch("/users/:id/subscription", requireAdmin, async (req: Request, res: Response) => {
    const userId = parseInt(req.params.id);
    const { subscriptionStatus, subscriptionPlan, subscriptionEndDate } = req.body;

    if (isNaN(userId)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }

    try {
      const isFree = subscriptionStatus !== 'active';
      const updatedUser = await storage.updateUser(userId, {
        subscriptionStatus: isFree ? 'free' : 'active',
        subscriptionPlan: isFree ? 'Gratis' : (subscriptionPlan || 'Premium'),
        subscriptionEndDate: isFree ? null : (subscriptionEndDate ? new Date(subscriptionEndDate).toISOString() : null),
      });

      const { password: _, ...userWithoutPassword } = updatedUser;
      res.json(userWithoutPassword);
    } catch (error) {
      console.error("Error updating user subscription:", error);
      res.status(500).json({ message: "Error updating user subscription" });
    }
  });

  // Nuevos endpoints para el Dashboard Refactorizado
  apiRouter.get("/admin/students-at-risk", requireAdmin, async (req, res) => {
    try {
      const limit = req.query.limit ? parseInt(req.query.limit as string) : 5;
      const students = await storage.getStudentsAtRisk(limit);
      res.json(students);
    } catch (err) {
      console.error("Error fetching students at risk:", err);
      res.status(500).json({ message: "Error fetching students at risk" });
    }
  });

  apiRouter.get("/admin/recent-activity", requireAdmin, async (req, res) => {
    try {
      const limit = req.query.limit ? parseInt(req.query.limit as string) : 10;
      const activity = await storage.getRecentActivity(limit);
      res.json(activity);
    } catch (err) {
      console.error("Error fetching recent activity:", err);
      res.status(500).json({ message: "Error fetching recent activity" });
    }
  });

  // Search Routes
  apiRouter.post("/ai/consult", async (req: Request, res: Response) => {
    const { formData, prediction } = req.body;

    if (!formData || prediction === undefined) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    const formDataToText = (formData: any, prediccion: number): string => {
      const readableData = {
        "Edad": formData.age,
        "Sexo": formData.sex,
        "Dirección": formData.address,
        "Tamaño familiar": formData.famsize,
        "Padres viven juntos": formData.Pstatus,
        "Educación madre": formData.Medu,
        "Educación padre": formData.Fedu,
        "Trabajo madre": formData.Mjob,
        "Trabajo padre": formData.Fjob,
        "Motivo para elegir la escuela": formData.reason,
        "Tutor legal": formData.guardian,
        "Tiempo de viaje a la escuela": formData.traveltime,
        "Tiempo semanal de estudio": formData.studytime,
        "Materias reprobadas antes": formData.failures,
        "Apoyo educativo escolar": formData.schoolsup,
        "Apoyo educativo familiar": formData.famsup,
        "Clases extras pagas": formData.paid,
        "Actividades extracurriculares": formData.activities,
        "Asistió a preescolar": formData.nursery,
        "Desea cursar estudios superiores": formData.higher,
        "Tiene internet en casa": formData.internet,
        "Tiene pareja": formData.romantic,
        "Relación familiar": formData.famrel,
        "Tiempo libre diario": formData.freetime,
        "Salidas con amigos": formData.goout,
        "Consumo de alcohol entre semana": formData.Dalc,
        "Consumo de alcohol en fines de semana": formData.Walc,
        "Salud": formData.health,
        "Inasistencias escolares": formData.absences,
        "Nota en test de lenguaje": (formData.G1 / 2).toFixed(1),
        "Nota en test de matemáticas": (formData.G2 / 2).toFixed(1),
        "Nota final predicha": (prediccion / 2).toFixed(1),
      };

      return Object.entries(readableData)
        .map(([key, value]) => `${key}: ${value}`)
        .join('\n');
    };

    const prompt = `
  Eres un experto en aprendizaje automático. Un modelo ha estimado el rendimiento académico del estudiante en ${(prediction / 2).toFixed(1)} / 10.
  
  Analiza la situación del estudiante con base en sus datos, y entrega una retroalimentación clara, amable, motivadora y fácil de entender el mensaje será leído directamente al estudiante, entonces háblale al este directamente. Organiza el resultado así:
  Comienza escribiendo inmediatamente el primer punto que te comparto enseguida, no escribas nada antes, ve directo a los puntos sin responderme a mi nada
  ---
  
  1. Diagnóstico general: Explica si el estudiante va bien o tiene aspectos por mejorar, sin ser duro.
  
  2. Factores más influyentes: Menciona de forma humana las variables clave (por ejemplo: "tiempo que dedicas a estudiar", "consumo de alcohol en fines de semana").
  
  3. Sugerencias personalizadas para mejorar: Ofrece consejos prácticos. No uses nombres técnicos ni nada en inglés.
  
  ---
  
  Evita usar nombres de variables como "G2", "studytime", etc. Usa expresiones humanas, como "test de matemáticas" o "tiempo de estudio".
  NO USES ASTERISCOS EN LAS RESPUESTAS, COLOCA ÍCONOS RELEVANTES PARA CADA FACTOR Y SUGERENCIA EN LUGAR DE GUIONES O ASTERISCOS
  SIEMPRE ACONSEJA CLASES DE MATEMÁTICAS EXTRAS, PERSONALIZADAS NO IMPORTA EL RESULTADO
  DEJA UNA TABULACIÓN PARA CADA ITEM QUE CORRESPONDA A 1, 2 O 3 LA IDEA ES QUE SE VEA AGRADABLE
  Muy importante, si el puntaje sobre cualquier pregunta relacionada con el alcohol es el mínimo, no menciones nada sobre el alcohol, ni como algo bueno ni como algo malo, cero menciones 
  
  Aquí están los datos del estudiante:
  
  ${formDataToText(formData, prediction)}
  `;

    try {
      const apiKey = process.env.DEEPSEEK_API_KEY || process.env.VITE_DEEPSEEK_API_KEY;

      if (!apiKey) {
        console.error("DeepSeek API key missing");
        return res.status(500).json({ message: "Server configuration error" });
      }

      const response = await fetch('https://api.deepseek.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'deepseek-chat',
          messages: [{ role: 'user', content: prompt }],
          temperature: 0.7,
        }),
      });

      if (!response.ok) {
        throw new Error(`DeepSeek API error: ${response.status}`);
      }

      const data = await response.json();
      const content = data?.choices?.[0]?.message?.content || 'No se pudo generar una recomendación.';
      res.json({ content });

    } catch (error) {
      console.error("Error generating AI consultation:", error);
      res.status(500).json({ message: "Error generating consultation" });
    }
  });

  apiRouter.get("/admin/search/users", requireAdmin, async (req, res) => {
    try {
      const query = req.query.q as string;
      if (!query || query.length < 2) return res.json([]);

      const users = await storage.searchUsers(query);
      res.json(users);
    } catch (err) {
      console.error("Error searching users:", err);
      res.status(500).json({ message: "Error searching users" });
    }
  });

  apiRouter.get("/search/quizzes", requireAuth, async (req, res) => {
    try {
      const query = req.query.q as string;
      if (!query || query.length < 2) return res.json([]);

      const userId = req.session.userId;
      const quizzes = await storage.searchQuizzes(query, userId);
      res.json(quizzes);
    } catch (err) {
      console.error("Error searching quizzes:", err);
      res.status(500).json({ message: "Error searching quizzes" });
    }
  });

  // Eliminar un progreso específico (tarea completada)
  apiRouter.delete("/admin/progress/:progressId", requireAdmin, async (req, res) => {
    const progressId = parseInt(req.params.progressId);
    if (isNaN(progressId)) return res.status(400).json({ message: "Invalid progress ID" });

    try {
      await storage.deleteStudentProgress(progressId);
      res.status(204).end();
    } catch (err) {
      console.error("Error deleting progress:", err);
      res.status(500).json({ message: "Error deleting progress" });
    }
  });


  // Asignar un quiz a un usuario
  // Asignar múltiples quizzes a un usuario con notificación por correo
  apiRouter.post("/admin/users/:userId/quizzes", requireAdmin, async (req, res) => {
    const userId = parseInt(req.params.userId);
    const { quizIds, responseMode } = req.body;

    if (isNaN(userId) || !Array.isArray(quizIds)) {
      return res.status(400).json({ message: "Invalid input" });
    }

    try {
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      const results = [];

      for (const quizId of quizIds) {
        // Asignar quiz con el responseMode recibido (opcionalmente)
        await storage.assignQuizToUser(userId, quizId, responseMode);

        // Obtener detalles del quiz para el correo
        const quiz = await storage.getQuiz(quizId);

        if (quiz && user.email && process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
          try {
            const transporter = nodemailer.createTransport({
              host: process.env.SMTP_HOST,
              port: parseInt(process.env.SMTP_PORT || "587"),
              secure: parseInt(process.env.SMTP_PORT || "587") === 465,
              auth: {
                user: process.env.SMTP_USER,
                pass: process.env.SMTP_PASS,
              },
            });

            const bannerUrl = "https://imagenes.alanmath.com/nueva-actividad.jpg";

            await transporter.sendMail({
              from: `"AlanMath" <${process.env.SMTP_USER}>`,
              to: user.email,
              subject: `Nuevo Cuestionario Asignado: ${quiz.title}`,
              html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                  <div style="text-align: center; margin-bottom: 20px;">
                    <img src="${bannerUrl}" alt="Nueva Actividad" style="max-width: 250px; height: auto; border-radius: 8px;">
                  </div>
                  <h1 style="color: #4F46E5; text-align: center;">¡Nuevo Reto Asignado!</h1>
                  <p>Hola ${user.name},</p>
                  <p>Se te ha asignado un nuevo cuestionario para practicar:</p>
                  
                  <div style="background-color: #F3F4F6; padding: 15px; border-radius: 8px; margin: 20px 0;">
                    <h2 style="margin-top: 0; color: #111827;">${quiz.title}</h2>
                    <p style="margin-bottom: 5px;"><strong>Dificultad:</strong> ${quiz.difficulty}</p>
                    <p style="margin-bottom: 0;"><strong>Preguntas:</strong> ${quiz.totalQuestions}</p>
                  </div>

                  <p>¡Tú puedes lograrlo! La práctica hace al maestro.</p>
                  
                  <div style="text-align: center; margin: 30px 0;">
                    <a href="https://app.alanmath.com/" style="background-color: #4F46E5; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; margin-right: 10px;">Ir a la App</a>
                    <a href="https://alanmath.com/" style="background-color: #10B981; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold;">Visitar Sitio Web</a>
                  </div>

                  <p style="margin-top: 30px; font-size: 12px; color: #6B7280; text-align: center;">
                    Este es un mensaje automático de AlanMath.
                  </p>
                </div>
              `,
            });
            console.log(`📧 Notification email sent to ${user.email} for quiz ${quizId}`);
          } catch (emailError) {
            console.error(`Failed to send email for quiz ${quizId}:`, emailError);
            // No fallamos la request si falla el correo, solo logueamos
          }
        }
        results.push(quizId);
      }

      res.json({ message: "Quizzes assigned successfully", assigned: results });
    } catch (err) {
      console.error("Error assigning quizzes:", err);
      res.status(500).json({ message: "Error assigning quizzes", error: String(err) });
    }
  });




  // Suponiendo que estás usando Express en tu backend

  app.get('/api/admin/users/quizzes/:quizId', async (req, res) => {
    const quizId = Number(req.params.quizId);

    if (isNaN(quizId)) {
      return res.status(400).json({ message: "Invalid quiz ID" });
    }

    try {
      // Aquí deberías hacer una consulta a la base de datos para obtener los usuarios asignados a este quiz
      const usersAssigned = await getUsersAssignedToQuiz(quizId);  // Asume que esta función obtiene los usuarios desde tu base de datos

      // Devuelve la lista de usuarios asignados
      res.json(usersAssigned);
    } catch (error) {
      console.error('Error fetching assigned users:', error);
      res.status(500).json({ message: 'Error fetching assigned users' });
    }
  });


  //fin chat gpt asignar cuestionarios a usuarios

  //chat gpt dashboard personalizado
  // Obtener categorías asignadas al usuario autenticado
  app.get("/api/user/categories", requireAuth, async (req, res) => {
    try {

      if (!req.user) {
        return res.status(401).json({ error: "Usuario no autenticado" });
      }


      //const userId = req.user.id;
      // Cambio principal: Permitir user_id como parámetro opcional
      const userId = req.query.user_id ? Number(req.query.user_id) : (req.user as any).id; // Línea modificada

      const categories = await storage.getCategoriesByUserId(userId);
      res.json(categories);
    } catch (error) {
      console.error("Error al obtener categorías del usuario:", error);
      res.status(500).json({ message: "Error interno del servidor" });
    }
  });

  // Guardar orden personalizado de materias (estrellas) del usuario en tourStatus.categoryOrder
  app.patch("/api/user/category-order", requireAuth, async (req, res) => {
    try {
      const userId = (req.user as any)?.id;
      if (!userId) return res.status(401).json({ error: "Usuario no autenticado" });

      const { categoryOrder } = req.body as { categoryOrder?: Array<string | number> | null };
      const user = await storage.getUser(userId);
      if (!user) return res.status(404).json({ error: "Usuario no encontrado" });

      const currentTourStatus = { ...((user.tourStatus as Record<string, any>) || {}) };
      if (Array.isArray(categoryOrder) && categoryOrder.length > 0) {
        const keyPattern = /^[1-9]\d*(?::g(?:1[01]|[1-9]))?$/;
        const seen = new Set<string>();
        const cleaned: string[] = [];
        for (const item of categoryOrder) {
          const key = String(item ?? "").trim();
          if (keyPattern.test(key) && !seen.has(key)) {
            seen.add(key);
            cleaned.push(key);
          }
        }
        if (cleaned.length > 0) {
          currentTourStatus.categoryOrder = cleaned;
        } else {
          delete currentTourStatus.categoryOrder;
        }
      } else {
        delete currentTourStatus.categoryOrder;
      }

      await storage.updateUser(userId, { tourStatus: currentTourStatus });
      res.json({ ok: true, tourStatus: currentTourStatus });
    } catch (error) {
      console.error("Error saving user category order:", error);
      res.status(500).json({ message: "Error al guardar el orden de materias" });
    }
  });

  // Obtener cuestionarios asignados al usuario autenticado
  app.get("/api/user/quizzes", requireAuth, async (req, res) => {
    try {

      if (!req.user) {
        return res.status(401).json({ error: "Usuario no autenticado" });
      }


      //const userId = req.user.id;
      // Cambio principal: Permitir user_id como parámetro opcional
      const userId = req.query.user_id ? Number(req.query.user_id) : req.user!.id; // Línea modificada

      const quizzes = await storage.getQuizzesByUserId(userId);
      res.json(quizzes);
    } catch (error) {
      console.error("Error al obtener quizzes del usuario:", error);
      res.status(500).json({ message: "Error interno del servidor" });
    }
  });
  //fin chat gpt

  //deep seek entrenamiento estilo active-quiz

  app.get("/api/training/:categoryId", requireAuth, async (req: Request, res: Response) => {
    try {
      const categoryId = Number(req.params.categoryId);
      if (isNaN(categoryId)) return res.status(400).json({ message: "ID inválido" });

      // 1. Obtener quizzes de la categoría
      const quizzesInCategory = await db
        .select({ id: quizzes.id })
        .from(quizzes)
        .where(eq(quizzes.categoryId, categoryId));

      const quizIds = quizzesInCategory.map(q => q.id);

      // Excepción: Agregar Cuestionarios de Diagnóstico (Categoría 21) según la materia
      const diagnosticMapping: Record<number, number> = {
        1: 278,  // Aritmética
        2: 279,  // Álgebra
        3: 280,  // Trigonometría
        4: 281,  // Cálculo Diferencial
        5: 283,  // Cálculo Integral
        6: 282,  // Ec. Diferenciales
        10: 286, // Física Mecánica
        19: 285  // Estadística
      };

      if (diagnosticMapping[categoryId]) {
        quizIds.push(diagnosticMapping[categoryId]);
      }

      // Filtrar para excluir IDs 68 y 69 (Lenguaje/Encuesta)
      const filteredQuizIds = quizIds.filter(id => id !== 68 && id !== 69);

      if (filteredQuizIds.length === 0) {
        return res.status(404).json({ message: "No hay cuestionarios válidos para esta categoría" });
      }

      // 2. Obtener preguntas con sus respuestas (usando la tabla answers)
      const questionsWithAnswers = await db.transaction(async (tx) => {
        const questions = await tx
          .select()
          .from(questionsTable)
          .where(inArray(questionsTable.quizId, filteredQuizIds));

        const questionsData = await Promise.all(
          questions.map(async (question) => {
            const answersList = await tx
              .select()
              .from(answers)
              .where(eq(answers.questionId, question.id));

            return {
              ...question,
              options: answersList.map(a => ({
                id: a.id,
                text: a.content, // Mapea content → text para el frontend
                isCorrect: a.isCorrect,
                explanation: a.explanation
              }))
            };
          })
        );

        return questionsData;
      });

      // 3. Determinar cantidad de preguntas según la materia (Pedagogía/Psicología)
      const getTrainingCount = (catId: number) => {
        // Foundation/Basic subjects: 12 questions
        const foundationCats = [1, 2, 3, 4, 16, 22, 9, 21]; // Aritmética (1), Álgebra (2), Trigonometría (3), Cálculo Dif. (4), Geom. Analítica (16), Geom. General (22), Test Lógica (9), Nivelación (21)
        return foundationCats.includes(catId) ? 12 : 10;
      };

      const questionCount = getTrainingCount(categoryId);

      // 4. Seleccionar preguntas aleatorias
      const shuffled = questionsWithAnswers.sort(() => 0.5 - Math.random());
      const selected = shuffled.slice(0, questionCount);

      res.json({ questions: selected });
    } catch (err) {
      console.error("Error en entrenamiento:", err);

      const errorMessage = err instanceof Error ? err.message : "Unknown error";

      res.status(500).json({
        code: "TRAINING_ERROR",
        message: "Error al obtener preguntas",
        details: errorMessage
      });
    }

  });
  //fin deep seek entrenamiento estilo active-quiz

  // API para gestionar preguntas
  apiRouter.get("/admin/questions", requireAdmin, async (req: Request, res: Response) => {
    const quizId = parseInt(req.query.quizId as string);

    if (isNaN(quizId)) {
      return res.status(400).json({ message: "Invalid quiz ID" });
    }

    try {
      const questions = await storage.getQuestionsByQuiz(quizId);

      // Obtener respuestas para cada pregunta
      const questionsWithAnswers = await Promise.all(questions.map(async (question) => {
        const answers = await storage.getAnswersByQuestion(question.id);
        return {
          ...question,
          answers
        };
      }));

      res.json(questionsWithAnswers);
    } catch (error) {
      console.error("Questions fetch error:", error);
      res.status(500).json({ message: "Error fetching questions" });
    }
  });


  //deep seek me ayuda error crear preguntas
  apiRouter.post("/admin/questions", requireAdmin, async (req: Request, res: Response) => {
    //console.log("📦 Datos recibidos en el body:", req.body);

    try {
      const { answers = [], ...questionData } = req.body;

      // Validación básica
      if (!questionData.quizId || isNaN(parseInt(questionData.quizId))) {
        return res.status(400).json({ message: "Invalid quiz ID" });
      }

      if (!['multiple_choice', 'text', 'formula'].includes(questionData.type)) {
        return res.status(400).json({ message: "Invalid question type" });
      }

      // Crear pregunta principal
      const newQuestion = await storage.createQuestion({
        ...questionData,
        quizId: parseInt(questionData.quizId)
      });

      // Manejo de respuestas
      let createdAnswers: (Answer | null)[] = [];

      if (questionData.type === 'multiple_choice' && Array.isArray(answers)) {
        try {
          createdAnswers = await Promise.all(
            answers.map(async (answer) => {
              try {
                return await storage.createAnswer({
                  ...answer,
                  questionId: newQuestion.id
                });
              } catch (error) {
                console.error(`Failed to create answer: ${answer.content}`, error);
                return null; // Devuelve null para respuestas fallidas
              }
            })
          );
          // Filtrar respuestas nulas (las que fallaron)
          createdAnswers = createdAnswers.filter(answer => answer !== null);
        } catch (error) {
          console.error("Error creating answers:", error);
          // Continuamos aunque falle alguna respuesta
        }
      }

      res.status(201).json({
        ...newQuestion,
        answers: createdAnswers
      });

    } catch (error) {
      console.error("Question creation error:", error);

      const errorMessage = error instanceof Error ? error.message : "Unknown error";

      res.status(500).json({
        message: "Error creating question",
        error: errorMessage
      });
    }

  });
  //fin deep seek me ayuda error crear preguntas

  apiRouter.put("/admin/questions/:id", requireAdmin, async (req: Request, res: Response) => {
    const questionId = parseInt(req.params.id);
    const { answers: submittedAnswers = [], ...questionData } = req.body;

    if (isNaN(questionId)) {
      return res.status(400).json({ message: "Invalid question ID" });
    }

    try {
      // 1. Update Question Details
      const updatedQuestion = await storage.updateQuestion(questionId, {
        ...questionData,
        quizId: parseInt(questionData.quizId)
      });

      // 2. Synchronize Answers
      // Fetch existing answers from DB
      const existingAnswers = await storage.getAnswersByQuestion(questionId);
      const existingAnswerIds = new Set(existingAnswers.map(a => a.id));

      const submittedAnswerIds = new Set(
        submittedAnswers
          .filter((a: any) => a.id)
          .map((a: any) => a.id)
      );

      // A. Delete answers that are in DB but not in submission
      const answersToDelete = existingAnswers.filter(a => !submittedAnswerIds.has(a.id));
      await Promise.all(answersToDelete.map(a => storage.deleteAnswer(a.id)));

      // B. Update existing answers and Create new ones
      const processedAnswers = await Promise.all(submittedAnswers.map(async (answer: any) => {
        if (answer.id && existingAnswerIds.has(answer.id)) {
          // Update existing
          return await storage.updateAnswer(answer.id, {
            content: answer.content,
            isCorrect: answer.isCorrect,
            explanation: answer.explanation,
            questionId: questionId // Ensure it stays linked
          });
        } else {
          // Create new
          return await storage.createAnswer({
            content: answer.content,
            isCorrect: answer.isCorrect,
            explanation: answer.explanation,
            questionId: questionId
          });
        }
      }));

      res.json({
        ...updatedQuestion,
        answers: processedAnswers
      });

    } catch (error) {
      console.error("Question update error:", error);
      res.status(500).json({ message: "Error updating question" });
    }
  });

  apiRouter.delete("/admin/questions/:id", requireAdmin, async (req: Request, res: Response) => {
    const questionId = parseInt(req.params.id);

    if (isNaN(questionId)) {
      return res.status(400).json({ message: "Invalid question ID" });
    }

    try {
      // Obtener el quizId antes de borrar
      const question = await storage.getQuestion(questionId);
      if (!question) {
        return res.status(404).json({ message: "Question not found" });
      }

      const quizId = question.quizId;

      // Eliminar respuestas asociadas (Aunque el schema tiene cascade, lo mantenemos por consistencia con el storage actual)
      const answers = await storage.getAnswersByQuestion(questionId);
      await Promise.all(answers.map(answer => storage.deleteAnswer(answer.id)));

      // Eliminar la pregunta
      await storage.deleteQuestion(questionId);

      // Descontar una pregunta del total del quiz
      const quiz = await storage.getQuiz(quizId);
      if (quiz) {
        await storage.updateQuiz(quizId, {
          totalQuestions: Math.max(0, quiz.totalQuestions - 1)
        });
      }

      res.status(204).end();
    } catch (error) {
      console.error("Question deletion error:", error);
      res.status(500).json({ message: "Error deleting question" });
    }
  });

  // Nueva función para evaluar una sola respuesta
  async function evaluateSingleAnswer(answer: any, storage: any) {
    try {
      const question = await storage.getQuestion(answer.questionId);
      if (!question) return;

      const qAnswers = await storage.getAnswersByQuestion(question.id);
      const correctAnswer = qAnswers.find((a: any) => a.isCorrect)?.content || "No especificada";

      const prompt = `Actúa como un profesor experto. Evalúa la respuesta del estudiante a la siguiente pregunta:
      
      Pregunta: ${question.content.replace(/¡/g, '')}
      Respuesta Correcta Esperada: ${correctAnswer.replace(/¡/g, '')}
      Respuesta del Estudiante: ${answer.userResponse.replace(/¡/g, '')}
      
      Determina si la respuesta del estudiante es esencialmente correcta, incluso si hay pequeñas variaciones en la redacción o formato.
      Asegúrate de que el feedback sea constructivo y breve.
      
      IMPORTANTE: No uses los signos de exclamación '¡' ni '!' para puntuación de texto. Úsalos ÚNICAMENTE para delimitar fórmulas matemáticas en LaTeX (ejemplo: ¡ x^2 ¡).
      
      Responde estrictamente en formato JSON:
      {
        "isCorrect": boolean,
        "feedback": "string"
      }`;

      const apiKey = process.env.DEEPSEEK_API_KEY || process.env.VITE_DEEPSEEK_API_KEY;
      if (!apiKey) {
        console.error("[AI Evaluation] API Key missing");
        return;
      }

      const response = await fetch('https://api.deepseek.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'deepseek-chat',
          messages: [{ role: 'user', content: prompt }],
          temperature: 0.2,
          response_format: { type: 'json_object' }
        }),
      });

      if (response.ok) {
        const data: any = await response.json();
        let rawContent = data.choices[0].message.content;

        // Limpiar bloques de código markdown si los hay
        rawContent = rawContent.replace(/```json/g, '').replace(/```/g, '').trim();

        try {
          const evaluation = JSON.parse(rawContent);

          await db.update(studentAnswers)
            .set({
              isCorrect: evaluation.isCorrect,
              aiEvaluation: evaluation
            })
            .where(eq(studentAnswers.id, answer.id));

          console.log(`[AI Evaluation] Pregunta ${answer.questionId} de progreso ${answer.progressId} evaluada: ${evaluation.isCorrect ? 'Correcta' : 'Incorrecta'}`);

          // Recalcular score total automáticamente tras cada evaluación exitosa
          const updatedAnswers = await storage.getStudentAnswersByProgress(answer.progressId);
          const correctCount = updatedAnswers.filter((a: any) => a.isCorrect).length;
          const newScore = Number(((correctCount / updatedAnswers.length) * 10).toFixed(1));

          await storage.updateStudentProgress(answer.progressId, {
            score: newScore,
            completedAt: new Date().toISOString()
          });

          // Sincronizar con la entrega si existe
          await db.update(quizSubmissions)
            .set({ score: newScore })
            .where(eq(quizSubmissions.progressId, answer.progressId));

        } catch (parseError) {
          console.error(`[AI Evaluation] Error parseando respuesta de IA: ${rawContent}`, parseError);
        }
      }
    } catch (error) {
      console.error("[AI Evaluation] Error en evaluateSingleAnswer:", error);
    }
  }

  // Función para evaluar respuestas directas usando IA (limpieza final)
  // Función para evaluar respuestas directas pendientes (limpieza final)
  async function evaluateProgressDirectAnswers(progressId: number, storage: any) {
    try {
      console.log(`[AI Evaluation] Verificando tareas pendientes para progreso ${progressId}`);
      const answersList = await storage.getStudentAnswersByProgress(progressId);

      const pendingAnswers = answersList.filter((a: any) => a.userResponse && a.answerId === null && !a.aiEvaluation);

      if (pendingAnswers.length === 0) {
        console.log(`[AI Evaluation] Todo al día para progreso ${progressId}`);
        return;
      }

      console.log(`[AI Evaluation] Procesando ${pendingAnswers.length} evaluaciones pendientes...`);
      for (const answer of pendingAnswers) {
        await evaluateSingleAnswer(answer, storage);
      }
      console.log(`[AI Evaluation] Finalizado procesamiento para progreso ${progressId}`);
    } catch (error) {
      console.error("[AI Evaluation] Error en limpieza final:", error);
    }
  }

  //active-quiz entrega datos del quiz recien hecho:
  app.post("/api/quiz-submission", async (req, res) => {
    const { userId, quizId, score, progressId } = req.body;


    /*console.log("📥 Datos recibidos en /api/quiz-submission:", {
      userId,
      quizId,
      score,
      progressId,
      typeofScore: typeof score,
    });*/

    if (!userId || !quizId || typeof score !== "number" || !progressId) {
      return res.status(400).json({ error: "Datos incompletos o inválidos" });
    }

    /*// Admin Mode: Ignore submission
    if (userId === 1) {
      return res.status(200).json({ success: true, message: "Admin submission ignored" });
    }*/

    try {
      await storage.saveQuizSubmission({ userId, quizId, score, progressId });

      // Disparar evaluación por IA en segundo plano si es necesario
      // No bloqueamos la respuesta al cliente
      evaluateProgressDirectAnswers(progressId, storage).catch(err =>
        console.error("Error al disparar evaluación por IA:", err)
      );

      res.status(200).json({ success: true });
    } catch (error) {
      console.error("Error guardando quiz submission:", error);
      res.status(500).json({ error: "Error interno" });
    }
  });

  // Reportes de errores
  apiRouter.post("/reports", requireAuth, async (req: Request, res: Response) => {
    try {
      if (!req.user) return res.status(401).send("No autorizado");

      const report = await storage.createQuestionReport({
        ...req.body,
        userId: req.user.id,
      });

      res.status(201).json(report);
    } catch (error) {
      console.error("Error creating report:", error);
      res.status(500).send("Error al crear el reporte");
    }
  });

  apiRouter.get("/admin/reports", requireAuth, async (req: Request, res: Response) => {
    try {
      console.log("GET /admin/reports - User:", req.user?.id, "Role:", req.user?.role);
      if (!req.user || req.user.role !== "admin") {
        console.log("Access denied for user:", req.user?.id);
        return res.status(403).send("No autorizado");
      }

      const reports = await storage.getQuestionReports();
      console.log("Reports found:", reports.length);
      res.json(reports);
    } catch (error) {
      console.error("Error fetching reports:", error);
      res.status(500).send("Error al obtener reportes");
    }
  });

  apiRouter.patch("/admin/reports/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      if (req.user?.role !== "admin") return res.status(403).send("No autorizado");

      const reportId = parseInt(req.params.id);
      const { status } = req.body;

      const updatedReport = await storage.updateQuestionReportStatus(reportId, status);
      res.json(updatedReport);
    } catch (error) {
      console.error("Error updating report:", error);
      res.status(500).send("Error al actualizar el reporte");
    }
  });

  apiRouter.delete("/admin/reports/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      if (req.user?.role !== "admin") return res.status(403).send("No autorizado");

      const reportId = parseInt(req.params.id);
      await storage.deleteQuestionReport(reportId);
      res.sendStatus(204);
    } catch (error) {
      console.error("Error deleting report:", error);
      res.status(500).send("Error al eliminar el reporte");
    }
  });

  // Toggle report saved status
  apiRouter.patch("/admin/reports/:id/save", requireAuth, async (req: Request, res: Response) => {
    try {
      if (req.user?.role !== "admin") return res.status(403).send("No autorizado");
      const reportId = parseInt(req.params.id);
      const { isSaved } = req.body;
      const updated = await storage.toggleSaveReport(reportId, isSaved);
      res.json(updated);
    } catch (error) {
      console.error("Error saving report:", error);
      res.status(500).send("Error al guardar el reporte");
    }
  });

  // Get all saved reports
  apiRouter.get("/admin/reports/saved", requireAuth, async (req: Request, res: Response) => {
    try {
      if (req.user?.role !== "admin") return res.status(403).send("No autorizado");
      const reports = await storage.getSavedReports();
      res.json(reports);
    } catch (error) {
      console.error("Error fetching saved reports:", error);
      res.status(500).send("Error al obtener reportes guardados");
    }
  });

  apiRouter.post("/admin/reports/:id/resolve", requireAuth, async (req: Request, res: Response) => {
    try {
      if (req.user?.role !== "admin") return res.status(403).send("No autorizado");

      const reportId = parseInt(req.params.id);
      const credits = Math.max(0, parseInt(req.body.credits ?? 0, 10) || 0);
      await storage.rewardAndResolveReport(reportId, credits);
      console.log(`[Reports] Admin #${req.user.id} resolved report #${reportId} awarding ${credits} credits`);
      res.json({ success: true, credits });
    } catch (error) {
      console.error("Error resolving report:", error);
      res.status(500).send("Error al resolver el reporte");
    }
  });

  // User Reports Management
  apiRouter.get("/user/reports", requireAuth, async (req: Request, res: Response) => {
    try {
      if (!req.user) return res.status(401).send("No autorizado");
      const reports = await storage.getUserReports(req.user.id);
      res.json(reports);
    } catch (error) {
      console.error("Error fetching user reports:", error);
      res.status(500).send("Error al obtener reportes del usuario");
    }
  });

  apiRouter.patch("/user/reports/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      if (!req.user) return res.status(401).send("No autorizado");
      const reportId = parseInt(req.params.id);
      const updatedReport = await storage.updateQuestionReport(reportId, req.body, req.user.id);
      res.json(updatedReport);
    } catch (error: any) {
      console.error("Error editing report:", error);
      res.status(500).send(error.message || "Error al editar el reporte");
    }
  });

  apiRouter.delete("/user/reports/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      if (!req.user) return res.status(401).send("No autorizado");
      const reportId = parseInt(req.params.id);
      await storage.deleteQuestionReport(reportId, req.user.id);
      res.sendStatus(204);
    } catch (error) {
      console.error("Error deleting user report:", error);
      res.status(500).send("Error al eliminar el reporte");
    }
  });

  apiRouter.get("/admin/reports/:id/details", requireAuth, async (req: Request, res: Response) => {
    try {
      if (req.user?.role !== "admin") return res.status(403).send("No autorizado");

      const reportId = parseInt(req.params.id);
      const report = await storage.getQuestionReportDetails(reportId);

      if (!report) return res.status(404).send("Reporte no encontrado");

      res.json(report);
    } catch (error) {
      console.error("Error fetching report details:", error);
      res.status(500).send("Error al obtener detalles del reporte");
    }
  });

  apiRouter.post("/admin/reports/:id/solve-ai", requireAuth, async (req: Request, res: Response) => {
    try {
      if (req.user?.role !== "admin") return res.status(403).send("No autorizado");

      const reportId = parseInt(req.params.id);
      const report = await storage.getQuestionReportDetails(reportId);

      if (!report || !report.question) return res.status(404).send("Reporte o pregunta no encontrada");

      const question = report.question;
      const answers = question.answers || [];

      // Prepare prompt for DeepSeek
      const prompt = `
        Actúa como un profesor experto de matemáticas. Analiza la siguiente pregunta y sus opciones de respuesta.
        Resuelve el problema paso a paso y determina cuál es la respuesta correcta.
        
        Pregunta: ${question.content}
        Tipo: ${question.type}
        
        Opciones:
        ${answers.map((a: any) => `- ${a.content} (Correcta: ${a.isCorrect})`).join('\n')}
        
        Tu respuesta debe tener este formato:
        **Análisis:** [Tu explicación paso a paso]
        **Conclusión:** [Cuál es la opción correcta y por qué]
        **Veredicto:** [Indica si la pregunta o las respuestas tienen algún error]

        IMPORTANTE:
        - No uses nunca los signos de exclamación '¡' ni '!' para puntuación de texto. Usa negritas si quieres enfatizar.
        - Usa notación LaTeX encerrada entre signos de exclamación invertidos (¡...¡) para todas las expresiones matemáticas. Ejemplo: ¡x^2 + 2x + 1 = 0¡
        - NO uses $...$ ni \\(...\\) para matemáticas.
        - Asegúrate de que el contenido matemático se renderice correctamente con este formato.
      `;

      const apiKey = process.env.VITE_DEEPSEEK_API_KEY || process.env.DEEPSEEK_API_KEY;

      if (!apiKey) {
        return res.status(500).json({ error: "API Key de DeepSeek no configurada" });
      }

      const response = await fetch('https://api.deepseek.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: 'deepseek-chat',
          messages: [
            { role: "system", content: "Eres un asistente experto en matemáticas y pedagogía." },
            { role: "user", content: prompt }
          ],
          temperature: 0.3
        })
      });

      if (!response.ok) {
        throw new Error(`DeepSeek API error: ${response.status} `);
      }

      const data = await response.json();
      const aiResponse = data.choices[0].message.content;

      res.json({ aiResponse });

    } catch (error) {
      console.error("Error calling AI solver:", error);
      res.status(500).json({ error: "Error al consultar a la IA" });
    }
  });

  //y ahora Calificaciones pide los datos anteriormente creados:
  app.get("/api/admin/quiz-submissions", requireAdmin, async (req, res) => {
    try {
      const submissions = await storage.getQuizSubmissionsForAdmin(); // Lo implementamos en storage
      res.json(submissions);
    } catch (error) {
      console.error("Error al obtener submissions:", error);
      res.status(500).json({ error: "Error interno" });
    }
  });

  // Update user categories
  app.put("/api/admin/users/:userId/categories", requireAdmin, async (req, res) => {
    const userId = parseInt(req.params.userId);
    const { categoryIds } = req.body;

    if (isNaN(userId) || !Array.isArray(categoryIds)) {
      return res.status(400).json({ error: "Invalid input" });
    }

    try {
      await storage.updateUserCategories(userId, categoryIds);
      res.json({ success: true });
    } catch (error) {
      console.error("Error updating user categories:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });
  //recoge todo lo que debe calificar y lo lleva al componente calificaciones
  app.get("/api/quiz-submissions", requireAdmin, async (req, res) => {
    try {
      const submissions = await storage.getAllQuizSubmissions();
      res.status(200).json(submissions);
    } catch (error) {
      console.error("Error obteniendo quiz submissions:", error);
      res.status(500).json({ error: "Error interno" });
    }
  });

  //retroalimentacion por medio de un prompt
  // En routes.ts
  app.post("/api/quiz-feedback", async (req, res) => {
    const sessionUserId = (req.session as any)?.userId;
    if (!sessionUserId) {
      return res.status(401).json({ error: "No autenticado" });
    }
    const { progressId, text } = req.body;

    if (!progressId || !text) {
      return res.status(400).json({ error: "Datos incompletos o inválidos" });
    }

    try {
      const actor = await storage.getUser(sessionUserId);
      if (!actor || (actor.role !== "admin" && actor.role !== "teacher")) {
        return res.status(403).json({ error: "No autorizado para enviar retroalimentación" });
      }
      if (actor.role === "teacher") {
        const prog = await storage.getStudentProgressById(Number(progressId));
        if (!prog) return res.status(404).json({ error: "Progreso no encontrado" });
        const allowed = await canTeacherManageStudent(actor.id, prog.userId);
        if (!allowed) return res.status(403).json({ error: "No autorizado para calificar a este estudiante" });
      }
      await storage.saveQuizFeedback({ progressId, text });
      res.status(200).json({ success: true });
    } catch (error) {
      console.error("Error guardando el feedback:", error);
      res.status(500).json({ error: "Error interno" });
    }
  });

  //mostrar el feedback a los usuarios
  app.get("/api/quiz-feedback/:progressId", async (req, res) => {
    const { progressId } = req.params;
    const id = Number(progressId);

    if (!progressId || isNaN(id)) {
      return res.status(400).json({ error: "ID de progreso inválido" });
    }

    const sessionUserId = (req.session as any)?.userId;
    if (!sessionUserId) {
      return res.status(401).json({ error: "No autenticado" });
    }

    try {
      const actor = await storage.getUser(sessionUserId);
      const prog = await storage.getStudentProgressById(id);
      if (actor && prog && actor.role !== "admin") {
        if (actor.role === "teacher") {
          const allowed = prog.userId === actor.id || (await canTeacherManageStudent(actor.id, prog.userId));
          if (!allowed) return res.status(403).json({ error: "No autorizado" });
        } else if (actor.role === "parent") {
          const child = await storage.getChildByParentId(actor.id);
          if (!child || child.id !== prog.userId) return res.status(403).json({ error: "No autorizado" });
        } else if (prog.userId !== actor.id) {
          return res.status(403).json({ error: "No autorizado" });
        }
      }
      const feedback = await storage.getQuizFeedback(id);
      res.status(200).json(feedback);
    } catch (error) {
      console.error("Error obteniendo el feedback:", error);
      res.status(500).json({ error: "Error interno" });
    }
  });

  //Notificaciones y borrado en las card:
  // PATCH: Marcar como revisado
  app.patch('/api/quiz-submissions/:progressId/reviewed', requireAdmin, async (req: ExpressRequest, res: Response) => {
    const progressId = Number(req.params.progressId);
    await storage.markSubmissionAsReviewed(progressId);
    res.json({ success: true });
  });

  // Marcar como leído por el estudiante (o admin)
  app.patch('/api/quiz-submissions/:progressId/read', requireAuth, async (req: ExpressRequest, res: Response) => {
    const progressId = Number(req.params.progressId);
    const actorId = (req.session as any)?.userId;
    if (isNaN(progressId)) return res.status(400).json({ error: "ID inválido" });
    try {
      const actor = await storage.getUser(actorId);
      const progress = await storage.getStudentProgressById(progressId);
      if (!progress) return res.status(404).json({ error: "Progreso no encontrado" });
      if (!actor || (actor.role !== "admin" && progress.userId !== actor.id)) {
        return res.status(403).json({ error: "No autorizado" });
      }
      await storage.markSubmissionAsReadByStudent(progressId);
      res.json({ success: true });
    } catch (error) {
      console.error("Error marking submission read:", error);
      res.status(500).json({ error: "Error interno" });
    }
  });


  // DELETE /api/quiz-submissions/:progressId
  app.delete('/api/quiz-submissions/:progressId', requireAdmin, async (req: ExpressRequest, res: Response) => {
    const progressId = Number(req.params.progressId);
    await storage.deleteSubmissionByProgressId(progressId);
    res.json({ success: true });
  });

  // Editar nota de un progreso (Admin)
  apiRouter.patch('/admin/progress/:progressId/score', requireAdmin, async (req: Request, res: Response) => {
    try {
      const progressId = Number(req.params.progressId);
      const { score } = req.body;

      if (isNaN(progressId) || score === undefined || isNaN(Number(score))) {
        return res.status(400).json({ error: "Datos de entrada inválidos" });
      }

      await storage.updateProgressScore(progressId, Number(score));
      res.json({ success: true, message: "Nota actualizada correctamente" });
    } catch (error) {
      console.error("Error updating progress score:", error);
      res.status(500).json({ error: "Error interno al actualizar la nota" });
    }
  });


  app.get("/api/user/alerts", requireAuth, async (req, res) => {
    try {

      //const userId = req.user?.id;
      const userId = req.query.user_id ? Number(req.query.user_id) : req.user?.id;

      if (!userId) {
        return res.status(401).json({ error: "No autenticado" });
      }

      const pendingTasks = await db
        .select()
        .from(userQuizzes)
        .leftJoin(studentProgress, and(
          eq(studentProgress.quizId, userQuizzes.quizId),
          eq(studentProgress.userId, userId)
        ))
        .where(and(
          eq(userQuizzes.userId, userId),
          or(
            isNull(studentProgress.status),
            eq(studentProgress.status, 'in_progress')
          )
        ));

      const feedbacks = await db
        .select()
        .from(quizSubmissions)
        .where(
          and(
            eq(quizSubmissions.userId, userId),
            isNotNull(quizSubmissions.feedback),
            eq(quizSubmissions.readByStudent, false)
          )
        );

      res.json({
        hasPendingTasks: pendingTasks.length > 0,
        hasFeedback: feedbacks.length > 0,
      });
    } catch (error) {
      console.error("Error al obtener alertas:", error);
      res.status(500).json({ error: "Error interno" });
    }
  });
  //fin chat gpt calificaciones

  //Apis para dashboard admin:

  app.get('/api/admin/dashboard-kpis', requireAdmin, async (req, res) => {
    try {
      const storage = new DatabaseStorage(db);

      const totalAssigned = await storage.countAssignedQuizzes();
      const completed = await storage.countCompletedQuizzes();
      const pendingReview = await storage.countPendingReview();
      const pendingReports = await storage.countPendingReports();

      res.json({ totalAssigned, completed, pendingReview, pendingReports });
    } catch (error) {
      console.error('Error al obtener KPIs:', error);
      res.status(500).json({ error: 'Error al obtener KPIs' });
    }
  });


  app.get('/api/admin/recent-pending-submissions', requireAdmin, async (req, res) => {
    try {
      const storage = new DatabaseStorage(db);
      const submissions = await storage.getRecentPendingSubmissions();
      res.json(submissions);
    } catch (error) {
      console.error('Error al obtener envíos pendientes:', error);
      res.status(500).json({ error: 'Error al obtener envíos' });
    }
  });

  app.get('/api/admin/user-progress-summary', requireAdmin, async (req, res) => {
    try {
      const storage = new DatabaseStorage(db);
      const data = await storage.getUserProgressSummary();
      res.json(data);
    } catch (err) {
      console.error('Error al obtener resumen de progreso:', err);
      res.status(500).json({ error: 'Error interno del servidor' });
    }
  });

  app.get('/api/admin/students-at-risk', requireAdmin, async (req, res) => {
    try {
      const storage = new DatabaseStorage(db);
      const limit = req.query.limit ? parseInt(req.query.limit as string) : 5;
      const students = await storage.getStudentsAtRisk(limit);
      res.json(students);
    } catch (error) {
      console.error('Error al obtener estudiantes en riesgo:', error);
      res.status(500).json({ error: 'Error interno' });
    }
  });

  app.get('/api/admin/student-history/:userId/:subcategoryId', requireAdmin, async (req, res) => {
    try {
      const storage = new DatabaseStorage(db);
      const userId = parseInt(req.params.userId);
      const subcategoryId = parseInt(req.params.subcategoryId);

      if (isNaN(userId) || isNaN(subcategoryId)) {
        return res.status(400).json({ error: "IDs inválidos" });
      }

      const history = await storage.getStudentHistoryBySubcategory(userId, subcategoryId);
      res.json(history);
    } catch (error) {
      console.error('Error al obtener historial del estudiante:', error);
      res.status(500).json({ error: 'Error interno' });
    }
  });

  app.get('/api/admin/recent-activity', requireAdmin, async (req, res) => {
    try {
      const storage = new DatabaseStorage(db);
      const limit = req.query.limit ? parseInt(req.query.limit as string) : 10;
      const activity = await storage.getRecentActivity(limit);
      res.json(activity);
    } catch (error) {
      console.error('Error al obtener actividad reciente:', error);
      res.status(500).json({ error: 'Error interno' });
    }
  });

  //para la creacion de usuario  padre e hijo desde el admin:
  app.post('/api/auth/register-parent', requireAdmin, async (req, res) => {
    const { parent, child } = req.body;

    if (!parent?.email || !child?.email) {
      return res.status(400).json({ error: 'Auch! El correo electrónico es obligatorio para el padre y el hijo' });
    }

    if (!parent.email.includes('@') || !parent.email.includes('.') ||
      !child.email.includes('@') || !child.email.includes('.')) {
      return res.status(400).json({ error: 'Auch! parece que uno de los correos no quedó bien escrito, revisa el @ y el puntito' });
    }

    try {
      const result = await storage.registerParentWithChild(parent, child);
      res.status(200).json(result);
    } catch (error) {
      console.error('Error al registrar padre e hijo:', error);
      res.status(500).json({ error: 'Error al registrar padre e hijo' });
    }
  });



  app.get('/api/parent/child', requireAuth, async (req: Request, res: Response) => {
    try {
      // 2. Validar que req.user existe
      if (!req.user) {
        return res.status(401).json({ error: 'Usuario no autenticado' });
      }

      const parentId = req.user.id;
      const [parentRow] = await db
        .select({
          weeklyReportEnabled: parents.weeklyReportEnabled,
          lastWeeklyReportAt: parents.lastWeeklyReportAt,
        })
        .from(parents)
        .where(eq(parents.userId, parentId))
        .limit(1);
      const child = await storage.getChildByParentId(parentId);

      if (!child) {
        return res.status(200).json({
          child_id: null,
          child_name: null,
          requested_child_name: null,
          is_pending: true,
          weekly_report_enabled: parentRow?.weeklyReportEnabled ?? false,
        });
      }

      res.status(200).json({
        child_id: child.id,
        child_name: child.name,
        requested_child_name: child.requestedChildName,
        is_pending: !child.id || child.id === 0,
        weekly_report_enabled: parentRow?.weeklyReportEnabled ?? false,
      });
    } catch (error) {
      console.error('Error al obtener hijo del padre:', error);
      res.status(500).json({ error: 'Error al obtener información del hijo' });
    }
  });

  app.post('/api/parent/request-registration', requireAuth, async (req: Request, res: Response) => {
    try {
      if (!req.user) return res.status(401).json({ error: 'No autorizado' });

      const { parentName, childName, username } = req.body;

      if (!parentName || !childName || !username) {
        return res.status(400).json({ error: 'El nombre del padre, del hijo y el nombre de usuario son obligatorios' });
      }

      // 1. Validar nombre de usuario si es diferente al actual
      if (username !== req.user.username) {
        const existing = await storage.getUserByUsername(username);
        if (existing) {
          return res.status(400).json({ error: 'Ese nombre de usuario ya existe' });
        }
      }

      // 2. Actualizar el perfil del usuario (role, name, username)
      await storage.updateUser(req.user.id, {
        role: 'parent',
        name: parentName,
        username: username
      });

      // 3. Registrar en la tabla parents (childId es opcional ahora)
      await storage.createParent({
        name: parentName,
        userId: req.user.id,
        childId: null, // Se vinculará manualmente por el admin
        requestedChildName: childName
      });

      // 2. Enviar notificación al administrador
      if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
        try {
          const transporter = nodemailer.createTransport({
            host: process.env.SMTP_HOST,
            port: parseInt(process.env.SMTP_PORT || "587"),
            secure: parseInt(process.env.SMTP_PORT || "587") === 465,
            auth: {
              user: process.env.SMTP_USER,
              pass: process.env.SMTP_PASS,
            },
          });

          await transporter.sendMail({
            from: `"AlanMath" <${process.env.SMTP_USER}>`,
            to: process.env.SMTP_USER, // Notificar al admin principal
            subject: "🔔 Nueva solicitud de registro de Padre",
            html: `
              <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e5e7eb; border-radius: 12px; padding: 24px;">
                <h2 style="color: #4F46E5;">Nueva Solicitud de Vinculación</h2>
                <p>Un usuario se ha registrado como padre y solicita vinculación:</p>
                <div style="background-color: #f9fafb; padding: 16px; border-radius: 8px; margin: 20px 0;">
                  <p><strong>Username Elegido:</strong> ${username}</p>
                  <p><strong>Nombre del Padre:</strong> ${parentName}</p>
                  <p><strong>Nombre del Hijo:</strong> ${childName}</p>
                  <p><strong>Email del Padre:</strong> ${req.user.email}</p>
                  <p><strong>Usuario ID:</strong> ${req.user.id}</p>
                </div>
                <p>Por favor, procede a crear o vincular la cuenta del estudiante en el panel de administración.</p>
                <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 24px 0;">
                <p style="font-size: 12px; color: #6b7280; text-align: center;">Este es un mensaje automático del sistema AlanMath.</p>
              </div>
            `,
          });
        } catch (emailError) {
          console.error("Error al enviar notificación de registro de padre:", emailError);
          // No fallar la petición si el email falla, el registro en DB es más importante
        }
      }

      res.status(200).json({ success: true, message: 'Solicitud recibida correctamente' });
    } catch (error) {
      console.error('Error en request-registration:', error);
      res.status(500).json({ error: 'Error al procesar la solicitud' });
    }
  });

  // En tu archivo de rutas principal (ej: server.ts o app.ts)
  // Obtener respuestas guardadas de un progreso específico

  ENDPOINT:
  // Obtener respuestas guardadas de un progreso específico
  app.get("/api/progress/:progressId/answers", requireAuth, async (req, res) => {
    try {
      const progressId = Number(req.params.progressId);
      const userId = req.query.user_id ? Number(req.query.user_id) : req.user?.id;

      if (!userId) {
        return res.status(401).json({ error: "No autenticado" });
      }

      // Verificar que el progreso pertenece al usuario
      const progress = await db.select().from(studentProgress).where(
        and(
          eq(studentProgress.id, progressId),
          eq(studentProgress.userId, userId)
        )
      );

      if (!progress || progress.length === 0) {
        return res.status(404).json({ error: "Progreso no encontrado" });
      }

      // Obtener todas las respuestas asociadas a este progreso
      const answers = await db.select().from(studentAnswers).where(
        eq(studentAnswers.progressId, progressId)
      );

      res.json(answers);
    } catch (error) {
      console.error("Error al cargar respuestas:", error);
      res.status(500).json({ error: "Error al cargar respuestas" });
    }
  });

  // Get user categories
  app.get("/api/users/:userId/categories", requireAuth, async (req, res) => {
    const userId = parseInt(req.params.userId);
    if (isNaN(userId)) return res.status(400).json({ error: "Invalid user ID" });
    const actorId = (req.session as any)?.userId;
    try {
      const actor = await storage.getUser(actorId);
      if (!actor || (actor.role !== "admin" && actor.id !== userId)) {
        return res.status(403).json({ error: "No autorizado" });
      }
      const categories = await storage.getCategoriesByUserId(userId);
      res.json(categories);
    } catch (error) {
      console.error("Error fetching user categories:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Update user categories (matching frontend expectation)
  app.put("/api/users/:userId/categories", requireAdmin, async (req, res) => {
    const userId = parseInt(req.params.userId);
    const { categoryIds, categoryGrades } = req.body;
    if (isNaN(userId) || !Array.isArray(categoryIds)) return res.status(400).json({ error: "Invalid input" });
    try {
      await storage.updateUserCategories(userId, categoryIds, categoryGrades);
      res.json({ success: true });
    } catch (error) {
      console.error("Error updating user categories:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Get all categories
  app.get("/api/categories", async (req, res) => {
    try {
      const categories = await storage.getCategories();
      res.json(categories);
    } catch (error) {
      console.error("Error fetching categories:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Impersonate user endpoint
  app.post("/api/admin/impersonate/:userId", requireAdmin, async (req: Request, res: Response) => {
    try {
      const targetUserId = parseInt(req.params.userId);
      if (isNaN(targetUserId)) {
        return res.status(400).json({ message: "Invalid user ID" });
      }

      const targetUser = await storage.getUser(targetUserId);
      if (!targetUser) {
        return res.status(404).json({ message: "User not found" });
      }

      // Set the session user ID to the target user
      req.session.originalAdminId = req.session.userId;
      req.session.userId = targetUserId;

      // Save the session explicitly to ensure it persists before response
      req.session.save((err) => {
        if (err) {
          console.error("Session save error:", err);
          return res.status(500).json({ message: "Failed to save session" });
        }
        res.json({ message: `Impersonating ${targetUser.username}`, user: targetUser });
      });

    } catch (error) {
      console.error("Impersonation error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Stop impersonating endpoint
  app.post("/api/admin/stop-impersonating", async (req: Request, res: Response) => {
    try {
      if (!req.session.originalAdminId) {
        return res.status(400).json({ message: "Not currently impersonating" });
      }

      req.session.userId = req.session.originalAdminId;
      req.session.originalAdminId = undefined;

      req.session.save((err) => {
        if (err) {
          console.error("Session save error:", err);
          return res.status(500).json({ message: "Failed to save session" });
        }
        res.json({ message: "Impersonation stopped" });
      });
    } catch (error) {
      console.error("Stop impersonation error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // ── QUIZ ANSWER RESET CODE (Admin) ────────────────────────────────────────────
  // GET: El admin obtiene la clave actual (desde BD)
  apiRouter.get("/admin/quiz-reset-code", requireAdmin, async (req: Request, res: Response) => {
    const code = await getQuizResetCode();
    res.json({ code });
  });

  // POST: El admin cambia la clave (persiste en BD)
  apiRouter.post("/admin/quiz-reset-code", requireAdmin, async (req: Request, res: Response) => {
    const { code } = req.body;
    if (!code || typeof code !== "string" || code.trim().length < 1) {
      return res.status(400).json({ message: "Clave inválida" });
    }
    try {
      await setQuizResetCode(code);
      console.log(`[QuizReset] Admin cambió la clave de reset a: "${code.trim()}" (persistida en BD)`);
      res.json({ message: "Clave actualizada", code: code.trim() });
    } catch (error) {
      console.error("[QuizReset] Error al guardar clave:", error);
      res.status(500).json({ message: "Error al guardar la clave" });
    }
  });

  // DELETE: El usuario borra su respuesta a una pregunta (reset) — requiere clave correcta
  apiRouter.delete("/quiz/reset-answer", async (req: Request, res: Response) => {
    const userId = req.session.userId;
    if (!userId) {
      return res.status(401).json({ message: "Authentication required" });
    }

    const { progressId, questionId, code } = req.body;

    if (!progressId || !questionId || !code) {
      return res.status(400).json({ message: "Faltan campos requeridos" });
    }

    const currentCode = await getQuizResetCode();
    if (code.trim() !== currentCode) {
      return res.status(403).json({ message: "Clave incorrecta" });
    }

    try {
      // Verificar que el progress pertenece al usuario
      const userProgress = await storage.getStudentProgress(userId);
      const progress = userProgress.find(p => p.id === progressId);

      if (!progress) {
        return res.status(403).json({ message: "No tienes acceso a este progreso" });
      }

      if (progress.status === "completed") {
        return res.status(400).json({ message: "El cuestionario ya fue completado" });
      }

      // Eliminar la respuesta del estudiante para esa pregunta en ese progreso
      await db
        .delete(studentAnswersTable)
        .where(
          and(
            eq(studentAnswersTable.progressId, progressId),
            eq(studentAnswersTable.questionId, questionId)
          )
        );

      console.log(`[QuizReset] Usuario ${userId} reseteó respuesta de pregunta ${questionId} en progreso ${progressId}`);

      res.json({ message: "Respuesta eliminada correctamente" });
    } catch (error) {
      console.error("[QuizReset] Error al resetear respuesta:", error);
      res.status(500).json({ message: "Error al eliminar la respuesta" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
