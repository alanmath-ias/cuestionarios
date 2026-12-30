import crypto from "crypto";
import type { Router, Request, Response } from "express";
import { and, desc, eq, inArray, isNull, sql } from "drizzle-orm";
import { db } from "./db.js";
import { storage } from "./storage.js";
import {
  users,
  schools,
  teacherProfiles,
  classrooms,
  classroomMembers,
  classroomAssignments,
  classroomMapConfigs,
  categories,
  subcategories,
  quizzes,
  questions as questionsTable,
  answers as answersTable,
  studentProgress,
  studentAnswers,
  quizSubmissions,
  userCategories,
  userQuizzes,
  managedChallenges,
  managedChallengeParticipants,
} from "../shared/schema.js";
import {
  generateJoinCode,
  isSchoolActive,
  isTeacherLicenseActive,
  getTeacherProfileWithSchool,
  getTeacherUniqueStudentCount,
  getSchoolUniqueStudentCount,
  getAccessibleStudentIds,
  canTeacherManageStudent,
  getOwnedClassroom,
  getTeacherEffectiveCategoryAccess,
  assignCategoriesAdditive,
  enrollStudentInClassroom,
  createTrialTeacherProfile,
  ensureClassroomChatColumns,
  DEFAULT_TRIAL_MAX_STUDENTS,
  DEFAULT_TRIAL_MAX_CLASSROOMS,
  DEFAULT_TRIAL_MAX_CATEGORIES,
} from "./teacher-service.js";
import { DuelServer } from "./duel-server.js";
import { sendTeacherSignupAdminEmail } from "./email-utils.js";
import { generateAiQuizData } from "./ai-utils.js";
import { hashPassword } from "./password-utils.js";

function sanitizeSlug(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ".")
    .replace(/^\.+|\.+$/g, "")
    .slice(0, 18) || "alumno";
}

function randomTempPassword(): string {
  const digits = crypto.randomInt(1000, 9999);
  return `alan-${digits}`;
}

export function registerTeacherRoutes(
  apiRouter: Router,
  requireAdmin: (req: Request, res: Response, next: () => void) => Promise<any>,
  requireAuth: (req: Request, res: Response, next: () => void) => any
) {
  ensureClassroomChatColumns().catch((err) =>
    console.error("[teacher-routes] Error ensuring classroom chat columns:", err)
  );

  // Middleware: Teacher or Admin
  const requireTeacherOrAdmin = async (req: Request, res: Response, next: () => void) => {
    const userId = req.session.userId;
    if (!userId) {
      return res.status(401).json({ message: "Debes iniciar sesión." });
    }
    try {
      const user = await storage.getUser(userId);
      if (!user || (user.role !== "teacher" && user.role !== "admin")) {
        return res.status(403).json({ message: "Acceso exclusivo para profesores y administradores." });
      }
      (req as any).actor = user;
      next();
    } catch (err) {
      console.error("[requireTeacherOrAdmin] Error:", err);
      res.status(500).json({ message: "Error verificando permisos." });
    }
  };

  // =========================================================================
  // FASE 1: ADMIN — COLEGIOS (B2B)
  // =========================================================================

  apiRouter.get("/admin/schools", requireAdmin, async (_req: Request, res: Response) => {
    try {
      const schoolList = await db.select().from(schools).orderBy(desc(schools.id));
      const teacherRows = await db
        .select({ schoolId: teacherProfiles.schoolId, userId: teacherProfiles.userId, isCoordinator: teacherProfiles.isSchoolCoordinator })
        .from(teacherProfiles);

      const enriched = await Promise.all(
        schoolList.map(async (s) => {
          const sTeachers = teacherRows.filter((t) => t.schoolId === s.id);
          const studentCount = await getSchoolUniqueStudentCount(s.id);
          const clsRows = await db
            .select({ id: classrooms.id })
            .from(classrooms)
            .where(and(eq(classrooms.schoolId, s.id), eq(classrooms.isArchived, false)));
          return {
            ...s,
            active: isSchoolActive(s),
            teacherCount: sTeachers.length,
            coordinatorCount: sTeachers.filter((t) => t.isCoordinator).length,
            classroomCount: clsRows.length,
            studentCount,
          };
        })
      );
      res.json(enriched);
    } catch (err) {
      console.error("[admin/schools GET]", err);
      res.status(500).json({ message: "Error obteniendo colegios." });
    }
  });

  apiRouter.post("/admin/schools", requireAdmin, async (req: Request, res: Response) => {
    try {
      const {
        name,
        contactName,
        contactEmail,
        contactPhone,
        maxTeachers,
        maxStudents,
        maxCategories,
        allowedCategoryIds,
        subscriptionStatus,
        subscriptionEndDate,
        notes,
      } = req.body || {};

      if (!name || typeof name !== "string" || !name.trim()) {
        return res.status(400).json({ message: "El nombre del colegio es obligatorio." });
      }

      const teacherJoinCode = await generateJoinCode("COL");
      const [created] = await db
        .insert(schools)
        .values({
          name: name.trim(),
          contactName: contactName?.trim() || null,
          contactEmail: contactEmail?.trim() || null,
          contactPhone: contactPhone?.trim() || null,
          maxTeachers: maxTeachers === "" || maxTeachers === null || maxTeachers === undefined ? null : Number(maxTeachers),
          maxStudents: maxStudents === "" || maxStudents === null || maxStudents === undefined ? null : Number(maxStudents),
          maxCategories: maxCategories === "" || maxCategories === null || maxCategories === undefined ? null : Number(maxCategories),
          allowedCategoryIds: Array.isArray(allowedCategoryIds) && allowedCategoryIds.length > 0 ? allowedCategoryIds.map(Number) : null,
          teacherJoinCode,
          teacherJoinEnabled: true,
          subscriptionStatus: subscriptionStatus || "active",
          subscriptionEndDate: subscriptionEndDate ? new Date(subscriptionEndDate).toISOString() : null,
          notes: notes?.trim() || null,
        })
        .returning();

      res.status(201).json(created);
    } catch (err) {
      console.error("[admin/schools POST]", err);
      res.status(500).json({ message: "Error creando colegio." });
    }
  });

  apiRouter.patch("/admin/schools/:id", requireAdmin, async (req: Request, res: Response) => {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) return res.status(400).json({ message: "ID inválido." });
    try {
      const body = req.body || {};
      const patch: any = {};
      if (body.name !== undefined) patch.name = String(body.name).trim();
      if (body.contactName !== undefined) patch.contactName = body.contactName ? String(body.contactName).trim() : null;
      if (body.contactEmail !== undefined) patch.contactEmail = body.contactEmail ? String(body.contactEmail).trim() : null;
      if (body.contactPhone !== undefined) patch.contactPhone = body.contactPhone ? String(body.contactPhone).trim() : null;
      if (body.maxTeachers !== undefined) patch.maxTeachers = body.maxTeachers === "" || body.maxTeachers === null ? null : Number(body.maxTeachers);
      if (body.maxStudents !== undefined) patch.maxStudents = body.maxStudents === "" || body.maxStudents === null ? null : Number(body.maxStudents);
      if (body.maxCategories !== undefined) patch.maxCategories = body.maxCategories === "" || body.maxCategories === null ? null : Number(body.maxCategories);
      if (body.allowedCategoryIds !== undefined) {
        patch.allowedCategoryIds = Array.isArray(body.allowedCategoryIds) && body.allowedCategoryIds.length > 0 ? body.allowedCategoryIds.map(Number) : null;
      }
      if (body.teacherJoinEnabled !== undefined) patch.teacherJoinEnabled = Boolean(body.teacherJoinEnabled);
      if (body.subscriptionStatus !== undefined) patch.subscriptionStatus = String(body.subscriptionStatus);
      if (body.subscriptionEndDate !== undefined) {
        patch.subscriptionEndDate = body.subscriptionEndDate ? new Date(body.subscriptionEndDate).toISOString() : null;
      }
      if (body.notes !== undefined) patch.notes = body.notes ? String(body.notes).trim() : null;

      const [updated] = await db.update(schools).set(patch).where(eq(schools.id, id)).returning();
      if (!updated) return res.status(404).json({ message: "Colegio no encontrado." });
      res.json(updated);
    } catch (err) {
      console.error("[admin/schools PATCH]", err);
      res.status(500).json({ message: "Error actualizando colegio." });
    }
  });

  apiRouter.post("/admin/schools/:id/regenerate-code", requireAdmin, async (req: Request, res: Response) => {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) return res.status(400).json({ message: "ID inválido." });
    try {
      const code = await generateJoinCode("COL");
      const [updated] = await db
        .update(schools)
        .set({ teacherJoinCode: code })
        .where(eq(schools.id, id))
        .returning();
      if (!updated) return res.status(404).json({ message: "Colegio no encontrado." });
      res.json(updated);
    } catch (err) {
      console.error("[admin/schools regenerate-code]", err);
      res.status(500).json({ message: "Error regenerando código." });
    }
  });

  apiRouter.delete("/admin/schools/:id", requireAdmin, async (req: Request, res: Response) => {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) return res.status(400).json({ message: "ID inválido." });
    try {
      const [deleted] = await db.delete(schools).where(eq(schools.id, id)).returning();
      if (!deleted) return res.status(404).json({ message: "Colegio no encontrado." });
      res.json({ success: true });
    } catch (err) {
      console.error("[admin/schools DELETE]", err);
      res.status(500).json({ message: "Error eliminando colegio." });
    }
  });

  apiRouter.get("/admin/schools/:id/detail", requireAdmin, async (req: Request, res: Response) => {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) return res.status(400).json({ message: "ID inválido." });
    try {
      const [school] = await db.select().from(schools).where(eq(schools.id, id)).limit(1);
      if (!school) return res.status(404).json({ message: "Colegio no encontrado." });

      const tRows = Array.from(
        await db.execute(sql`
          SELECT
            u.id, u.name, u.username, u.email,
            tp.is_school_coordinator, tp.is_active, tp.can_create_quizzes, tp.created_at,
            (SELECT COUNT(*)::int FROM classrooms c WHERE c.teacher_id = u.id AND c.is_archived = false) AS classroom_count,
            (SELECT COUNT(DISTINCT cm.student_id)::int
             FROM classroom_members cm JOIN classrooms c ON c.id = cm.classroom_id
             WHERE c.teacher_id = u.id AND c.is_archived = false AND cm.status = 'active') AS student_count
          FROM teacher_profiles tp
          JOIN users u ON u.id = tp.user_id
          WHERE tp.school_id = ${id}
          ORDER BY tp.is_school_coordinator DESC, u.name
        `)
      ) as any[];

      const cRows = Array.from(
        await db.execute(sql`
          SELECT
            c.id, c.name, c.grade, c.join_code, c.teacher_id, u.name AS teacher_name,
            c.default_category_ids, c.is_archived,
            (SELECT COUNT(*)::int FROM classroom_members cm WHERE cm.classroom_id = c.id AND cm.status = 'active') AS student_count
          FROM classrooms c
          JOIN users u ON u.id = c.teacher_id
          LEFT JOIN teacher_profiles tp ON tp.user_id = c.teacher_id
          WHERE (c.school_id = ${id} OR tp.school_id = ${id}) AND c.is_archived = false
          ORDER BY c.name
        `)
      ) as any[];

      const uniqueStudents = await getSchoolUniqueStudentCount(id);

      res.json({
        school: { ...school, active: isSchoolActive(school) },
        teachers: tRows.map((t) => ({
          id: Number(t.id),
          name: t.name,
          username: t.username,
          email: t.email,
          isSchoolCoordinator: Boolean(t.is_school_coordinator),
          isActive: Boolean(t.is_active),
          canCreateQuizzes: Boolean(t.can_create_quizzes),
          classroomCount: Number(t.classroom_count || 0),
          studentCount: Number(t.student_count || 0),
        })),
        classrooms: cRows.map((c) => ({
          id: Number(c.id),
          name: c.name,
          grade: c.grade,
          joinCode: c.join_code,
          teacherId: Number(c.teacher_id),
          teacherName: c.teacher_name,
          defaultCategoryIds: c.default_category_ids || [],
          studentCount: Number(c.student_count || 0),
        })),
        uniqueStudents,
      });
    } catch (err) {
      console.error("[admin/schools/:id/detail]", err);
      res.status(500).json({ message: "Error cargando detalle del colegio." });
    }
  });

  apiRouter.post("/admin/schools/:id/teachers", requireAdmin, async (req: Request, res: Response) => {
    const schoolId = Number(req.params.id);
    if (!Number.isFinite(schoolId)) return res.status(400).json({ message: "ID de colegio inválido." });
    try {
      const [school] = await db.select().from(schools).where(eq(schools.id, schoolId)).limit(1);
      if (!school) return res.status(404).json({ message: "Colegio no encontrado." });

      const { userId, name, username, email, password, isSchoolCoordinator } = req.body || {};

      // Enforce optional max_teachers limit
      if (school.maxTeachers !== null && school.maxTeachers !== undefined) {
        const [{ cnt }] = Array.from(
          await db.execute(sql`SELECT COUNT(*)::int AS cnt FROM teacher_profiles WHERE school_id = ${schoolId}`)
        ) as any[];
        if (Number(cnt) >= school.maxTeachers) {
          return res.status(403).json({
            message: `El colegio alcanzó su cupo máximo de ${school.maxTeachers} profesores.`,
          });
        }
      }

      let targetUserId: number;
      if (userId) {
        targetUserId = Number(userId);
        const existingUser = await storage.getUser(targetUserId);
        if (!existingUser) return res.status(404).json({ message: "Usuario no encontrado." });
        await db.update(users).set({ role: "teacher" }).where(eq(users.id, targetUserId));
      } else {
        if (!name || !username || !email || !password) {
          return res.status(400).json({ message: "Nombre, usuario, correo y contraseña son obligatorios." });
        }
        const normUsername = String(username).trim().toLowerCase();
        const dup = await storage.getUserByUsername(normUsername);
        if (dup) return res.status(400).json({ message: "El nombre de usuario ya existe." });
        const created = await storage.createUser({
          name: String(name).trim(),
          username: normUsername,
          email: String(email).trim(),
          password: hashPassword(String(password)),
          role: "teacher",
        });
        targetUserId = created.id;
      }

      const [existingProf] = await db
        .select()
        .from(teacherProfiles)
        .where(eq(teacherProfiles.userId, targetUserId))
        .limit(1);

      if (existingProf) {
        await db
          .update(teacherProfiles)
          .set({
            schoolId,
            isSchoolCoordinator: Boolean(isSchoolCoordinator),
            subscriptionStatus: "active",
            isActive: true,
            maxStudents: null,
            maxClassrooms: null,
            maxCategories: null,
          })
          .where(eq(teacherProfiles.userId, targetUserId));
      } else {
        await db.insert(teacherProfiles).values({
          userId: targetUserId,
          schoolId,
          isSchoolCoordinator: Boolean(isSchoolCoordinator),
          maxStudents: null,
          maxClassrooms: null,
          maxCategories: null,
          sponsorsPremium: true,
          canCreateQuizzes: true,
          subscriptionStatus: "active",
          isActive: true,
        });
      }

      res.status(201).json({ success: true, userId: targetUserId });
    } catch (err) {
      console.error("[admin/schools/:id/teachers POST]", err);
      res.status(500).json({ message: "Error vinculando profesor al colegio." });
    }
  });

  // =========================================================================
  // FASE 1: ADMIN — PROFESORES (B2T Independientes + Vista de Colegios)
  // =========================================================================

  apiRouter.get("/admin/teachers", requireAdmin, async (_req: Request, res: Response) => {
    try {
      const rows = Array.from(
        await db.execute(sql`
          SELECT
            u.id, u.name, u.username, u.email, u.created_at AS user_created_at,
            tp.school_id, tp.is_school_coordinator, tp.institution,
            tp.max_students, tp.max_classrooms, tp.max_categories, tp.allowed_category_ids,
            tp.sponsors_premium, tp.can_create_quizzes,
            tp.subscription_status, tp.subscription_end_date,
            tp.is_active, tp.notes,
            s.name AS school_name,
            s.subscription_status AS school_status,
            s.subscription_end_date AS school_end_date,
            (SELECT COUNT(*)::int FROM classrooms c WHERE c.teacher_id = u.id AND c.is_archived = false) AS classroom_count,
            (SELECT COUNT(DISTINCT cm.student_id)::int
             FROM classroom_members cm JOIN classrooms c ON c.id = cm.classroom_id
             WHERE c.teacher_id = u.id AND c.is_archived = false AND cm.status = 'active') AS student_count,
            (SELECT COUNT(*)::int FROM classroom_assignments ca WHERE ca.teacher_id = u.id) AS assignment_count
          FROM users u
          LEFT JOIN teacher_profiles tp ON tp.user_id = u.id
          LEFT JOIN schools s ON s.id = tp.school_id
          WHERE u.role = 'teacher'
          ORDER BY tp.school_id NULLS FIRST, u.name
        `)
      ) as any[];

      res.json(
        rows.map((r) => ({
          id: Number(r.id),
          name: r.name,
          username: r.username,
          email: r.email,
          createdAt: r.user_created_at,
          schoolId: r.school_id != null ? Number(r.school_id) : null,
          schoolName: r.school_name || null,
          schoolStatus: r.school_status || null,
          schoolEndDate: r.school_end_date || null,
          isSchoolCoordinator: Boolean(r.is_school_coordinator),
          institution: r.institution || null,
          maxStudents: r.max_students != null ? Number(r.max_students) : null,
          maxClassrooms: r.max_classrooms != null ? Number(r.max_classrooms) : null,
          maxCategories: r.max_categories != null ? Number(r.max_categories) : null,
          allowedCategoryIds: r.allowed_category_ids || null,
          sponsorsPremium: r.sponsors_premium !== false,
          canCreateQuizzes: r.can_create_quizzes !== false,
          subscriptionStatus: r.subscription_status || "trial",
          subscriptionEndDate: r.subscription_end_date || null,
          isActive: r.is_active !== false,
          notes: r.notes || null,
          classroomCount: Number(r.classroom_count || 0),
          studentCount: Number(r.student_count || 0),
          assignmentCount: Number(r.assignment_count || 0),
        }))
      );
    } catch (err) {
      console.error("[admin/teachers GET]", err);
      res.status(500).json({ message: "Error obteniendo profesores." });
    }
  });

  apiRouter.post("/admin/teachers", requireAdmin, async (req: Request, res: Response) => {
    try {
      const {
        userId,
        name,
        username,
        email,
        password,
        schoolId,
        isSchoolCoordinator,
        institution,
        maxStudents,
        maxClassrooms,
        maxCategories,
        allowedCategoryIds,
        sponsorsPremium,
        canCreateQuizzes,
        subscriptionStatus,
        subscriptionEndDate,
        notes,
      } = req.body || {};

      let targetUserId: number;
      if (userId) {
        targetUserId = Number(userId);
        const existing = await storage.getUser(targetUserId);
        if (!existing) return res.status(404).json({ message: "Usuario no encontrado." });
        await db.update(users).set({ role: "teacher" }).where(eq(users.id, targetUserId));
      } else {
        if (!name || !username || !email || !password) {
          return res.status(400).json({ message: "Nombre, usuario, correo y contraseña son obligatorios." });
        }
        const normUsername = String(username).trim().toLowerCase();
        const dup = await storage.getUserByUsername(normUsername);
        if (dup) return res.status(400).json({ message: "Ese nombre de usuario ya existe." });
        const created = await storage.createUser({
          name: String(name).trim(),
          username: normUsername,
          email: String(email).trim(),
          password: hashPassword(String(password)),
          role: "teacher",
        });
        targetUserId = created.id;
      }

      const normSchoolId = schoolId ? Number(schoolId) : null;
      const profileValues = {
        userId: targetUserId,
        schoolId: normSchoolId,
        isSchoolCoordinator: normSchoolId ? Boolean(isSchoolCoordinator) : false,
        institution: institution?.trim() || null,
        maxStudents: maxStudents === "" || maxStudents === null || maxStudents === undefined ? (normSchoolId ? null : DEFAULT_TRIAL_MAX_STUDENTS) : Number(maxStudents),
        maxClassrooms: maxClassrooms === "" || maxClassrooms === null || maxClassrooms === undefined ? (normSchoolId ? null : DEFAULT_TRIAL_MAX_CLASSROOMS) : Number(maxClassrooms),
        maxCategories: maxCategories === "" || maxCategories === null || maxCategories === undefined ? (normSchoolId ? null : DEFAULT_TRIAL_MAX_CATEGORIES) : Number(maxCategories),
        allowedCategoryIds: Array.isArray(allowedCategoryIds) && allowedCategoryIds.length > 0 ? allowedCategoryIds.map(Number) : null,
        sponsorsPremium: sponsorsPremium !== false,
        canCreateQuizzes: canCreateQuizzes !== false,
        subscriptionStatus: subscriptionStatus || (normSchoolId ? "active" : "trial"),
        subscriptionEndDate: subscriptionEndDate ? new Date(subscriptionEndDate).toISOString() : null,
        isActive: true,
        notes: notes?.trim() || null,
      };

      const [existingProf] = await db
        .select()
        .from(teacherProfiles)
        .where(eq(teacherProfiles.userId, targetUserId))
        .limit(1);

      if (existingProf) {
        const { userId: _u, ...rest } = profileValues;
        await db.update(teacherProfiles).set(rest).where(eq(teacherProfiles.userId, targetUserId));
      } else {
        await db.insert(teacherProfiles).values(profileValues);
      }

      res.status(201).json({ success: true, userId: targetUserId });
    } catch (err) {
      console.error("[admin/teachers POST]", err);
      res.status(500).json({ message: "Error creando o promoviendo profesor." });
    }
  });

  apiRouter.patch("/admin/teachers/:userId", requireAdmin, async (req: Request, res: Response) => {
    const userId = Number(req.params.userId);
    if (!Number.isFinite(userId)) return res.status(400).json({ message: "ID inválido." });
    try {
      const body = req.body || {};
      const [existing] = await db
        .select()
        .from(teacherProfiles)
        .where(eq(teacherProfiles.userId, userId))
        .limit(1);

      if (!existing) {
        await createTrialTeacherProfile(userId);
      }

      const patch: any = {};
      if (body.schoolId !== undefined) patch.schoolId = body.schoolId ? Number(body.schoolId) : null;
      if (body.isSchoolCoordinator !== undefined) patch.isSchoolCoordinator = Boolean(body.isSchoolCoordinator);
      if (body.institution !== undefined) patch.institution = body.institution ? String(body.institution).trim() : null;
      if (body.maxStudents !== undefined) patch.maxStudents = body.maxStudents === "" || body.maxStudents === null ? null : Number(body.maxStudents);
      if (body.maxClassrooms !== undefined) patch.maxClassrooms = body.maxClassrooms === "" || body.maxClassrooms === null ? null : Number(body.maxClassrooms);
      if (body.maxCategories !== undefined) patch.maxCategories = body.maxCategories === "" || body.maxCategories === null ? null : Number(body.maxCategories);
      if (body.allowedCategoryIds !== undefined) {
        patch.allowedCategoryIds = Array.isArray(body.allowedCategoryIds) && body.allowedCategoryIds.length > 0 ? body.allowedCategoryIds.map(Number) : null;
      }
      if (body.sponsorsPremium !== undefined) patch.sponsorsPremium = Boolean(body.sponsorsPremium);
      if (body.canCreateQuizzes !== undefined) patch.canCreateQuizzes = Boolean(body.canCreateQuizzes);
      if (body.subscriptionStatus !== undefined) patch.subscriptionStatus = String(body.subscriptionStatus);
      if (body.subscriptionEndDate !== undefined) {
        patch.subscriptionEndDate = body.subscriptionEndDate ? new Date(body.subscriptionEndDate).toISOString() : null;
      }
      if (body.isActive !== undefined) patch.isActive = Boolean(body.isActive);
      if (body.notes !== undefined) patch.notes = body.notes ? String(body.notes).trim() : null;

      const [updated] = await db
        .update(teacherProfiles)
        .set(patch)
        .where(eq(teacherProfiles.userId, userId))
        .returning();

      if (body.subscriptionStatus !== undefined || body.subscriptionEndDate !== undefined || body.isActive !== undefined || body.maxStudents !== undefined) {
        const effectiveActive = updated.subscriptionStatus === "active" && updated.isActive !== false;
        const endDateStr = updated.subscriptionEndDate ? new Date(updated.subscriptionEndDate).toISOString() : null;
        await db
          .update(users)
          .set({
            subscriptionStatus: effectiveActive ? "active" : updated.subscriptionStatus,
            subscriptionPlan: effectiveActive
              ? updated.maxStudents == null
                ? "teacher_unlimited"
                : "teacher_pro"
              : null,
            subscriptionEndDate: endDateStr,
          })
          .where(eq(users.id, userId));
      }

      res.json(updated);
    } catch (err) {
      console.error("[admin/teachers PATCH]", err);
      res.status(500).json({ message: "Error actualizando perfil docente." });
    }
  });

  apiRouter.get("/admin/teachers/:userId/detail", requireAdmin, async (req: Request, res: Response) => {
    const userId = Number(req.params.userId);
    if (!Number.isFinite(userId)) return res.status(400).json({ message: "ID inválido." });
    try {
      const user = await storage.getUser(userId);
      if (!user) return res.status(404).json({ message: "Profesor no encontrado." });
      const profile = await getTeacherProfileWithSchool(userId);
      const clsRows = Array.from(
        await db.execute(sql`
          SELECT c.id, c.name, c.grade, c.join_code, c.default_category_ids, c.is_archived,
                 (SELECT COUNT(*)::int FROM classroom_members cm WHERE cm.classroom_id = c.id AND cm.status = 'active') AS student_count,
                 (SELECT COUNT(*)::int FROM classroom_assignments ca WHERE ca.classroom_id = c.id) AS assignment_count
          FROM classrooms c
          WHERE c.teacher_id = ${userId}
          ORDER BY c.is_archived, c.name
        `)
      ) as any[];
      const { password: _, ...safeUser } = user;
      res.json({
        user: safeUser,
        profile,
        classrooms: clsRows.map((c) => ({
          id: Number(c.id),
          name: c.name,
          grade: c.grade,
          joinCode: c.join_code,
          defaultCategoryIds: c.default_category_ids || [],
          isArchived: Boolean(c.is_archived),
          studentCount: Number(c.student_count || 0),
          assignmentCount: Number(c.assignment_count || 0),
        })),
      });
    } catch (err) {
      console.error("[admin/teachers/:userId/detail]", err);
      res.status(500).json({ message: "Error obteniendo detalle del profesor." });
    }
  });

  // =========================================================================
  // FASE 2: AUTO-REGISTRO GOOGLE COMO PROFESOR + INSCRIPCIONES PÚBLICAS
  // =========================================================================

  apiRouter.post("/teacher/request-trial", requireAuth, async (req: Request, res: Response) => {
    const userId = req.session.userId!;
    const { username, name, institution } = req.body || {};
    try {
      const user = await storage.getUser(userId);
      if (!user) return res.status(404).json({ message: "Usuario no encontrado." });
      if (user.role === "admin") return res.status(400).json({ message: "Un administrador no necesita prueba docente." });

      const cleanUsername = username ? String(username).trim().toLowerCase() : user.username;
      if (cleanUsername.length < 3) {
        return res.status(400).json({ message: "El nombre de usuario debe tener al menos 3 caracteres." });
      }
      if (cleanUsername !== user.username) {
        const dup = await storage.getUserByUsername(cleanUsername);
        if (dup && dup.id !== userId) {
          return res.status(400).json({ message: "Ese nombre de usuario ya está en uso." });
        }
      }

      await db
        .update(users)
        .set({
          username: cleanUsername,
          name: name?.trim() || user.name,
          role: "teacher",
        })
        .where(eq(users.id, userId));

      const profile = await createTrialTeacherProfile(userId, institution);
      req.session.role = "teacher";

      await sendTeacherSignupAdminEmail({
        teacherName: name?.trim() || user.name,
        teacherEmail: user.email,
        username: cleanUsername,
        institution,
      });

      res.json({ success: true, profile });
    } catch (err) {
      console.error("[teacher/request-trial]", err);
      res.status(500).json({ message: "Error activando prueba docente." });
    }
  });

  // Public classroom preview by join code
  apiRouter.get("/public/join/:code", async (req: Request, res: Response) => {
    const code = String(req.params.code || "").trim().toUpperCase();
    if (!code) return res.status(400).json({ message: "Código inválido." });
    try {
      const rows = Array.from(
        await db.execute(sql`
          SELECT
            c.id, c.name, c.description, c.grade, c.join_code, c.join_enabled,
            c.requires_approval, c.is_archived, c.default_category_ids, c.teacher_id,
            tu.name AS teacher_name, tu.role AS teacher_role,
            s.name AS school_name, s.max_students AS s_max_students,
            tp.max_students AS tp_max_students,
            (SELECT COUNT(DISTINCT cm.student_id)::int
             FROM classroom_members cm JOIN classrooms c2 ON c2.id = cm.classroom_id
             WHERE c2.teacher_id = c.teacher_id AND c2.is_archived = false AND cm.status = 'active') AS teacher_used_students
          FROM classrooms c
          JOIN users tu ON tu.id = c.teacher_id
          LEFT JOIN teacher_profiles tp ON tp.user_id = c.teacher_id
          LEFT JOIN schools s ON s.id = COALESCE(c.school_id, tp.school_id)
          WHERE UPPER(c.join_code) = ${code}
          LIMIT 1
        `)
      ) as any[];

      if (rows.length === 0 || rows[0].is_archived) {
        return res.status(404).json({ message: "No encontramos una clase activa con ese código." });
      }
      const r = rows[0];
      const catIds: number[] = Array.isArray(r.default_category_ids) ? r.default_category_ids.map(Number) : [];
      const catNames =
        catIds.length > 0
          ? (
              await db
                .select({ id: categories.id, name: categories.name })
                .from(categories)
                .where(inArray(categories.id, catIds))
            )
          : [];

      const maxCap = r.teacher_role === "admin" ? null : (r.school_name ? r.s_max_students : r.tp_max_students);
      const full = maxCap !== null && maxCap !== undefined && Number(r.teacher_used_students) >= Number(maxCap);

      res.json({
        classroomId: Number(r.id),
        classroomName: r.name,
        description: r.description || null,
        grade: r.grade || null,
        joinCode: r.join_code,
        teacherName: r.teacher_name,
        schoolName: r.school_name || null,
        defaultCategories: catNames,
        requiresApproval: Boolean(r.requires_approval),
        joinEnabled: Boolean(r.join_enabled),
        full,
      });
    } catch (err) {
      console.error("[public/join/:code]", err);
      res.status(500).json({ message: "Error consultando la clase." });
    }
  });

  // Student joins classroom with code
  apiRouter.post("/student/join-classroom", requireAuth, async (req: Request, res: Response) => {
    const studentId = req.session.userId!;
    const code = String(req.body?.code || "").trim().toUpperCase();
    if (!code) return res.status(400).json({ message: "Ingresa un código de clase válido." });

    try {
      const [cls] = await db
        .select()
        .from(classrooms)
        .where(sql`UPPER(${classrooms.joinCode}) = ${code}`)
        .limit(1);

      if (!cls || cls.isArchived) {
        return res.status(404).json({ message: "No encontramos un grupo activo con ese código." });
      }
      if (!cls.joinEnabled) {
        return res.status(403).json({ message: "Las inscripciones a este grupo están pausadas por el profesor." });
      }

      const result = await enrollStudentInClassroom(cls.id, studentId);
      if (!result.ok) {
        return res.status(result.code).json({ message: result.message });
      }
      if (result.status === "active" && DuelServer.instance) {
        DuelServer.instance.broadcastToUser(cls.teacherId, { type: "social:refresh" });
        DuelServer.instance.broadcastToUser(studentId, { type: "social:refresh" });
      }

      res.json({
        success: true,
        status: result.status,
        classroomId: cls.id,
        classroomName: cls.name,
        message:
          result.status === "pending"
            ? "Solicitud enviada. Tu profesor aprobará tu ingreso."
            : `¡Te uniste al grupo "${cls.name}"!`,
      });
    } catch (err) {
      console.error("[student/join-classroom]", err);
      res.status(500).json({ message: "Error al unirse a la clase." });
    }
  });

  // List student's enrolled classrooms (for dashboard)
  apiRouter.get("/student/classrooms", requireAuth, async (req: Request, res: Response) => {
    const studentId = req.session.userId!;
    try {
      const rows = Array.from(
        await db.execute(sql`
          SELECT c.id, c.name, c.grade, c.join_code, cm.status, cm.joined_at,
                 tu.name AS teacher_name, s.name AS school_name
          FROM classroom_members cm
          JOIN classrooms c ON c.id = cm.classroom_id AND c.is_archived = false
          JOIN users tu ON tu.id = c.teacher_id
          LEFT JOIN teacher_profiles tp ON tp.user_id = c.teacher_id
          LEFT JOIN schools s ON s.id = COALESCE(c.school_id, tp.school_id)
          WHERE cm.student_id = ${studentId} AND cm.status IN ('active', 'pending')
          ORDER BY cm.joined_at DESC
        `)
      ) as any[];
      res.json(
        rows.map((r) => ({
          id: Number(r.id),
          name: r.name,
          grade: r.grade,
          joinCode: r.join_code,
          status: r.status,
          joinedAt: r.joined_at,
          teacherName: r.teacher_name,
          schoolName: r.school_name || null,
        }))
      );
    } catch (err) {
      console.error("[student/classrooms]", err);
      res.status(500).json({ message: "Error cargando tus clases." });
    }
  });

  // Public school preview for teacher invite code
  apiRouter.get("/public/join-school/:code", async (req: Request, res: Response) => {
    const code = String(req.params.code || "").trim().toUpperCase();
    if (!code) return res.status(400).json({ message: "Código inválido." });
    try {
      const [school] = await db
        .select()
        .from(schools)
        .where(sql`UPPER(${schools.teacherJoinCode}) = ${code}`)
        .limit(1);

      if (!school) return res.status(404).json({ message: "No encontramos un colegio con ese código." });

      const [{ cnt }] = Array.from(
        await db.execute(sql`SELECT COUNT(*)::int AS cnt FROM teacher_profiles WHERE school_id = ${school.id}`)
      ) as any[];
      const full = school.maxTeachers !== null && school.maxTeachers !== undefined && Number(cnt) >= school.maxTeachers;

      res.json({
        schoolId: school.id,
        schoolName: school.name,
        joinEnabled: Boolean(school.teacherJoinEnabled),
        active: isSchoolActive(school),
        full,
      });
    } catch (err) {
      console.error("[public/join-school/:code]", err);
      res.status(500).json({ message: "Error consultando el colegio." });
    }
  });

  // Authenticated user joins a school as teacher
  apiRouter.post("/teacher/join-school", requireAuth, async (req: Request, res: Response) => {
    const userId = req.session.userId!;
    const code = String(req.body?.code || "").trim().toUpperCase();
    if (!code) return res.status(400).json({ message: "Código de colegio requerido." });

    try {
      const user = await storage.getUser(userId);
      if (!user) return res.status(404).json({ message: "Usuario no encontrado." });
      if (user.role === "admin") {
        return res.status(400).json({ message: "Un administrador no necesita unirse como docente." });
      }

      const [school] = await db
        .select()
        .from(schools)
        .where(sql`UPPER(${schools.teacherJoinCode}) = ${code}`)
        .limit(1);
      if (!school) return res.status(404).json({ message: "Código de colegio no válido." });
      if (!school.teacherJoinEnabled) {
        return res.status(403).json({ message: "El registro de docentes para este colegio está pausado." });
      }
      if (!isSchoolActive(school)) {
        return res.status(403).json({ message: "La licencia de este colegio no está activa." });
      }

      const [existingProf] = await db
        .select()
        .from(teacherProfiles)
        .where(eq(teacherProfiles.userId, userId))
        .limit(1);

      if (!existingProf || existingProf.schoolId !== school.id) {
        if (school.maxTeachers !== null && school.maxTeachers !== undefined) {
          const [{ cnt }] = Array.from(
            await db.execute(sql`SELECT COUNT(*)::int AS cnt FROM teacher_profiles WHERE school_id = ${school.id}`)
          ) as any[];
          if (Number(cnt) >= school.maxTeachers) {
            return res.status(403).json({ message: "El colegio alcanzó su cupo máximo de docentes." });
          }
        }
      }

      await db.update(users).set({ role: "teacher" }).where(eq(users.id, userId));
      req.session.role = "teacher";

      if (existingProf) {
        await db
          .update(teacherProfiles)
          .set({
            schoolId: school.id,
            maxStudents: null,
            maxClassrooms: null,
            maxCategories: null,
            subscriptionStatus: "active",
            isActive: true,
          })
          .where(eq(teacherProfiles.userId, userId));
      } else {
        await db.insert(teacherProfiles).values({
          userId,
          schoolId: school.id,
          isSchoolCoordinator: false,
          maxStudents: null,
          maxClassrooms: null,
          maxCategories: null,
          sponsorsPremium: true,
          canCreateQuizzes: true,
          subscriptionStatus: "active",
          isActive: true,
        });
      }

      res.json({ success: true, schoolId: school.id, schoolName: school.name });
    } catch (err) {
      console.error("[teacher/join-school]", err);
      res.status(500).json({ message: "Error al vincularse al colegio." });
    }
  });

  // =========================================================================
  // FASE 2 & 3: PANEL DEL PROFESOR — DASHBOARD, GRUPOS, NOTAS, ERRORES
  // =========================================================================

  apiRouter.get("/teacher/dashboard", requireTeacherOrAdmin, async (req: Request, res: Response) => {
    const actor = (req as any).actor;
    try {
      const profile = actor.role === "teacher" ? await getTeacherProfileWithSchool(actor.id) : null;
      const myClassrooms = await db
        .select()
        .from(classrooms)
        .where(
          actor.role === "admin"
            ? eq(classrooms.isArchived, false)
            : and(eq(classrooms.teacherId, actor.id), eq(classrooms.isArchived, false))
        )
        .orderBy(desc(classrooms.createdAt));

      const accessible = await getAccessibleStudentIds({ id: actor.id, role: actor.role });
      const studentIds = accessible === null ? null : Array.from(accessible);

      let pendingSubmissions = 0;
      let totalCompleted = 0;
      let atRiskStudents: any[] = [];
      let recentActivity: any[] = [];
      let activeStudentsCount = 0;

      if (studentIds === null || studentIds.length > 0) {
        const idFilter =
          studentIds === null
            ? sql`TRUE`
            : sql`sp.user_id IN (${sql.join(studentIds.map((id) => sql`${id}`), sql`, `)})`;

        activeStudentsCount =
          studentIds === null
            ? Number((Array.from(await db.execute(sql`SELECT COUNT(*)::int AS cnt FROM users WHERE role = 'student'`)) as any[])[0]?.cnt || 0)
            : studentIds.length;

        const [{ pend }] = Array.from(
          await db.execute(sql`
            SELECT COUNT(*)::int AS pend
            FROM quiz_submissions qs
            JOIN student_progress sp ON sp.id = qs.progress_id
            WHERE (qs.reviewed = false OR qs.reviewed IS NULL) AND ${idFilter}
          `)
        ) as any[];
        pendingSubmissions = Number(pend || 0);

        const [{ comp }] = Array.from(
          await db.execute(sql`
            SELECT COUNT(*)::int AS comp
            FROM student_progress sp
            WHERE sp.status = 'completed' AND ${idFilter}
          `)
        ) as any[];
        totalCompleted = Number(comp || 0);

        const riskRows = Array.from(
          await db.execute(sql`
            SELECT sp.id AS progress_id, sp.user_id, u.name AS user_name, q.title AS quiz_title,
                   sp.score, sp.completed_at
            FROM student_progress sp
            JOIN users u ON u.id = sp.user_id
            JOIN quizzes q ON q.id = sp.quiz_id
            WHERE sp.status = 'completed' AND sp.score < 6 AND ${idFilter}
            ORDER BY sp.completed_at DESC NULLS LAST, sp.id DESC
            LIMIT 8
          `)
        ) as any[];
        atRiskStudents = riskRows.map((r) => ({
          progressId: Number(r.progress_id),
          userId: Number(r.user_id),
          userName: r.user_name,
          quizTitle: r.quiz_title,
          score: Number(r.score),
          completedAt: r.completed_at,
        }));

        const recRows = Array.from(
          await db.execute(sql`
            SELECT sp.id AS progress_id, sp.user_id, u.name AS user_name, q.title AS quiz_title,
                   sp.score, sp.status, sp.completed_at
            FROM student_progress sp
            JOIN users u ON u.id = sp.user_id
            JOIN quizzes q ON q.id = sp.quiz_id
            WHERE ${idFilter}
            ORDER BY sp.completed_at DESC NULLS LAST, sp.id DESC
            LIMIT 10
          `)
        ) as any[];
        recentActivity = recRows.map((r) => ({
          progressId: Number(r.progress_id),
          userId: Number(r.user_id),
          userName: r.user_name,
          quizTitle: r.quiz_title,
          score: r.score != null ? Number(r.score) : null,
          status: r.status,
          completedAt: r.completed_at,
        }));
      }

      const pendingApprovalsRows =
        myClassrooms.length > 0
          ? (Array.from(
              await db.execute(sql`
                SELECT COUNT(*)::int AS cnt
                FROM classroom_members
                WHERE classroom_id IN (${sql.join(myClassrooms.map((c) => sql`${c.id}`), sql`, `)})
                  AND status = 'pending'
              `)
            ) as any[])
          : [{ cnt: 0 }];

      res.json({
        profile,
        kpis: {
          classrooms: myClassrooms.length,
          activeStudents: activeStudentsCount,
          pendingApprovals: Number(pendingApprovalsRows[0]?.cnt || 0),
          pendingSubmissions,
          totalCompleted,
        },
        atRiskStudents,
        recentActivity,
        classrooms: myClassrooms,
      });
    } catch (err) {
      console.error("[teacher/dashboard]", err);
      res.status(500).json({ message: "Error cargando panel docente." });
    }
  });

  apiRouter.get("/teacher/classrooms", requireTeacherOrAdmin, async (req: Request, res: Response) => {
    const actor = (req as any).actor;
    try {
      const includeArchived = req.query.includeArchived === "true";
      const rows = Array.from(
        await db.execute(sql`
          SELECT
            c.*,
            s.name AS school_name,
            (SELECT COUNT(*)::int FROM classroom_members cm WHERE cm.classroom_id = c.id AND cm.status = 'active') AS student_count,
            (SELECT COUNT(*)::int FROM classroom_members cm WHERE cm.classroom_id = c.id AND cm.status = 'pending') AS pending_count,
            (SELECT COUNT(*)::int FROM classroom_assignments ca WHERE ca.classroom_id = c.id) AS assignment_count
          FROM classrooms c
          LEFT JOIN schools s ON s.id = c.school_id
          WHERE ${actor.role === "admin" ? sql`TRUE` : sql`c.teacher_id = ${actor.id}`}
            AND ${includeArchived ? sql`TRUE` : sql`c.is_archived = false`}
          ORDER BY c.is_archived, c.created_at DESC
        `)
      ) as any[];

      const profile = actor.role === "teacher" ? await getTeacherProfileWithSchool(actor.id) : null;

      res.json({
        classrooms: rows.map((r) => ({
          id: Number(r.id),
          teacherId: Number(r.teacher_id),
          schoolId: r.school_id != null ? Number(r.school_id) : null,
          schoolName: r.school_name || null,
          name: r.name,
          description: r.description,
          grade: r.grade,
          defaultCategoryIds: Array.isArray(r.default_category_ids) ? r.default_category_ids.map(Number) : [],
          joinCode: r.join_code,
          joinEnabled: Boolean(r.join_enabled),
          requiresApproval: Boolean(r.requires_approval),
          isArchived: Boolean(r.is_archived),
          createdAt: r.created_at,
          studentCount: Number(r.student_count || 0),
          pendingCount: Number(r.pending_count || 0),
          assignmentCount: Number(r.assignment_count || 0),
        })),
        profile,
      });
    } catch (err) {
      console.error("[teacher/classrooms GET]", err);
      res.status(500).json({ message: "Error cargando grupos." });
    }
  });

  apiRouter.post("/teacher/classrooms", requireTeacherOrAdmin, async (req: Request, res: Response) => {
    const actor = (req as any).actor;
    const { name, description, grade, defaultCategoryIds, requiresApproval } = req.body || {};
    if (!name || typeof name !== "string" || !name.trim()) {
      return res.status(400).json({ message: "El nombre del grupo es obligatorio." });
    }

    try {
      let schoolId: number | null = null;
      const cleanCats = Array.isArray(defaultCategoryIds)
        ? Array.from(new Set(defaultCategoryIds.map(Number).filter((n) => Number.isFinite(n) && n > 0)))
        : [];

      if (actor.role === "teacher") {
        const profile = await getTeacherProfileWithSchool(actor.id);
        if (!profile || !profile.licenseActive) {
          return res.status(403).json({
            message: "Tu licencia docente o periodo de prueba no está vigente. Contacta al administrador para renovarla.",
          });
        }
        schoolId = profile.schoolId;

        if (profile.effectiveMaxClassrooms !== null && profile.effectiveMaxClassrooms !== undefined) {
          if (profile.usedClassrooms >= profile.effectiveMaxClassrooms) {
            return res.status(403).json({
              message: `Tu plan permite hasta ${profile.effectiveMaxClassrooms} grupos activos.`,
            });
          }
        }

        const catAccess = await getTeacherEffectiveCategoryAccess(actor.id);
        const validation = catAccess.validateCategorySelection(cleanCats);
        if (!validation.ok) {
          return res.status(403).json({ message: validation.message });
        }
      }

      const joinCode = await generateJoinCode("ALM");
      const [created] = await db
        .insert(classrooms)
        .values({
          teacherId: actor.id,
          schoolId,
          name: name.trim(),
          description: description?.trim() || null,
          grade: grade?.trim() || null,
          defaultCategoryIds: cleanCats,
          joinCode,
          joinEnabled: true,
          requiresApproval: Boolean(requiresApproval),
          isArchived: false,
        })
        .returning();

      res.status(201).json(created);
    } catch (err) {
      console.error("[teacher/classrooms POST]", err);
      res.status(500).json({ message: "Error creando el grupo." });
    }
  });

  apiRouter.patch("/teacher/classrooms/:id", requireTeacherOrAdmin, async (req: Request, res: Response) => {
    const actor = (req as any).actor;
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) return res.status(400).json({ message: "ID inválido." });
    try {
      const cls = await getOwnedClassroom({ id: actor.id, role: actor.role }, id);
      if (!cls) return res.status(403).json({ message: "No tienes permiso sobre este grupo." });

      const body = req.body || {};
      const patch: any = {};
      if (body.name !== undefined) patch.name = String(body.name).trim();
      if (body.description !== undefined) patch.description = body.description ? String(body.description).trim() : null;
      if (body.grade !== undefined) patch.grade = body.grade ? String(body.grade).trim() : null;
      if (body.joinEnabled !== undefined) patch.joinEnabled = Boolean(body.joinEnabled);
      if (body.requiresApproval !== undefined) patch.requiresApproval = Boolean(body.requiresApproval);
      if (body.allowStudentChat !== undefined) patch.allowStudentChat = Boolean(body.allowStudentChat);
      if (body.allowExternalSearch !== undefined) patch.allowExternalSearch = Boolean(body.allowExternalSearch);
      if (body.isArchived !== undefined) patch.isArchived = Boolean(body.isArchived);

      const chatPolicyChanged =
        (body.allowStudentChat !== undefined && Boolean(body.allowStudentChat) !== Boolean((cls as any).allowStudentChat)) ||
        (body.allowExternalSearch !== undefined && Boolean(body.allowExternalSearch) !== Boolean((cls as any).allowExternalSearch));

      if (body.defaultCategoryIds !== undefined) {
        const cleanCats: number[] = Array.isArray(body.defaultCategoryIds)
          ? Array.from(new Set((body.defaultCategoryIds as any[]).map((x) => Number(x)).filter((n: number) => Number.isFinite(n) && n > 0)))
          : [];
        if (actor.role === "teacher") {
          const catAccess = await getTeacherEffectiveCategoryAccess(actor.id);
          // Validate excluding this classroom's existing categories so editing works cleanly
          const otherRows = await db
            .select({ defaultCategoryIds: classrooms.defaultCategoryIds })
            .from(classrooms)
            .where(and(eq(classrooms.teacherId, actor.id), eq(classrooms.isArchived, false)));
          const otherUsed = new Set<number>();
          for (const r of otherRows) {
            if (Array.isArray(r.defaultCategoryIds)) {
              for (const cid of r.defaultCategoryIds) {
                if (!cls.defaultCategoryIds.includes(cid)) otherUsed.add(Number(cid));
              }
            }
          }
          if (catAccess.allowedCategoryIds) {
            const bad = cleanCats.filter((cid) => !catAccess.allowedCategoryIds!.includes(cid));
            if (bad.length > 0) {
              return res.status(403).json({ message: "Una o más materias no están incluidas en tu plan." });
            }
          }
          if (catAccess.maxCategories !== null && catAccess.maxCategories !== undefined) {
            const combined = new Set([...otherUsed, ...cleanCats]);
            if (combined.size > catAccess.maxCategories) {
              return res.status(403).json({
                message: `Tu plan permite hasta ${catAccess.maxCategories} materia(s) asignables en tus grupos.`,
              });
            }
          }
        }
        patch.defaultCategoryIds = cleanCats;
      }

      const [updated] = await db.update(classrooms).set(patch).where(eq(classrooms.id, id)).returning();
      if (chatPolicyChanged && DuelServer.instance) {
        const activeMembers = await db
          .select({ studentId: classroomMembers.studentId })
          .from(classroomMembers)
          .where(and(eq(classroomMembers.classroomId, id), eq(classroomMembers.status, "active")));
        for (const m of activeMembers) {
          DuelServer.instance.broadcastToUser(m.studentId, { type: "social:refresh" });
        }
      }
      res.json(updated);
    } catch (err) {
      console.error("[teacher/classrooms PATCH]", err);
      res.status(500).json({ message: "Error actualizando el grupo." });
    }
  });

  apiRouter.delete("/teacher/classrooms/:id", requireTeacherOrAdmin, async (req: Request, res: Response) => {
    const actor = (req as any).actor;
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) return res.status(400).json({ message: "ID inválido." });
    try {
      const cls = await getOwnedClassroom({ id: actor.id, role: actor.role }, id);
      if (!cls) return res.status(403).json({ message: "No tienes permiso sobre este grupo." });
      await db.update(classrooms).set({ isArchived: true, joinEnabled: false }).where(eq(classrooms.id, id));
      res.json({ success: true });
    } catch (err) {
      console.error("[teacher/classrooms DELETE]", err);
      res.status(500).json({ message: "Error archivando grupo." });
    }
  });

  apiRouter.post("/teacher/classrooms/:id/regenerate-code", requireTeacherOrAdmin, async (req: Request, res: Response) => {
    const actor = (req as any).actor;
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) return res.status(400).json({ message: "ID inválido." });
    try {
      const cls = await getOwnedClassroom({ id: actor.id, role: actor.role }, id);
      if (!cls) return res.status(403).json({ message: "No tienes permiso sobre este grupo." });
      const newCode = await generateJoinCode("ALM");
      const [updated] = await db.update(classrooms).set({ joinCode: newCode }).where(eq(classrooms.id, id)).returning();
      res.json(updated);
    } catch (err) {
      console.error("[teacher/classrooms regenerate-code]", err);
      res.status(500).json({ message: "Error regenerando código." });
    }
  });

  // Classroom Detail (members, assignments, completion counts, averages)
  apiRouter.get("/teacher/classrooms/:id/detail", requireTeacherOrAdmin, async (req: Request, res: Response) => {
    const actor = (req as any).actor;
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) return res.status(400).json({ message: "ID inválido." });
    try {
      const cls = await getOwnedClassroom({ id: actor.id, role: actor.role }, id);
      if (!cls) return res.status(403).json({ message: "No tienes permiso sobre este grupo." });

      const memberRows = Array.from(
        await db.execute(sql`
          SELECT
            cm.id AS member_id, cm.student_id, cm.status, cm.joined_at,
            u.name, u.username, u.email, u.tour_status,
            (SELECT ROUND(AVG(sp.score)::numeric, 1)
             FROM student_progress sp
             WHERE sp.user_id = u.id AND sp.status = 'completed') AS avg_score,
            (SELECT COUNT(*)::int
             FROM student_progress sp
             WHERE sp.user_id = u.id AND sp.status = 'completed') AS completed_count,
            (SELECT MAX(sp.completed_at)
             FROM student_progress sp
             WHERE sp.user_id = u.id) AS last_activity_at
          FROM classroom_members cm
          JOIN users u ON u.id = cm.student_id
          WHERE cm.classroom_id = ${id} AND cm.status IN ('active', 'pending')
          ORDER BY cm.status ASC, u.name ASC
        `)
      ) as any[];

      const memberIds = memberRows.map((m) => Number(m.student_id));
      const catRows =
        memberIds.length > 0
          ? await db
              .select({ userId: userCategories.userId, categoryId: userCategories.categoryId })
              .from(userCategories)
              .where(inArray(userCategories.userId, memberIds))
          : [];
      const catsByUser = new Map<number, number[]>();
      for (const r of catRows) {
        const list = catsByUser.get(r.userId) || [];
        list.push(r.categoryId);
        catsByUser.set(r.userId, list);
      }

      const activeMemberIds = memberRows.filter((m) => m.status === "active").map((m) => Number(m.student_id));

      const assignmentRows = Array.from(
        await db.execute(sql`
          SELECT
            ca.id, ca.quiz_id, ca.response_mode, ca.due_at, ca.notes, ca.created_at,
            q.title AS quiz_title, q.category_id, q.difficulty, q.total_questions,
            c.name AS category_name
          FROM classroom_assignments ca
          JOIN quizzes q ON q.id = ca.quiz_id
          LEFT JOIN categories c ON c.id = q.category_id
          WHERE ca.classroom_id = ${id}
          ORDER BY ca.created_at DESC
        `)
      ) as any[];

      const completedCountsMap = new Map<number, number>();
      if (activeMemberIds.length > 0 && assignmentRows.length > 0) {
        const qIds = assignmentRows.map((a) => Number(a.quiz_id));
        const progRows = Array.from(
          await db.execute(sql`
            SELECT sp.quiz_id, COUNT(DISTINCT sp.user_id)::int AS cnt
            FROM student_progress sp
            WHERE sp.status = 'completed'
              AND sp.user_id IN (${sql.join(activeMemberIds.map((uid) => sql`${uid}`), sql`, `)})
              AND sp.quiz_id IN (${sql.join(qIds.map((qid) => sql`${qid}`), sql`, `)})
            GROUP BY sp.quiz_id
          `)
        ) as any[];
        for (const p of progRows) completedCountsMap.set(Number(p.quiz_id), Number(p.cnt));
      }

      res.json({
        classroom: cls,
        members: memberRows.map((m) => {
          const streak = (m.tour_status && typeof m.tour_status === "object") ? (m.tour_status as any).globalStreak?.current || 0 : 0;
          return {
            memberId: Number(m.member_id),
            studentId: Number(m.student_id),
            status: m.status,
            joinedAt: m.joined_at,
            name: m.name,
            username: m.username,
            email: m.email,
            avgScore: m.avg_score != null ? Number(m.avg_score) : null,
            completedCount: Number(m.completed_count || 0),
            lastActivityAt: m.last_activity_at || null,
            streak: Number(streak || 0),
            categoryIds: catsByUser.get(Number(m.student_id)) || [],
            isOnline: DuelServer.instance?.isUserOnline(Number(m.student_id)) || false,
          };
        }),
        assignments: assignmentRows.map((a) => ({
          id: Number(a.id),
          quizId: Number(a.quiz_id),
          quizTitle: a.quiz_title,
          categoryId: Number(a.category_id),
          categoryName: a.category_name || "",
          difficulty: a.difficulty,
          totalQuestions: Number(a.total_questions || 0),
          responseMode: a.response_mode,
          dueAt: a.due_at,
          notes: a.notes,
          createdAt: a.created_at,
          completedCount: completedCountsMap.get(Number(a.quiz_id)) || 0,
          totalMembers: activeMemberIds.length,
        })),
      });
    } catch (err) {
      console.error("[teacher/classrooms/:id/detail]", err);
      res.status(500).json({ message: "Error cargando detalle del grupo." });
    }
  });

  // Approve or remove a member
  apiRouter.patch("/teacher/classrooms/:id/members/:studentId", requireTeacherOrAdmin, async (req: Request, res: Response) => {
    const actor = (req as any).actor;
    const classroomId = Number(req.params.id);
    const studentId = Number(req.params.studentId);
    const { status } = req.body || {};

    if (!["active", "removed"].includes(status)) {
      return res.status(400).json({ message: "Estado inválido." });
    }
    try {
      const cls = await getOwnedClassroom({ id: actor.id, role: actor.role }, classroomId);
      if (!cls) return res.status(403).json({ message: "No tienes permiso sobre este grupo." });

      if (status === "active") {
        const result = await enrollStudentInClassroom(classroomId, studentId, { skipApproval: true });
        if (!result.ok) return res.status(result.code).json({ message: result.message });
        if (DuelServer.instance) {
          DuelServer.instance.broadcastToUser(cls.teacherId, { type: "social:refresh" });
          DuelServer.instance.broadcastToUser(studentId, { type: "social:refresh" });
        }
        return res.json({ success: true, status: "active" });
      }

      await db
        .update(classroomMembers)
        .set({ status: "removed" })
        .where(and(eq(classroomMembers.classroomId, classroomId), eq(classroomMembers.studentId, studentId)));

      if (DuelServer.instance) {
        DuelServer.instance.broadcastToUser(cls.teacherId, { type: "social:refresh" });
        DuelServer.instance.broadcastToUser(studentId, { type: "social:refresh" });
      }

      res.json({ success: true, status: "removed" });
    } catch (err) {
      console.error("[teacher/classrooms member PATCH]", err);
      res.status(500).json({ message: "Error actualizando estudiante." });
    }
  });

  // Adjust categories for an individual student (respecting teacher's allowed categories)
  apiRouter.post("/teacher/classrooms/:id/members/:studentId/categories", requireTeacherOrAdmin, async (req: Request, res: Response) => {
    const actor = (req as any).actor;
    const classroomId = Number(req.params.id);
    const studentId = Number(req.params.studentId);
    const addIds: number[] = Array.isArray(req.body?.addCategoryIds) ? req.body.addCategoryIds.map(Number) : [];
    const removeIds: number[] = Array.isArray(req.body?.removeCategoryIds) ? req.body.removeCategoryIds.map(Number) : [];

    try {
      const cls = await getOwnedClassroom({ id: actor.id, role: actor.role }, classroomId);
      if (!cls) return res.status(403).json({ message: "No tienes permiso sobre este grupo." });

      if (actor.role === "teacher" && addIds.length > 0) {
        const access = await getTeacherEffectiveCategoryAccess(actor.id);
        if (access.allowedCategoryIds) {
          const disallowed = addIds.filter((cid) => !access.allowedCategoryIds!.includes(cid));
          if (disallowed.length > 0) {
            return res.status(403).json({ message: "Una o más materias no están autorizadas en tu plan." });
          }
        }
      }

      if (addIds.length > 0) {
        await assignCategoriesAdditive(studentId, addIds);
      }
      if (removeIds.length > 0) {
        await db
          .delete(userCategories)
          .where(and(eq(userCategories.userId, studentId), inArray(userCategories.categoryId, removeIds)));
      }

      const updated = await db
        .select({ categoryId: userCategories.categoryId })
        .from(userCategories)
        .where(eq(userCategories.userId, studentId));

      res.json({ success: true, categoryIds: updated.map((r) => r.categoryId) });
    } catch (err) {
      console.error("[teacher student categories POST]", err);
      res.status(500).json({ message: "Error actualizando materias del estudiante." });
    }
  });

  // Assign a quiz to the entire classroom (or subset of students)
  apiRouter.post("/teacher/classrooms/:id/assignments", requireTeacherOrAdmin, async (req: Request, res: Response) => {
    const actor = (req as any).actor;
    const classroomId = Number(req.params.id);
    const { quizId, responseMode, dueAt, notes, studentIds } = req.body || {};

    if (!quizId || isNaN(Number(quizId))) {
      return res.status(400).json({ message: "Debes seleccionar un cuestionario." });
    }
    try {
      const cls = await getOwnedClassroom({ id: actor.id, role: actor.role }, classroomId);
      if (!cls) return res.status(403).json({ message: "No tienes permiso sobre este grupo." });

      const quiz = await storage.getQuiz(Number(quizId));
      if (!quiz) return res.status(404).json({ message: "Cuestionario no encontrado." });

      const mode = responseMode === "direct_input" ? "direct_input" : "multiple_choice";

      const [assignment] = await db
        .insert(classroomAssignments)
        .values({
          classroomId,
          teacherId: actor.id,
          quizId: quiz.id,
          responseMode: mode,
          dueAt: dueAt ? new Date(dueAt).toISOString() : null,
          notes: notes?.trim() || null,
        })
        .returning();

      // Determine recipients
      const activeMembers = await db
        .select({ studentId: classroomMembers.studentId })
        .from(classroomMembers)
        .where(and(eq(classroomMembers.classroomId, classroomId), eq(classroomMembers.status, "active")));
      const memberSet = new Set(activeMembers.map((m) => m.studentId));

      const targets =
        Array.isArray(studentIds) && studentIds.length > 0
          ? studentIds.map(Number).filter((sid) => memberSet.has(sid))
          : Array.from(memberSet);

      for (const sid of targets) {
        await db
          .insert(userQuizzes)
          .values({ userId: sid, quizId: quiz.id, responseMode: mode })
          .onConflictDoNothing();
      }

      res.status(201).json({ success: true, assignment, assignedCount: targets.length });
    } catch (err) {
      console.error("[teacher/assignments POST]", err);
      res.status(500).json({ message: "Error asignando actividad al grupo." });
    }
  });

  apiRouter.delete("/teacher/classrooms/:id/assignments/:assignmentId", requireTeacherOrAdmin, async (req: Request, res: Response) => {
    const actor = (req as any).actor;
    const classroomId = Number(req.params.id);
    const assignmentId = Number(req.params.assignmentId);
    try {
      const cls = await getOwnedClassroom({ id: actor.id, role: actor.role }, classroomId);
      if (!cls) return res.status(403).json({ message: "No tienes permiso sobre este grupo." });

      await db
        .delete(classroomAssignments)
        .where(and(eq(classroomAssignments.id, assignmentId), eq(classroomAssignments.classroomId, classroomId)));

      res.json({ success: true });
    } catch (err) {
      console.error("[teacher/assignments DELETE]", err);
      res.status(500).json({ message: "Error eliminando asignación." });
    }
  });

  // Gradebook matrix (Students x Assignments)
  apiRouter.get("/teacher/classrooms/:id/gradebook", requireTeacherOrAdmin, async (req: Request, res: Response) => {
    const actor = (req as any).actor;
    const classroomId = Number(req.params.id);
    try {
      const cls = await getOwnedClassroom({ id: actor.id, role: actor.role }, classroomId);
      if (!cls) return res.status(403).json({ message: "No tienes permiso sobre este grupo." });

      const students = Array.from(
        await db.execute(sql`
          SELECT u.id, u.name, u.username
          FROM classroom_members cm
          JOIN users u ON u.id = cm.student_id
          WHERE cm.classroom_id = ${classroomId} AND cm.status = 'active'
          ORDER BY u.name ASC
        `)
      ) as any[];

      const assignments = Array.from(
        await db.execute(sql`
          SELECT ca.id, ca.quiz_id, ca.due_at, q.title AS quiz_title
          FROM classroom_assignments ca
          JOIN quizzes q ON q.id = ca.quiz_id
          WHERE ca.classroom_id = ${classroomId}
          ORDER BY ca.created_at ASC
        `)
      ) as any[];

      const studentIds = students.map((s) => Number(s.id));
      const quizIds = assignments.map((a) => Number(a.quiz_id));

      const cells: Record<number, Record<number, { status: string; score: number | null; progressId: number | null; completedAt: string | null }>> = {};
      for (const sid of studentIds) cells[sid] = {};

      if (studentIds.length > 0 && quizIds.length > 0) {
        const progRows = Array.from(
          await db.execute(sql`
            SELECT DISTINCT ON (sp.user_id, sp.quiz_id)
              sp.id AS progress_id, sp.user_id, sp.quiz_id, sp.status, sp.score, sp.completed_at
            FROM student_progress sp
            WHERE sp.user_id IN (${sql.join(studentIds.map((id) => sql`${id}`), sql`, `)})
              AND sp.quiz_id IN (${sql.join(quizIds.map((id) => sql`${id}`), sql`, `)})
            ORDER BY sp.user_id, sp.quiz_id, (sp.status = 'completed') DESC, sp.id DESC
          `)
        ) as any[];

        for (const p of progRows) {
          const sid = Number(p.user_id);
          const qid = Number(p.quiz_id);
          if (!cells[sid]) cells[sid] = {};
          cells[sid][qid] = {
            status: p.status,
            score: p.score != null ? Number(p.score) : null,
            progressId: Number(p.progress_id),
            completedAt: p.completed_at || null,
          };
        }
      }

      res.json({
        classroomName: cls.name,
        students: students.map((s) => ({ id: Number(s.id), name: s.name, username: s.username })),
        assignments: assignments.map((a) => ({
          id: Number(a.id),
          quizId: Number(a.quiz_id),
          quizTitle: a.quiz_title,
          dueAt: a.due_at,
        })),
        cells,
      });
    } catch (err) {
      console.error("[teacher/gradebook]", err);
      res.status(500).json({ message: "Error cargando libro de notas." });
    }
  });

  // Error Radar for classroom
  apiRouter.get("/teacher/classrooms/:id/error-radar", requireTeacherOrAdmin, async (req: Request, res: Response) => {
    const actor = (req as any).actor;
    const classroomId = Number(req.params.id);
    try {
      const cls = await getOwnedClassroom({ id: actor.id, role: actor.role }, classroomId);
      if (!cls) return res.status(403).json({ message: "No tienes permiso sobre este grupo." });

      const activeMembers = await db
        .select({ studentId: classroomMembers.studentId })
        .from(classroomMembers)
        .where(and(eq(classroomMembers.classroomId, classroomId), eq(classroomMembers.status, "active")));
      const studentIds = activeMembers.map((m) => m.studentId);
      if (studentIds.length === 0) return res.json({ totalMembers: 0, topics: [] });

      const rows = Array.from(
        await db.execute(sql`
          SELECT
            q.id AS quiz_id,
            q.title AS quiz_title,
            q.category_id,
            c.name AS category_name,
            COUNT(DISTINCT sp.user_id) FILTER (WHERE sa.is_correct = false)::int AS students_missed,
            COUNT(*) FILTER (WHERE sa.is_correct = false)::int AS wrong_answers,
            COUNT(*)::int AS total_answers
          FROM student_answers sa
          JOIN student_progress sp ON sp.id = sa.progress_id
          JOIN quizzes q ON q.id = sp.quiz_id
          LEFT JOIN categories c ON c.id = q.category_id
          WHERE sp.user_id IN (${sql.join(studentIds.map((id) => sql`${id}`), sql`, `)})
          GROUP BY q.id, q.title, q.category_id, c.name
          HAVING COUNT(*) FILTER (WHERE sa.is_correct = false) > 0
          ORDER BY students_missed DESC, wrong_answers DESC
          LIMIT 20
        `)
      ) as any[];

      res.json({
        totalMembers: studentIds.length,
        topics: rows.map((r) => ({
          quizId: Number(r.quiz_id),
          quizTitle: r.quiz_title,
          categoryId: Number(r.category_id),
          categoryName: r.category_name || "",
          studentsMissed: Number(r.students_missed),
          wrongAnswers: Number(r.wrong_answers),
          totalAnswers: Number(r.total_answers),
          errorRate: r.total_answers > 0 ? Math.round((Number(r.wrong_answers) / Number(r.total_answers)) * 100) : 0,
        })),
      });
    } catch (err) {
      console.error("[teacher/error-radar]", err);
      res.status(500).json({ message: "Error calculando radar de errores." });
    }
  });

  // Coordinator institutional overview
  apiRouter.get("/teacher/school-overview", requireTeacherOrAdmin, async (req: Request, res: Response) => {
    const actor = (req as any).actor;
    try {
      let schoolId: number | null = null;
      if (actor.role === "admin" && req.query.schoolId) {
        schoolId = Number(req.query.schoolId);
      } else {
        const [profile] = await db
          .select()
          .from(teacherProfiles)
          .where(eq(teacherProfiles.userId, actor.id))
          .limit(1);
        if (!profile?.isSchoolCoordinator || !profile.schoolId) {
          return res.status(403).json({ message: "Esta vista es exclusiva para el coordinador del colegio." });
        }
        schoolId = profile.schoolId;
      }

      const [school] = await db.select().from(schools).where(eq(schools.id, schoolId)).limit(1);
      if (!school) return res.status(404).json({ message: "Colegio no encontrado." });

      const teachers = Array.from(
        await db.execute(sql`
          SELECT u.id, u.name, u.username, u.email, tp.is_school_coordinator, tp.is_active,
                 (SELECT COUNT(*)::int FROM classrooms c WHERE c.teacher_id = u.id AND c.is_archived = false) AS classroom_count,
                 (SELECT COUNT(DISTINCT cm.student_id)::int
                  FROM classroom_members cm JOIN classrooms c ON c.id = cm.classroom_id
                  WHERE c.teacher_id = u.id AND c.is_archived = false AND cm.status = 'active') AS student_count
          FROM teacher_profiles tp
          JOIN users u ON u.id = tp.user_id
          WHERE tp.school_id = ${schoolId}
          ORDER BY tp.is_school_coordinator DESC, u.name
        `)
      ) as any[];

      const groupRows = Array.from(
        await db.execute(sql`
          SELECT c.id, c.name, c.grade, u.name AS teacher_name,
                 (SELECT COUNT(*)::int FROM classroom_members cm WHERE cm.classroom_id = c.id AND cm.status = 'active') AS student_count,
                 (SELECT COUNT(*)::int FROM classroom_assignments ca WHERE ca.classroom_id = c.id) AS assignment_count,
                 (SELECT ROUND(AVG(sp.score)::numeric, 1)
                  FROM student_progress sp
                  JOIN classroom_members cm ON cm.student_id = sp.user_id AND cm.classroom_id = c.id AND cm.status = 'active'
                  WHERE sp.status = 'completed') AS avg_score
          FROM classrooms c
          JOIN users u ON u.id = c.teacher_id
          LEFT JOIN teacher_profiles tp ON tp.user_id = c.teacher_id
          WHERE (c.school_id = ${schoolId} OR tp.school_id = ${schoolId}) AND c.is_archived = false
          ORDER BY c.name
        `)
      ) as any[];

      const uniqueStudents = await getSchoolUniqueStudentCount(schoolId);

      // Consolidated error radar for entire school
      const errorRows = Array.from(
        await db.execute(sql`
          SELECT
            q.id AS quiz_id, q.title AS quiz_title, c2.name AS category_name,
            COUNT(DISTINCT sp.user_id) FILTER (WHERE sa.is_correct = false)::int AS students_missed,
            COUNT(*) FILTER (WHERE sa.is_correct = false)::int AS wrong_answers,
            COUNT(*)::int AS total_answers
          FROM student_answers sa
          JOIN student_progress sp ON sp.id = sa.progress_id
          JOIN quizzes q ON q.id = sp.quiz_id
          LEFT JOIN categories c2 ON c2.id = q.category_id
          WHERE sp.user_id IN (
            SELECT DISTINCT cm.student_id
            FROM classroom_members cm
            JOIN classrooms cl ON cl.id = cm.classroom_id
            LEFT JOIN teacher_profiles tp ON tp.user_id = cl.teacher_id
            WHERE (cl.school_id = ${schoolId} OR tp.school_id = ${schoolId})
              AND cl.is_archived = false AND cm.status = 'active'
          )
          GROUP BY q.id, q.title, c2.name
          HAVING COUNT(*) FILTER (WHERE sa.is_correct = false) > 0
          ORDER BY students_missed DESC, wrong_answers DESC
          LIMIT 15
        `)
      ) as any[];

      res.json({
        school: { ...school, active: isSchoolActive(school) },
        uniqueStudents,
        teachers: teachers.map((t) => ({
          id: Number(t.id),
          name: t.name,
          username: t.username,
          email: t.email,
          isSchoolCoordinator: Boolean(t.is_school_coordinator),
          isActive: Boolean(t.is_active),
          classroomCount: Number(t.classroom_count || 0),
          studentCount: Number(t.student_count || 0),
        })),
        classrooms: groupRows.map((g) => ({
          id: Number(g.id),
          name: g.name,
          grade: g.grade,
          teacherName: g.teacher_name,
          studentCount: Number(g.student_count || 0),
          assignmentCount: Number(g.assignment_count || 0),
          avgScore: g.avg_score != null ? Number(g.avg_score) : null,
        })),
        errorRadar: errorRows.map((r) => ({
          quizId: Number(r.quiz_id),
          quizTitle: r.quiz_title,
          categoryName: r.category_name || "",
          studentsMissed: Number(r.students_missed),
          wrongAnswers: Number(r.wrong_answers),
          errorRate: r.total_answers > 0 ? Math.round((Number(r.wrong_answers) / Number(r.total_answers)) * 100) : 0,
        })),
      });
    } catch (err) {
      console.error("[teacher/school-overview]", err);
      res.status(500).json({ message: "Error cargando vista del colegio." });
    }
  });

  // Scoped submissions for Teacher grading view (Calificar.tsx)
  apiRouter.get("/teacher/submissions", requireTeacherOrAdmin, async (req: Request, res: Response) => {
    const actor = (req as any).actor;
    try {
      const accessible = await getAccessibleStudentIds({ id: actor.id, role: actor.role });
      if (accessible !== null && accessible.size === 0) return res.json([]);

      const filterSql =
        accessible === null
          ? sql`TRUE`
          : sql`qs.user_id IN (${sql.join(Array.from(accessible).map((id) => sql`${id}`), sql`, `)})`;

      const rows = Array.from(
        await db.execute(sql`
          SELECT
            qs.id AS sub_id, qs.progress_id, qs.user_id, qs.quiz_id, qs.score,
            qs.completed_at, qs.reviewed,
            sp.time_spent, sp.score AS sp_score,
            q.title AS quiz_title,
            u.name AS user_name
          FROM quiz_submissions qs
          JOIN student_progress sp ON sp.id = qs.progress_id
          JOIN quizzes q ON q.id = qs.quiz_id
          JOIN users u ON u.id = qs.user_id
          WHERE ${filterSql}
          ORDER BY qs.reviewed ASC NULLS FIRST, qs.completed_at DESC
        `)
      ) as any[];

      res.json(
        rows.map((r) => ({
          progress: {
            id: Number(r.progress_id),
            userId: Number(r.user_id),
            timeSpent: Number(r.time_spent || 0),
            score: Number(r.sp_score ?? r.score ?? 0),
          },
          quiz: { id: Number(r.quiz_id), title: r.quiz_title },
          user: { id: Number(r.user_id), name: r.user_name },
          completedAt: r.completed_at,
          reviewed: Boolean(r.reviewed),
        }))
      );
    } catch (err) {
      console.error("[teacher/submissions GET]", err);
      res.status(500).json({ message: "Error cargando entregas." });
    }
  });

  apiRouter.patch("/teacher/submissions/:progressId/reviewed", requireTeacherOrAdmin, async (req: Request, res: Response) => {
    const actor = (req as any).actor;
    const progressId = Number(req.params.progressId);
    try {
      const progress = await storage.getStudentProgressById(progressId);
      if (!progress) return res.status(404).json({ message: "Progreso no encontrado." });
      if (actor.role !== "admin" && !(await canTeacherManageStudent(actor.id, progress.userId))) {
        return res.status(403).json({ message: "No autorizado para calificar este estudiante." });
      }
      await db.update(quizSubmissions).set({ reviewed: true }).where(eq(quizSubmissions.progressId, progressId));
      res.json({ success: true });
    } catch (err) {
      console.error("[teacher/submissions PATCH]", err);
      res.status(500).json({ message: "Error marcando entrega como revisada." });
    }
  });

  apiRouter.delete("/teacher/submissions/:progressId", requireTeacherOrAdmin, async (req: Request, res: Response) => {
    const actor = (req as any).actor;
    const progressId = Number(req.params.progressId);
    try {
      const progress = await storage.getStudentProgressById(progressId);
      if (!progress) return res.status(404).json({ message: "Progreso no encontrado." });
      if (actor.role !== "admin" && !(await canTeacherManageStudent(actor.id, progress.userId))) {
        return res.status(403).json({ message: "No autorizado." });
      }
      await db.delete(quizSubmissions).where(eq(quizSubmissions.progressId, progressId));
      res.json({ success: true });
    } catch (err) {
      console.error("[teacher/submissions DELETE]", err);
      res.status(500).json({ message: "Error descartando entrega." });
    }
  });

  // =========================================================================
  // FASE 4: CUESTIONARIOS PRIVADOS, RETOS DE GRUPO Y ALTA MASIVA
  // =========================================================================

  apiRouter.get("/teacher/students", requireTeacherOrAdmin, async (req: Request, res: Response) => {
    const actor = (req as any).actor;
    try {
      const rows = Array.from(
        await db.execute(sql`
          SELECT
            u.id, u.name, u.username, u.email, u.role, u.hint_credits,
            ARRAY_AGG(DISTINCT cm.classroom_id) AS classroom_ids,
            ARRAY_AGG(DISTINCT c.name) AS classroom_names
          FROM classroom_members cm
          JOIN classrooms c ON c.id = cm.classroom_id AND c.is_archived = false
          JOIN users u ON u.id = cm.student_id
          WHERE cm.status = 'active'
            AND ${actor.role === "admin" ? sql`TRUE` : sql`c.teacher_id = ${actor.id}`}
          GROUP BY u.id, u.name, u.username, u.email, u.role, u.hint_credits
          ORDER BY u.name ASC
        `)
      ) as any[];
      res.json(
        rows.map((r) => ({
          id: Number(r.id),
          name: r.name,
          username: r.username,
          email: r.email,
          role: r.role,
          hintCredits: Number(r.hint_credits || 0),
          classroomIds: Array.isArray(r.classroom_ids) ? r.classroom_ids.map(Number) : [],
          classroomNames: Array.isArray(r.classroom_names) ? r.classroom_names : [],
          isOnline: DuelServer.instance?.isUserOnline(Number(r.id)) || false,
        }))
      );
    } catch (err) {
      console.error("[teacher/students GET]", err);
      res.status(500).json({ message: "Error cargando estudiantes." });
    }
  });

  apiRouter.post("/teacher/classrooms/:id/announce", requireTeacherOrAdmin, async (req: Request, res: Response) => {
    const actor = (req as any).actor;
    const classroomId = Number(req.params.id);
    if (!Number.isFinite(classroomId)) return res.status(400).json({ message: "ID inválido." });
    const rawContent = String(req.body?.content || "").trim();
    if (!rawContent || rawContent.length > 1500) {
      return res.status(400).json({ message: "El anuncio debe tener entre 1 y 1500 caracteres." });
    }
    try {
      const cls = await getOwnedClassroom({ id: actor.id, role: actor.role }, classroomId);
      if (!cls) return res.status(403).json({ message: "No tienes permiso sobre este grupo." });

      const activeMembers = await db
        .select({ studentId: classroomMembers.studentId })
        .from(classroomMembers)
        .where(and(eq(classroomMembers.classroomId, classroomId), eq(classroomMembers.status, "active")));

      const formatted = `📢 [${cls.name}]: ${rawContent}`;
      let sentCount = 0;
      for (const m of activeMembers) {
        const msg = await storage.saveChatMessage(actor.id, m.studentId, formatted);
        sentCount++;
        if (DuelServer.instance) {
          DuelServer.instance.broadcastToUser(m.studentId, { type: "chat:receive", payload: msg });
          DuelServer.instance.broadcastToUser(actor.id, { type: "chat:receive", payload: msg });
        }
      }
      res.json({ success: true, sentCount });
    } catch (err) {
      console.error("[teacher/classrooms/:id/announce]", err);
      res.status(500).json({ message: "Error enviando anuncio al grupo." });
    }
  });

  apiRouter.get("/teacher/managed-challenges", requireTeacherOrAdmin, async (req: Request, res: Response) => {
    const actor = (req as any).actor;
    try {
      let list: any[];
      if (actor.role === "admin") {
        const rows = await db.select().from(managedChallenges).orderBy(desc(managedChallenges.id));
        if (rows.length === 0) {
          list = [];
        } else {
          const allParticipants = await db
            .select({
              id: managedChallengeParticipants.id,
              challengeId: managedChallengeParticipants.challengeId,
              userId: managedChallengeParticipants.userId,
              status: managedChallengeParticipants.status,
              score: managedChallengeParticipants.score,
              rank: managedChallengeParticipants.rank,
              pointsHandicap: managedChallengeParticipants.pointsHandicap,
              timeHandicap: managedChallengeParticipants.timeHandicap,
              finishedAt: managedChallengeParticipants.finishedAt,
              user: {
                id: users.id,
                name: users.name,
                username: users.username,
              },
            })
            .from(managedChallengeParticipants)
            .innerJoin(users, eq(managedChallengeParticipants.userId, users.id))
            .where(inArray(managedChallengeParticipants.challengeId, rows.map((r) => r.id)));

          const byChallenge = new Map<number, any[]>();
          for (const p of allParticipants) {
            const group = byChallenge.get(p.challengeId);
            if (group) group.push(p);
            else byChallenge.set(p.challengeId, [p]);
          }
          list = rows.map((ch) => ({
            ...ch,
            participants: byChallenge.get(ch.id) || [],
          }));
        }
      } else {
        list = await storage.getManagedChallengesByAdmin(actor.id);
      }
      res.json([...list].sort((a: any, b: any) => b.id - a.id));
    } catch (err) {
      console.error("[teacher/managed-challenges]", err);
      res.status(500).json({ message: "Error cargando retos del profesor." });
    }
  });

  apiRouter.delete("/teacher/managed-challenges", requireTeacherOrAdmin, async (req: Request, res: Response) => {
    const actor = (req as any).actor;
    try {
      await storage.deleteAllManagedChallenges(actor.id);
      res.json({ message: "Historial borrado completamente" });
    } catch (err) {
      console.error("[teacher/managed-challenges DELETE]", err);
      res.status(500).json({ message: "Error al borrar el historial." });
    }
  });

  apiRouter.post("/teacher/classrooms/:id/bulk-students", requireTeacherOrAdmin, async (req: Request, res: Response) => {
    const actor = (req as any).actor;
    const classroomId = Number(req.params.id);
    const rawNames: unknown = req.body?.names;
    const names = Array.isArray(rawNames)
      ? rawNames.map((n) => String(n || "").trim()).filter((n) => n.length >= 2)
      : [];

    if (names.length === 0) {
      return res.status(400).json({ message: "Escribe al menos un nombre de estudiante." });
    }
    if (names.length > 60) {
      return res.status(400).json({ message: "Máximo 60 estudiantes por tanda." });
    }

    try {
      const cls = await getOwnedClassroom({ id: actor.id, role: actor.role }, classroomId);
      if (!cls) return res.status(403).json({ message: "No tienes permiso sobre este grupo." });

      if (actor.role === "teacher") {
        const profile = await getTeacherProfileWithSchool(actor.id);
        if (!profile || !profile.licenseActive) {
          return res.status(403).json({ message: "Tu licencia docente no está vigente." });
        }
        if (profile.effectiveMaxStudents !== null && profile.effectiveMaxStudents !== undefined) {
          const remaining = profile.effectiveMaxStudents - profile.usedStudents;
          if (names.length > remaining) {
            return res.status(403).json({
              message: `Solo tienes ${Math.max(0, remaining)} cupo(s) disponible(s) de ${profile.effectiveMaxStudents}.`,
            });
          }
        }
      }

      const createdCredentials: { id: number; name: string; username: string; password: string }[] = [];

      for (const fullName of names) {
        const base = sanitizeSlug(fullName);
        let username = `${base}.${crypto.randomInt(10, 99)}`;
        for (let attempt = 0; attempt < 10; attempt++) {
          const exists = await storage.getUserByUsername(username);
          if (!exists) break;
          username = `${base}.${crypto.randomInt(100, 9999)}`;
        }
        const password = randomTempPassword();
        const email = `${username}@clase.alanmath.local`;

        const newUser = await storage.createUser({
          name: fullName,
          username,
          email,
          password: hashPassword(password),
          role: "student",
        });

        await enrollStudentInClassroom(classroomId, newUser.id, { skipApproval: true });
        createdCredentials.push({ id: newUser.id, name: fullName, username, password });
      }
      if (createdCredentials.length > 0 && DuelServer.instance) {
        DuelServer.instance.broadcastToUser(cls.teacherId, { type: "social:refresh" });
      }

      res.status(201).json({ success: true, students: createdCredentials });
    } catch (err) {
      console.error("[teacher/bulk-students]", err);
      res.status(500).json({ message: "Error creando estudiantes en lote." });
    }
  });

  // Private quizzes authored by the teacher
  apiRouter.get("/teacher/quizzes", requireTeacherOrAdmin, async (req: Request, res: Response) => {
    const actor = (req as any).actor;
    try {
      const rows = Array.from(
        await db.execute(sql`
          SELECT q.*, c.name AS category_name,
                 (SELECT COUNT(*)::int FROM questions qu WHERE qu.quiz_id = q.id) AS actual_questions
          FROM quizzes q
          LEFT JOIN categories c ON c.id = q.category_id
          WHERE q.created_by_user_id = ${actor.id}
          ORDER BY q.id DESC
        `)
      ) as any[];
      res.json(
        rows.map((r) => ({
          id: Number(r.id),
          title: r.title,
          description: r.description,
          categoryId: Number(r.category_id),
          categoryName: r.category_name || "",
          difficulty: r.difficulty,
          timeLimit: Number(r.time_limit || 20),
          totalQuestions: Number(r.actual_questions || r.total_questions || 0),
          isAiGenerated: Boolean(r.is_ai_generated),
          isPublic: Boolean(r.is_public),
        }))
      );
    } catch (err) {
      console.error("[teacher/quizzes GET]", err);
      res.status(500).json({ message: "Error cargando tus cuestionarios." });
    }
  });

  apiRouter.post("/teacher/quizzes", requireTeacherOrAdmin, async (req: Request, res: Response) => {
    const actor = (req as any).actor;
    const { title, description, categoryId, difficulty, timeLimit, questions: qs } = req.body || {};

    if (!title || !categoryId) {
      return res.status(400).json({ message: "Título y materia son obligatorios." });
    }

    try {
      if (actor.role === "teacher") {
        const profile = await getTeacherProfileWithSchool(actor.id);
        if (!profile?.licenseActive) {
          return res.status(403).json({ message: "Tu licencia docente no está vigente." });
        }
        if (!profile.canCreateQuizzes) {
          return res.status(403).json({ message: "No tienes permiso para crear cuestionarios propios." });
        }
      }

      const incomingQuestions = Array.isArray(qs) ? qs : [];
      const [createdQuiz] = await db
        .insert(quizzes)
        .values({
          title: String(title).trim(),
          description: description ? String(description).trim() : "Cuestionario creado por el profesor.",
          categoryId: Number(categoryId),
          subcategoryId: null,
          timeLimit: Number(timeLimit) || 20,
          difficulty: difficulty || "intermediate",
          totalQuestions: incomingQuestions.length,
          isPublic: false,
          isVerified: false,
          isAiGenerated: false,
          createdByUserId: actor.id,
        })
        .returning();

      for (const q of incomingQuestions) {
        if (!q?.content) continue;
        const [createdQ] = await db
          .insert(questionsTable)
          .values({
            quizId: createdQuiz.id,
            content: String(q.content),
            type: "multiple_choice",
            difficulty: Number(q.difficulty) || 2,
            points: Number(q.points) || 5,
            explanation: q.explanation || null,
          })
          .returning();

        const opts = Array.isArray(q.answers) ? q.answers : [];
        for (const opt of opts) {
          if (!opt?.content) continue;
          await db.insert(answersTable).values({
            questionId: createdQ.id,
            content: String(opt.content),
            isCorrect: Boolean(opt.isCorrect),
            explanation: opt.explanation || null,
          });
        }
      }

      res.status(201).json({ success: true, quiz: createdQuiz });
    } catch (err) {
      console.error("[teacher/quizzes POST]", err);
      res.status(500).json({ message: "Error creando cuestionario." });
    }
  });

  apiRouter.get("/teacher/quizzes/:id", requireTeacherOrAdmin, async (req: Request, res: Response) => {
    const actor = (req as any).actor;
    const quizId = Number(req.params.id);
    if (!Number.isFinite(quizId)) return res.status(400).json({ message: "ID inválido." });
    try {
      const quiz = await storage.getQuiz(quizId);
      if (!quiz) return res.status(404).json({ message: "Cuestionario no encontrado." });
      if (actor.role !== "admin" && quiz.createdByUserId !== actor.id) {
        return res.status(403).json({ message: "Solo puedes editar tus propios cuestionarios." });
      }
      const qRows = await db.select().from(questionsTable).where(eq(questionsTable.quizId, quizId));
      const enriched = await Promise.all(
        qRows.map(async (q) => {
          const ansRows = await db.select().from(answersTable).where(eq(answersTable.questionId, q.id));
          return { ...q, answers: ansRows };
        })
      );
      res.json({ ...quiz, questions: enriched });
    } catch (err) {
      console.error("[teacher/quizzes/:id GET]", err);
      res.status(500).json({ message: "Error cargando cuestionario." });
    }
  });

  apiRouter.put("/teacher/quizzes/:id", requireTeacherOrAdmin, async (req: Request, res: Response) => {
    const actor = (req as any).actor;
    const quizId = Number(req.params.id);
    if (!Number.isFinite(quizId)) return res.status(400).json({ message: "ID inválido." });
    try {
      const quiz = await storage.getQuiz(quizId);
      if (!quiz) return res.status(404).json({ message: "Cuestionario no encontrado." });
      if (actor.role !== "admin" && quiz.createdByUserId !== actor.id) {
        return res.status(403).json({ message: "Solo puedes editar tus propios cuestionarios." });
      }
      const { title, description, categoryId, difficulty, timeLimit } = req.body || {};
      const patch: any = {};
      if (title !== undefined) patch.title = String(title).trim();
      if (description !== undefined) patch.description = String(description).trim();
      if (categoryId !== undefined) patch.categoryId = Number(categoryId);
      if (difficulty !== undefined) patch.difficulty = String(difficulty);
      if (timeLimit !== undefined) patch.timeLimit = Number(timeLimit) || 20;

      const [updated] = await db.update(quizzes).set(patch).where(eq(quizzes.id, quizId)).returning();
      res.json({ success: true, quiz: updated });
    } catch (err) {
      console.error("[teacher/quizzes/:id PUT]", err);
      res.status(500).json({ message: "Error actualizando cuestionario." });
    }
  });

  apiRouter.post("/teacher/quizzes/:id/questions", requireTeacherOrAdmin, async (req: Request, res: Response) => {
    const actor = (req as any).actor;
    const quizId = Number(req.params.id);
    if (!Number.isFinite(quizId)) return res.status(400).json({ message: "ID inválido." });
    try {
      const quiz = await storage.getQuiz(quizId);
      if (!quiz) return res.status(404).json({ message: "Cuestionario no encontrado." });
      if (actor.role !== "admin" && quiz.createdByUserId !== actor.id) {
        return res.status(403).json({ message: "No autorizado." });
      }
      const { content, difficulty, points, explanation, answers: opts } = req.body || {};
      if (!content || !String(content).trim()) {
        return res.status(400).json({ message: "El enunciado es obligatorio." });
      }
      const [createdQ] = await db
        .insert(questionsTable)
        .values({
          quizId,
          content: String(content).trim(),
          type: "multiple_choice",
          difficulty: Number(difficulty) || 2,
          points: Number(points) || 5,
          explanation: explanation ? String(explanation).trim() : null,
        })
        .returning();

      const createdAnswers = [];
      if (Array.isArray(opts)) {
        for (const opt of opts) {
          if (!opt?.content || !String(opt.content).trim()) continue;
          const [ans] = await db
            .insert(answersTable)
            .values({
              questionId: createdQ.id,
              content: String(opt.content).trim(),
              isCorrect: Boolean(opt.isCorrect),
              explanation: opt.explanation || null,
            })
            .returning();
          createdAnswers.push(ans);
        }
      }

      const cntRows = await db.select({ id: questionsTable.id }).from(questionsTable).where(eq(questionsTable.quizId, quizId));
      await db.update(quizzes).set({ totalQuestions: cntRows.length }).where(eq(quizzes.id, quizId));

      res.status(201).json({ ...createdQ, answers: createdAnswers });
    } catch (err) {
      console.error("[teacher/quizzes/:id/questions POST]", err);
      res.status(500).json({ message: "Error agregando pregunta." });
    }
  });

  apiRouter.put("/teacher/questions/:questionId", requireTeacherOrAdmin, async (req: Request, res: Response) => {
    const actor = (req as any).actor;
    const questionId = Number(req.params.questionId);
    if (!Number.isFinite(questionId)) return res.status(400).json({ message: "ID inválido." });
    try {
      const [existingQ] = await db.select().from(questionsTable).where(eq(questionsTable.id, questionId)).limit(1);
      if (!existingQ) return res.status(404).json({ message: "Pregunta no encontrada." });
      const quiz = await storage.getQuiz(existingQ.quizId);
      if (!quiz || (actor.role !== "admin" && quiz.createdByUserId !== actor.id)) {
        return res.status(403).json({ message: "No autorizado." });
      }

      const { content, difficulty, points, explanation, answers: opts } = req.body || {};
      const [updatedQ] = await db
        .update(questionsTable)
        .set({
          content: content !== undefined ? String(content).trim() : existingQ.content,
          difficulty: difficulty !== undefined ? Number(difficulty) : existingQ.difficulty,
          points: points !== undefined ? Number(points) : existingQ.points,
          explanation: explanation !== undefined ? (explanation ? String(explanation).trim() : null) : existingQ.explanation,
        })
        .where(eq(questionsTable.id, questionId))
        .returning();

      let finalAnswers = await db.select().from(answersTable).where(eq(answersTable.questionId, questionId));
      if (Array.isArray(opts)) {
        await db.delete(answersTable).where(eq(answersTable.questionId, questionId));
        finalAnswers = [];
        for (const opt of opts) {
          if (!opt?.content || !String(opt.content).trim()) continue;
          const [ans] = await db
            .insert(answersTable)
            .values({
              questionId,
              content: String(opt.content).trim(),
              isCorrect: Boolean(opt.isCorrect),
              explanation: opt.explanation || null,
            })
            .returning();
          finalAnswers.push(ans);
        }
      }

      res.json({ ...updatedQ, answers: finalAnswers });
    } catch (err) {
      console.error("[teacher/questions/:questionId PUT]", err);
      res.status(500).json({ message: "Error actualizando pregunta." });
    }
  });

  apiRouter.delete("/teacher/questions/:questionId", requireTeacherOrAdmin, async (req: Request, res: Response) => {
    const actor = (req as any).actor;
    const questionId = Number(req.params.questionId);
    if (!Number.isFinite(questionId)) return res.status(400).json({ message: "ID inválido." });
    try {
      const [existingQ] = await db.select().from(questionsTable).where(eq(questionsTable.id, questionId)).limit(1);
      if (!existingQ) return res.status(404).json({ message: "Pregunta no encontrada." });
      const quiz = await storage.getQuiz(existingQ.quizId);
      if (!quiz || (actor.role !== "admin" && quiz.createdByUserId !== actor.id)) {
        return res.status(403).json({ message: "No autorizado." });
      }
      await db.delete(answersTable).where(eq(answersTable.questionId, questionId));
      await db.delete(questionsTable).where(eq(questionsTable.id, questionId));
      const cntRows = await db.select({ id: questionsTable.id }).from(questionsTable).where(eq(questionsTable.quizId, existingQ.quizId));
      await db.update(quizzes).set({ totalQuestions: cntRows.length }).where(eq(quizzes.id, existingQ.quizId));
      res.json({ success: true });
    } catch (err) {
      console.error("[teacher/questions/:questionId DELETE]", err);
      res.status(500).json({ message: "Error eliminando pregunta." });
    }
  });

  apiRouter.post("/teacher/quizzes/generate-ai", requireTeacherOrAdmin, async (req: Request, res: Response) => {
    const actor = (req as any).actor;
    const { topic, title, categoryId, difficulty, questionCount } = req.body || {};
    if (!topic || !categoryId) {
      return res.status(400).json({ message: "Tema y materia son obligatorios." });
    }
    try {
      if (actor.role === "teacher") {
        const profile = await getTeacherProfileWithSchool(actor.id);
        if (!profile?.licenseActive) {
          return res.status(403).json({ message: "Tu licencia docente no está vigente." });
        }
        if (!profile.canCreateQuizzes) {
          return res.status(403).json({ message: "No tienes permiso para crear cuestionarios propios." });
        }
      }

      const [cat] = await db.select().from(categories).where(eq(categories.id, Number(categoryId))).limit(1);
      const safeDiff = ["easy", "medium", "hard"].includes(difficulty) ? difficulty : "medium";
      const safeCount = Math.min(20, Math.max(3, Number(questionCount) || 8));

      const aiData = await generateAiQuizData({
        topicDescription: String(topic).trim(),
        categoryName: cat?.name || "Matemáticas",
        difficulty: safeDiff,
        questionCount: safeCount,
      });

      const qList = Array.isArray(aiData?.questions) ? aiData.questions : [];
      if (qList.length === 0) {
        return res.status(500).json({ message: "La IA no generó preguntas válidas." });
      }

      const [createdQuiz] = await db
        .insert(quizzes)
        .values({
          title: (title && String(title).trim()) || aiData.title || `Quiz: ${String(topic).trim().slice(0, 60)}`,
          description: aiData.description || `Cuestionario generado con IA sobre ${String(topic).trim()}.`,
          categoryId: Number(categoryId),
          subcategoryId: null,
          timeLimit: safeCount * 2,
          difficulty: safeDiff === "easy" ? "beginner" : safeDiff === "hard" ? "advanced" : "intermediate",
          totalQuestions: qList.length,
          isPublic: false,
          isVerified: false,
          isAiGenerated: true,
          createdByUserId: actor.id,
        })
        .returning();

      for (const q of qList) {
        const [createdQ] = await db
          .insert(questionsTable)
          .values({
            quizId: createdQuiz.id,
            content: String(q.content || ""),
            type: "multiple_choice",
            difficulty: safeDiff === "easy" ? 1 : safeDiff === "hard" ? 3 : 2,
            points: 5,
            explanation: q.explanation || null,
          })
          .returning();
        const opts = Array.isArray(q.options) ? q.options : [];
        for (const opt of opts) {
          await db.insert(answersTable).values({
            questionId: createdQ.id,
            content: String(opt.content || ""),
            isCorrect: Boolean(opt.isCorrect),
          });
        }
      }

      res.status(201).json({ success: true, quiz: createdQuiz, questionCount: qList.length });
    } catch (err) {
      console.error("[teacher/quizzes/generate-ai]", err);
      res.status(500).json({ message: "Error generando cuestionario con IA." });
    }
  });

  apiRouter.post("/teacher/classrooms/:id/create-exam-assignment", requireTeacherOrAdmin, async (req: Request, res: Response) => {
    const actor = (req as any).actor;
    const classroomId = Number(req.params.id);
    const { title, categoryId, sourceQuizIds, questionCount, dueAt, notes, responseMode } = req.body || {};

    if (!title || !categoryId || !Array.isArray(sourceQuizIds) || sourceQuizIds.length === 0) {
      return res.status(400).json({ message: "Título, materia y al menos un cuestionario base son obligatorios." });
    }
    try {
      const cls = await getOwnedClassroom({ id: actor.id, role: actor.role }, classroomId);
      if (!cls) return res.status(403).json({ message: "No tienes permiso sobre este grupo." });

      const cleanQuizIds = sourceQuizIds.map(Number).filter((n) => Number.isFinite(n) && n > 0);
      const poolQuestions = await db
        .select()
        .from(questionsTable)
        .where(inArray(questionsTable.quizId, cleanQuizIds));

      if (poolQuestions.length === 0) {
        return res.status(400).json({ message: "Los cuestionarios seleccionados no tienen preguntas." });
      }

      // Shuffle and slice
      const targetCount = Math.min(poolQuestions.length, Math.max(3, Number(questionCount) || 10));
      const shuffled = [...poolQuestions].sort(() => Math.random() - 0.5).slice(0, targetCount);

      const [examQuiz] = await db
        .insert(quizzes)
        .values({
          title: String(title).trim(),
          description: notes ? String(notes).trim() : `Parcial personalizado para ${cls.name}`,
          categoryId: Number(categoryId),
          subcategoryId: null,
          timeLimit: Math.max(15, targetCount * 2),
          difficulty: "intermediate",
          totalQuestions: shuffled.length,
          isPublic: false,
          isVerified: false,
          isAiGenerated: false,
          createdByUserId: actor.id,
        })
        .returning();

      for (const pq of shuffled) {
        const [newQ] = await db
          .insert(questionsTable)
          .values({
            quizId: examQuiz.id,
            content: pq.content,
            type: pq.type,
            difficulty: pq.difficulty,
            points: pq.points,
            explanation: pq.explanation,
            imageUrl: pq.imageUrl,
          })
          .returning();
        const ansRows = await db.select().from(answersTable).where(eq(answersTable.questionId, pq.id));
        for (const a of ansRows) {
          await db.insert(answersTable).values({
            questionId: newQ.id,
            content: a.content,
            isCorrect: a.isCorrect,
            explanation: a.explanation,
          });
        }
      }

      const mode = responseMode === "direct_input" ? "direct_input" : "multiple_choice";
      const [assignment] = await db
        .insert(classroomAssignments)
        .values({
          classroomId,
          teacherId: actor.id,
          quizId: examQuiz.id,
          responseMode: mode,
          dueAt: dueAt ? new Date(dueAt).toISOString() : null,
          notes: notes?.trim() || null,
        })
        .returning();

      const activeMembers = await db
        .select({ studentId: classroomMembers.studentId })
        .from(classroomMembers)
        .where(and(eq(classroomMembers.classroomId, classroomId), eq(classroomMembers.status, "active")));

      for (const m of activeMembers) {
        await db
          .insert(userQuizzes)
          .values({ userId: m.studentId, quizId: examQuiz.id, responseMode: mode })
          .onConflictDoNothing();
      }

      res.status(201).json({
        success: true,
        quiz: examQuiz,
        assignment,
        assignedCount: activeMembers.length,
        questionCount: shuffled.length,
      });
    } catch (err) {
      console.error("[teacher/create-exam-assignment]", err);
      res.status(500).json({ message: "Error creando el parcial del grupo." });
    }
  });

  apiRouter.delete("/teacher/quizzes/:id", requireTeacherOrAdmin, async (req: Request, res: Response) => {
    const actor = (req as any).actor;
    const quizId = Number(req.params.id);
    try {
      const quiz = await storage.getQuiz(quizId);
      if (!quiz) return res.status(404).json({ message: "Cuestionario no encontrado." });
      if (actor.role !== "admin" && quiz.createdByUserId !== actor.id) {
        return res.status(403).json({ message: "Solo puedes eliminar tus propios cuestionarios." });
      }
      await storage.deleteQuiz(quizId);
      res.json({ success: true });
    } catch (err) {
      console.error("[teacher/quizzes DELETE]", err);
      res.status(500).json({ message: "Error eliminando cuestionario." });
    }
  });

  // =========================================================================
  // FASE 5: MAPAS PERSONALIZADOS POR GRUPO (OVERLAY)
  // =========================================================================

  apiRouter.get("/teacher/classrooms/:id/map-config/:categoryId", requireTeacherOrAdmin, async (req: Request, res: Response) => {
    const actor = (req as any).actor;
    const classroomId = Number(req.params.id);
    const categoryId = Number(req.params.categoryId);
    const grade = String(req.query.grade || "").trim();

    try {
      const cls = await getOwnedClassroom({ id: actor.id, role: actor.role }, classroomId);
      if (!cls) return res.status(403).json({ message: "No tienes permiso sobre este grupo." });

      const [cfg] = await db
        .select()
        .from(classroomMapConfigs)
        .where(
          and(
            eq(classroomMapConfigs.classroomId, classroomId),
            eq(classroomMapConfigs.categoryId, categoryId),
            eq(classroomMapConfigs.grade, grade)
          )
        )
        .limit(1);

      res.json(
        cfg || {
          classroomId,
          categoryId,
          grade,
          hiddenNodeIds: [],
          requiredNodeIds: [],
          customNodeQuizzes: {},
        }
      );
    } catch (err) {
      console.error("[teacher/map-config GET]", err);
      res.status(500).json({ message: "Error cargando configuración del mapa." });
    }
  });

  apiRouter.put("/teacher/classrooms/:id/map-config/:categoryId", requireTeacherOrAdmin, async (req: Request, res: Response) => {
    const actor = (req as any).actor;
    const classroomId = Number(req.params.id);
    const categoryId = Number(req.params.categoryId);
    const grade = String(req.body?.grade || "").trim();
    const hiddenNodeIds: string[] = Array.isArray(req.body?.hiddenNodeIds) ? req.body.hiddenNodeIds.map(String) : [];
    const requiredNodeIds: string[] = Array.isArray(req.body?.requiredNodeIds) ? req.body.requiredNodeIds.map(String) : [];
    const customNodeQuizzes: Record<string, number[]> =
      req.body?.customNodeQuizzes && typeof req.body.customNodeQuizzes === "object"
        ? req.body.customNodeQuizzes
        : {};

    try {
      const cls = await getOwnedClassroom({ id: actor.id, role: actor.role }, classroomId);
      if (!cls) return res.status(403).json({ message: "No tienes permiso sobre este grupo." });

      const [existing] = await db
        .select()
        .from(classroomMapConfigs)
        .where(
          and(
            eq(classroomMapConfigs.classroomId, classroomId),
            eq(classroomMapConfigs.categoryId, categoryId),
            eq(classroomMapConfigs.grade, grade)
          )
        )
        .limit(1);

      if (existing) {
        const [updated] = await db
          .update(classroomMapConfigs)
          .set({
            hiddenNodeIds,
            requiredNodeIds,
            customNodeQuizzes,
            updatedAt: new Date().toISOString(),
          })
          .where(eq(classroomMapConfigs.id, existing.id))
          .returning();
        return res.json(updated);
      }

      const [created] = await db
        .insert(classroomMapConfigs)
        .values({
          classroomId,
          categoryId,
          grade,
          hiddenNodeIds,
          requiredNodeIds,
          customNodeQuizzes,
        })
        .returning();
      res.json(created);
    } catch (err) {
      console.error("[teacher/map-config PUT]", err);
      res.status(500).json({ message: "Error guardando configuración del mapa." });
    }
  });

  apiRouter.get("/student/map-overlay/:categoryId", requireAuth, async (req: Request, res: Response) => {
    const studentId = req.session.userId!;
    const categoryId = Number(req.params.categoryId);
    const grade = String(req.query.grade || "").trim();

    try {
      const rows = Array.from(
        await db.execute(sql`
          SELECT
            cmc.hidden_node_ids, cmc.required_node_ids, cmc.custom_node_quizzes,
            c.name AS classroom_name, tu.name AS teacher_name
          FROM classroom_members cm
          JOIN classrooms c ON c.id = cm.classroom_id AND c.is_archived = false
          JOIN users tu ON tu.id = c.teacher_id
          JOIN classroom_map_configs cmc
            ON cmc.classroom_id = c.id
            AND cmc.category_id = ${categoryId}
            AND cmc.grade = ${grade}
          WHERE cm.student_id = ${studentId} AND cm.status = 'active'
        `)
      ) as any[];

      if (rows.length === 0) {
        return res.json({
          hasOverlay: false,
          hiddenNodeIds: [],
          requiredNodeIds: [],
          customNodeQuizzes: {},
          customQuizzesMeta: [],
        });
      }

      const requiredSet = new Set<string>();
      const customMap: Record<string, number[]> = {};
      const customIdsSet = new Set<number>();
      let hiddenSet: Set<string> | null = null;

      for (const r of rows) {
        const h = new Set<string>(Array.isArray(r.hidden_node_ids) ? r.hidden_node_ids.map(String) : []);
        hiddenSet = hiddenSet === null ? h : new Set<string>(Array.from<string>(hiddenSet).filter((x) => h.has(x)));

        const reqList: string[] = Array.isArray(r.required_node_ids) ? r.required_node_ids.map(String) : [];
        reqList.forEach((n) => requiredSet.add(n));

        const cMap = r.custom_node_quizzes && typeof r.custom_node_quizzes === "object" ? r.custom_node_quizzes : {};
        for (const [nodeId, qIds] of Object.entries(cMap)) {
          if (!Array.isArray(qIds)) continue;
          const existing = customMap[nodeId] || [];
          for (const qid of qIds) {
            const num = Number(qid);
            if (!Number.isFinite(num)) continue;
            if (!existing.includes(num)) existing.push(num);
            customIdsSet.add(num);
          }
          customMap[nodeId] = existing;
        }
      }

      const customQuizzesMeta =
        customIdsSet.size > 0
          ? await db
              .select({
                id: quizzes.id,
                title: quizzes.title,
                description: quizzes.description,
                categoryId: quizzes.categoryId,
                subcategoryId: quizzes.subcategoryId,
                timeLimit: quizzes.timeLimit,
                difficulty: quizzes.difficulty,
                totalQuestions: quizzes.totalQuestions,
                isPublic: quizzes.isPublic,
                youtubeLink: quizzes.youtubeLink,
              })
              .from(quizzes)
              .where(inArray(quizzes.id, Array.from(customIdsSet)))
          : [];

      res.json({
        hasOverlay: true,
        classroomNames: rows.map((r) => r.classroom_name),
        teacherNames: Array.from(new Set(rows.map((r) => r.teacher_name))),
        hiddenNodeIds: hiddenSet ? Array.from(hiddenSet) : [],
        requiredNodeIds: Array.from(requiredSet),
        customNodeQuizzes: customMap,
        customQuizzesMeta,
      });
    } catch (err) {
      console.error("[student/map-overlay]", err);
      res.status(500).json({ message: "Error cargando personalización del mapa." });
    }
  });
}
