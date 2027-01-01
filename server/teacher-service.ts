import { and, eq, gt, inArray, isNotNull, isNull, lt, ne, or, sql } from "drizzle-orm";
import { db } from "./db.js";
import {
  users,
  schools,
  teacherProfiles,
  classrooms,
  classroomMembers,
  classroomAssignments,
  userCategories,
  userQuizzes,
  friendships,
  User,
  School,
  TeacherProfile,
  Classroom,
} from "../shared/schema.js";
import {
  hasPersonalActiveSubscription,
  type PremiumSource,
} from "../shared/subscription-utils.js";
import {
  FULL_MAP_TOKEN,
  parseTeacherCategoryGradeRestriction,
  resolveClassroomAssignedMapScopes,
  sanitizeGradesForCategory,
} from "../shared/subject-grades.js";

const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

export const DEFAULT_TRIAL_DAYS = 14;
export const DEFAULT_TRIAL_MAX_STUDENTS = 5;
export const DEFAULT_TRIAL_MAX_CLASSROOMS = 2;
export const DEFAULT_TRIAL_MAX_CATEGORIES = 1;

export function isDateNotExpired(endDate?: string | Date | null, now: Date = new Date()): boolean {
  if (!endDate) return true;
  const end = endDate instanceof Date ? endDate : new Date(endDate);
  if (Number.isNaN(end.getTime())) return true;
  if (end.getFullYear() <= 2000) return true;
  return end.getTime() >= now.getTime();
}

export function isSchoolActive(school?: School | null, now: Date = new Date()): boolean {
  if (!school) return false;
  return school.subscriptionStatus === "active" && isDateNotExpired(school.subscriptionEndDate, now);
}

export function isTeacherLicenseActive(
  profile?: TeacherProfile | null,
  school?: School | null,
  now: Date = new Date()
): boolean {
  if (!profile || !profile.isActive) return false;
  if (profile.schoolId) {
    return isSchoolActive(school, now);
  }
  const okStatus = profile.subscriptionStatus === "active" || profile.subscriptionStatus === "trial";
  return okStatus && isDateNotExpired(profile.subscriptionEndDate, now);
}

function randomCodePart(length: number): string {
  let out = "";
  for (let i = 0; i < length; i++) {
    out += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
  }
  return out;
}

export async function generateJoinCode(prefix: "ALM" | "COL"): Promise<string> {
  for (let attempt = 0; attempt < 20; attempt++) {
    const candidate = `${prefix}-${randomCodePart(4)}`;
    if (prefix === "ALM") {
      const existing = await db
        .select({ id: classrooms.id })
        .from(classrooms)
        .where(eq(classrooms.joinCode, candidate))
        .limit(1);
      if (existing.length === 0) return candidate;
    } else {
      const existing = await db
        .select({ id: schools.id })
        .from(schools)
        .where(eq(schools.teacherJoinCode, candidate))
        .limit(1);
      if (existing.length === 0) return candidate;
    }
  }
  return `${prefix}-${randomCodePart(6)}`;
}

export interface EffectivePremiumResult {
  isPremium: boolean;
  premiumSource: PremiumSource;
  premiumSponsorName: string | null;
}

export async function resolveEffectivePremium(
  user?: Pick<User, "id" | "role" | "subscriptionStatus" | "subscriptionEndDate"> | null
): Promise<EffectivePremiumResult> {
  if (!user) return { isPremium: false, premiumSource: null, premiumSponsorName: null };

  // 1. Admin always has full access
  if (user.role === "admin") {
    return { isPremium: true, premiumSource: "admin", premiumSponsorName: "AlanMath Admin" };
  }

  // 2. Personal active subscription
  if (hasPersonalActiveSubscription(user)) {
    return { isPremium: true, premiumSource: "personal", premiumSponsorName: null };
  }

  // 3. Teacher license / school umbrella
  if (user.role === "teacher") {
    const [profile] = await db
      .select()
      .from(teacherProfiles)
      .where(eq(teacherProfiles.userId, user.id))
      .limit(1);

    if (!profile) {
      return { isPremium: false, premiumSource: null, premiumSponsorName: null };
    }

    if (profile.schoolId) {
      const [school] = await db
        .select()
        .from(schools)
        .where(eq(schools.id, profile.schoolId))
        .limit(1);
      if (isTeacherLicenseActive(profile, school)) {
        return {
          isPremium: true,
          premiumSource: "school",
          premiumSponsorName: school?.name || "Colegio",
        };
      }
      return { isPremium: false, premiumSource: null, premiumSponsorName: null };
    }

    if (isTeacherLicenseActive(profile, null)) {
      return {
        isPremium: true,
        premiumSource: "teacher",
        premiumSponsorName:
          profile.subscriptionStatus === "trial" ? "Prueba Docente (14 días)" : "Licencia Docente",
      };
    }
    return { isPremium: false, premiumSource: null, premiumSponsorName: null };
  }

  // 4. Student active membership umbrella (school takes precedence over independent teacher)
  const rows = Array.from(
    await db.execute(sql`
      SELECT
        c.id AS classroom_id,
        tp.school_id AS tp_school_id,
        tp.sponsors_premium AS tp_sponsors_premium,
        tp.is_active AS tp_is_active,
        tp.subscription_status AS tp_sub_status,
        tp.subscription_end_date AS tp_sub_end,
        tu.name AS teacher_name,
        s.id AS school_id,
        s.name AS school_name,
        s.subscription_status AS s_sub_status,
        s.subscription_end_date AS s_sub_end
      FROM classroom_members cm
      JOIN classrooms c ON c.id = cm.classroom_id AND c.is_archived = false
      JOIN users tu ON tu.id = c.teacher_id
      LEFT JOIN teacher_profiles tp ON tp.user_id = c.teacher_id
      LEFT JOIN schools s ON s.id = COALESCE(c.school_id, tp.school_id)
      WHERE cm.student_id = ${user.id}
        AND cm.status = 'active'
    `)
  ) as any[];

  const now = new Date();
  let teacherSponsor: string | null = null;

  for (const r of rows) {
    if (r.school_id) {
      const sActive =
        r.s_sub_status === "active" && isDateNotExpired(r.s_sub_end, now);
      if (sActive && (r.tp_is_active === null || r.tp_is_active === true)) {
        return {
          isPremium: true,
          premiumSource: "school",
          premiumSponsorName: r.school_name || "Colegio",
        };
      }
    } else if (
      r.tp_is_active === true &&
      r.tp_sponsors_premium === true &&
      (r.tp_sub_status === "active" || r.tp_sub_status === "trial") &&
      isDateNotExpired(r.tp_sub_end, now)
    ) {
      if (!teacherSponsor) {
        teacherSponsor = r.teacher_name || "Tu Profesor";
      }
    }
  }

  if (teacherSponsor) {
    return {
      isPremium: true,
      premiumSource: "teacher",
      premiumSponsorName: teacherSponsor,
    };
  }

  return { isPremium: false, premiumSource: null, premiumSponsorName: null };
}

export async function expireOverdueSchoolsAndTeachers(): Promise<{ schools: number; teachers: number }> {
  let expiredSchools = 0;
  let expiredTeachers = 0;
  const nowIso = new Date().toISOString();
  const minIso = "2000-01-01T00:00:00.000Z";

  try {
    const sRes = await db
      .update(schools)
      .set({ subscriptionStatus: "expired" })
      .where(
        and(
          eq(schools.subscriptionStatus, "active"),
          isNotNull(schools.subscriptionEndDate),
          gt(schools.subscriptionEndDate, minIso),
          lt(schools.subscriptionEndDate, nowIso)
        )
      )
      .returning({ id: schools.id, name: schools.name });
    expiredSchools = sRes.length;
    if (expiredSchools > 0) {
      console.log(`[Schools] Expired ${expiredSchools} school(s):`, sRes.map((s) => s.name).join(", "));
    }
  } catch (err) {
    console.error("[Schools] Error expiring schools:", err);
  }

  try {
    const tRes = await db
      .update(teacherProfiles)
      .set({ subscriptionStatus: "expired" })
      .where(
        and(
          isNull(teacherProfiles.schoolId),
          inArray(teacherProfiles.subscriptionStatus, ["active", "trial"]),
          isNotNull(teacherProfiles.subscriptionEndDate),
          gt(teacherProfiles.subscriptionEndDate, minIso),
          lt(teacherProfiles.subscriptionEndDate, nowIso)
        )
      )
      .returning({ userId: teacherProfiles.userId });
    expiredTeachers = tRes.length;
    if (expiredTeachers > 0) {
      console.log(`[Teachers] Expired ${expiredTeachers} independent teacher license(s).`);
    }
  } catch (err) {
    console.error("[Teachers] Error expiring teacher profiles:", err);
  }

  return { schools: expiredSchools, teachers: expiredTeachers };
}

export async function getTeacherProfileWithSchool(userId: number) {
  const [profile] = await db
    .select()
    .from(teacherProfiles)
    .where(eq(teacherProfiles.userId, userId))
    .limit(1);

  if (!profile) return null;

  let school: School | null = null;
  if (profile.schoolId) {
    const [s] = await db.select().from(schools).where(eq(schools.id, profile.schoolId)).limit(1);
    school = s || null;
  }

  const usedStudents = await getTeacherUniqueStudentCount(userId);
  const classroomRows = await db
    .select({ id: classrooms.id, isArchived: classrooms.isArchived })
    .from(classrooms)
    .where(eq(classrooms.teacherId, userId));
  const usedClassrooms = classroomRows.filter((c) => !c.isArchived).length;
  const catAccess = await getTeacherEffectiveCategoryAccess(userId, profile, school);
  const licenseActive = isTeacherLicenseActive(profile, school);
  const effectiveAllowedCategoryGrades = school ? null : (catAccess.allowedCategoryGrades || null);
  const isUnlimitedCategories =
    licenseActive &&
    catAccess.maxCategories === null &&
    (!catAccess.allowedCategoryIds || catAccess.allowedCategoryIds.length === 0);
  const needsCategoryOnboarding = Boolean(
    !school &&
      licenseActive &&
      (profile.subscriptionStatus === "trial" || catAccess.maxCategories === 1) &&
      catAccess.maxCategories !== null &&
      (!catAccess.allowedCategoryIds || catAccess.allowedCategoryIds.length === 0) &&
      catAccess.usedCategoryIds.length === 0
  );

  return {
    ...profile,
    schoolName: school?.name || null,
    schoolStatus: school?.subscriptionStatus || null,
    schoolEndDate: school?.subscriptionEndDate || null,
    licenseActive,
    effectiveMaxStudents: school ? school.maxStudents : profile.maxStudents,
    effectiveMaxClassrooms: school ? null : profile.maxClassrooms,
    effectiveMaxCategories: catAccess.maxCategories,
    effectiveAllowedCategoryIds: catAccess.allowedCategoryIds,
    effectiveAllowedCategoryGrades,
    isUnlimitedCategories,
    needsCategoryOnboarding,
    usedStudents,
    usedClassrooms,
    usedCategoryIds: catAccess.usedCategoryIds,
    daysLeft: getDaysLeft(school ? school.subscriptionEndDate : profile.subscriptionEndDate),
  };
}

export function getDaysLeft(endDate?: string | Date | null): number | null {
  if (!endDate) return null;
  const end = endDate instanceof Date ? endDate : new Date(endDate);
  if (Number.isNaN(end.getTime()) || end.getFullYear() <= 2000) return null;
  const diff = end.getTime() - Date.now();
  return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
}

export async function createTrialTeacherProfile(userId: number, institution?: string | null) {
  const trialEnd = new Date();
  trialEnd.setDate(trialEnd.getDate() + DEFAULT_TRIAL_DAYS);

  const [existing] = await db
    .select()
    .from(teacherProfiles)
    .where(eq(teacherProfiles.userId, userId))
    .limit(1);

  if (existing) return existing;

  const [created] = await db
    .insert(teacherProfiles)
    .values({
      userId,
      schoolId: null,
      isSchoolCoordinator: false,
      institution: institution?.trim() || null,
      maxStudents: DEFAULT_TRIAL_MAX_STUDENTS,
      maxClassrooms: DEFAULT_TRIAL_MAX_CLASSROOMS,
      maxCategories: DEFAULT_TRIAL_MAX_CATEGORIES,
      allowedCategoryIds: null,
      sponsorsPremium: true,
      canCreateQuizzes: true,
      subscriptionStatus: "trial",
      subscriptionEndDate: trialEnd.toISOString(),
      isActive: true,
    })
    .returning();

  return created;
}

export async function getTeacherUniqueStudentCount(teacherId: number): Promise<number> {
  const rows = Array.from(
    await db.execute(sql`
      SELECT COUNT(DISTINCT cm.student_id)::int AS cnt
      FROM classroom_members cm
      JOIN classrooms c ON c.id = cm.classroom_id
      WHERE c.teacher_id = ${teacherId}
        AND c.is_archived = false
        AND cm.status = 'active'
    `)
  ) as any[];
  return Number(rows[0]?.cnt || 0);
}

export async function getSchoolUniqueStudentCount(schoolId: number): Promise<number> {
  const rows = Array.from(
    await db.execute(sql`
      SELECT COUNT(DISTINCT cm.student_id)::int AS cnt
      FROM classroom_members cm
      JOIN classrooms c ON c.id = cm.classroom_id
      LEFT JOIN teacher_profiles tp ON tp.user_id = c.teacher_id
      WHERE (c.school_id = ${schoolId} OR tp.school_id = ${schoolId})
        AND c.is_archived = false
        AND cm.status = 'active'
    `)
  ) as any[];
  return Number(rows[0]?.cnt || 0);
}

export async function isStudentAlreadyWithTeacher(teacherId: number, studentId: number): Promise<boolean> {
  const rows = Array.from(
    await db.execute(sql`
      SELECT 1
      FROM classroom_members cm
      JOIN classrooms c ON c.id = cm.classroom_id
      WHERE c.teacher_id = ${teacherId}
        AND c.is_archived = false
        AND cm.student_id = ${studentId}
        AND cm.status = 'active'
      LIMIT 1
    `)
  );
  return rows.length > 0;
}

export async function isStudentAlreadyInSchool(schoolId: number, studentId: number): Promise<boolean> {
  const rows = Array.from(
    await db.execute(sql`
      SELECT 1
      FROM classroom_members cm
      JOIN classrooms c ON c.id = cm.classroom_id
      LEFT JOIN teacher_profiles tp ON tp.user_id = c.teacher_id
      WHERE (c.school_id = ${schoolId} OR tp.school_id = ${schoolId})
        AND c.is_archived = false
        AND cm.student_id = ${studentId}
        AND cm.status = 'active'
      LIMIT 1
    `)
  );
  return rows.length > 0;
}

export async function getAccessibleStudentIds(
  actor: { id: number; role: string },
  options?: { includeSchoolForCoordinator?: boolean }
): Promise<Set<number> | null> {
  if (actor.role === "admin") return null; // null means unrestricted
  if (actor.role !== "teacher") return new Set();

  const ids = new Set<number>();
  const directRows = Array.from(
    await db.execute(sql`
      SELECT DISTINCT cm.student_id AS id
      FROM classroom_members cm
      JOIN classrooms c ON c.id = cm.classroom_id
      WHERE c.teacher_id = ${actor.id}
        AND c.is_archived = false
        AND cm.status IN ('active', 'pending')
    `)
  ) as any[];
  directRows.forEach((r) => ids.add(Number(r.id)));

  if (options?.includeSchoolForCoordinator) {
    const [profile] = await db
      .select({ schoolId: teacherProfiles.schoolId, isSchoolCoordinator: teacherProfiles.isSchoolCoordinator })
      .from(teacherProfiles)
      .where(eq(teacherProfiles.userId, actor.id))
      .limit(1);
    if (profile?.isSchoolCoordinator && profile.schoolId) {
      const schoolRows = Array.from(
        await db.execute(sql`
          SELECT DISTINCT cm.student_id AS id
          FROM classroom_members cm
          JOIN classrooms c ON c.id = cm.classroom_id
          LEFT JOIN teacher_profiles tp ON tp.user_id = c.teacher_id
          WHERE (c.school_id = ${profile.schoolId} OR tp.school_id = ${profile.schoolId})
            AND c.is_archived = false
            AND cm.status = 'active'
        `)
      ) as any[];
      schoolRows.forEach((r) => ids.add(Number(r.id)));
    }
  }

  return ids;
}

export async function canTeacherManageStudent(teacherId: number, studentId: number): Promise<boolean> {
  const rows = Array.from(
    await db.execute(sql`
      SELECT 1
      FROM classroom_members cm
      JOIN classrooms c ON c.id = cm.classroom_id
      WHERE c.teacher_id = ${teacherId}
        AND cm.student_id = ${studentId}
        AND cm.status IN ('active', 'pending')
      LIMIT 1
    `)
  );
  if (rows.length > 0) return true;

  // Coordinator can read students from their own school
  const [profile] = await db
    .select({ schoolId: teacherProfiles.schoolId, isSchoolCoordinator: teacherProfiles.isSchoolCoordinator })
    .from(teacherProfiles)
    .where(eq(teacherProfiles.userId, teacherId))
    .limit(1);
  if (profile?.isSchoolCoordinator && profile.schoolId) {
    const sRows = Array.from(
      await db.execute(sql`
        SELECT 1
        FROM classroom_members cm
        JOIN classrooms c ON c.id = cm.classroom_id
        LEFT JOIN teacher_profiles tp ON tp.user_id = c.teacher_id
        WHERE (c.school_id = ${profile.schoolId} OR tp.school_id = ${profile.schoolId})
          AND cm.student_id = ${studentId}
          AND cm.status = 'active'
        LIMIT 1
      `)
    );
    return sRows.length > 0;
  }

  return false;
}

export async function getOwnedClassroom(
  actor: { id: number; role: string },
  classroomId: number
): Promise<Classroom | null> {
  const [cls] = await db
    .select()
    .from(classrooms)
    .where(eq(classrooms.id, classroomId))
    .limit(1);
  if (!cls) return null;
  if (actor.role === "admin") return cls;
  if (actor.role === "teacher" && cls.teacherId === actor.id) return cls;
  return null;
}

export async function getTeacherEffectiveCategoryAccess(
  teacherId: number,
  preloadedProfile?: TeacherProfile | null,
  preloadedSchool?: School | null
) {
  let profile = preloadedProfile;
  if (profile === undefined) {
    const [p] = await db.select().from(teacherProfiles).where(eq(teacherProfiles.userId, teacherId)).limit(1);
    profile = p || null;
  }

  let school = preloadedSchool;
  if (school === undefined && profile?.schoolId) {
    const [s] = await db.select().from(schools).where(eq(schools.id, profile.schoolId)).limit(1);
    school = s || null;
  }

  const maxCategories = school ? school.maxCategories : (profile?.maxCategories ?? null);
  const rawAllowed = school
    ? school.allowedCategoryIds
    : profile?.allowedCategoryIds;
  const allowedCategoryIds: number[] | null = Array.isArray(rawAllowed) && rawAllowed.length > 0
    ? rawAllowed.map(Number).filter((n) => Number.isFinite(n))
    : null;
  const rawAllowedGrades = !school ? (profile as any)?.allowedCategoryGrades : null;
  const allowedCategoryGrades: Record<string, string[]> | null =
    rawAllowedGrades && typeof rawAllowedGrades === "object" && Object.keys(rawAllowedGrades).length > 0
      ? rawAllowedGrades
      : null;

  // Categories currently used across the teacher's active classrooms
  const clsRows = await db
    .select({ defaultCategoryIds: classrooms.defaultCategoryIds })
    .from(classrooms)
    .where(and(eq(classrooms.teacherId, teacherId), eq(classrooms.isArchived, false)));

  const usedSet = new Set<number>();
  for (const c of clsRows) {
    if (Array.isArray(c.defaultCategoryIds)) {
      c.defaultCategoryIds.forEach((id) => usedSet.add(Number(id)));
    }
  }

  const usedCategoryIds = Array.from(usedSet);

  const validateCategorySelection = (requestedIds: number[]): { ok: true } | { ok: false; message: string } => {
    const clean = Array.from(new Set(requestedIds.map(Number).filter((n) => Number.isFinite(n) && n > 0)));
    if (allowedCategoryIds) {
      const disallowed = clean.filter((id) => !allowedCategoryIds.includes(id));
      if (disallowed.length > 0) {
        return {
          ok: false,
          message: "Una o más materias seleccionadas no están incluidas en tu plan/colegio.",
        };
      }
      // When allowedCategoryIds is explicitly set (e.g. a grade bundle like 9° -> [2, 22, 19]),
      // any subset of those allowed categories is permitted.
      return { ok: true };
    }
    if (maxCategories !== null && maxCategories !== undefined) {
      const combined = new Set([...usedCategoryIds, ...clean]);
      if (combined.size > maxCategories) {
        return {
          ok: false,
          message: `Tu plan permite asignar hasta ${maxCategories} materia(s) en tus grupos. Actualmente tienes ${usedCategoryIds.length}.`,
        };
      }
    }
    return { ok: true };
  };

  return {
    maxCategories,
    allowedCategoryIds,
    allowedCategoryGrades,
    usedCategoryIds,
    validateCategorySelection,
  };
}

export async function canTeacherAccessCategory(
  teacherId: number,
  categoryId: number,
  options?: {
    grade?: string | null;
    allowIfAnyGradeUnlocked?: boolean;
    preloadedProfile?: any;
  }
): Promise<{
  allowed: boolean;
  reason?: "expired" | "locked_category" | "locked_grade" | "needs_onboarding";
  allowedGrades?: string[] | null;
  message?: string;
}> {
  const profile = options?.preloadedProfile ?? (await getTeacherProfileWithSchool(teacherId));
  if (!profile || !profile.licenseActive) {
    return {
      allowed: false,
      reason: "expired",
      message: "Tu prueba gratuita o licencia docente no está vigente. Mejora tu plan para continuar.",
    };
  }
  if (profile.isUnlimitedCategories) {
    return { allowed: true };
  }

  const targetCatId = Number(categoryId);
  if (profile.effectiveAllowedCategoryIds && profile.effectiveAllowedCategoryIds.length > 0) {
    if (!profile.effectiveAllowedCategoryIds.includes(targetCatId)) {
      return {
        allowed: false,
        reason: "locked_category",
        message: "Esta materia no está incluida en tu plan docente actual.",
      };
    }

    const r = parseTeacherCategoryGradeRestriction(targetCatId, profile.effectiveAllowedCategoryGrades);
    if (r.isRestricted && !options?.allowIfAnyGradeUnlocked) {
      const reqGrade = options?.grade ? String(options.grade).replace(/^grade-/i, "").trim() : null;
      const isFullRequest = !reqGrade || reqGrade.toLowerCase() === FULL_MAP_TOKEN;
      if ((isFullRequest && !r.canUseFull) || (!isFullRequest && !r.allowedGrades.includes(reqGrade))) {
        const gradeLabel = r.allowedGrades.map((g) => `${g}°`).join(", ");
        const scopeDesc = r.canUseFull ? `el Súper Mapa y el grado ${gradeLabel}` : `el grado ${gradeLabel}`;
        return {
          allowed: false,
          reason: "locked_grade",
          allowedGrades: r.allowedGrades,
          message: `Tu plan docente incluye únicamente ${scopeDesc} en esta materia.`,
        };
      }
    }

    return { allowed: true, allowedGrades: r.isRestricted ? r.allowedGrades : null };
  }

  if (profile.effectiveMaxCategories !== null && profile.effectiveMaxCategories !== undefined) {
    const usedIds = profile.usedCategoryIds || [];
    if (profile.needsCategoryOnboarding) {
      return {
        allowed: false,
        reason: "needs_onboarding",
        message: "Primero elige tu grado o materia de prueba.",
      };
    }
    if (usedIds.length < profile.effectiveMaxCategories) {
      return { allowed: true };
    }
    if (!usedIds.includes(targetCatId)) {
      return {
        allowed: false,
        reason: "locked_category",
        message: "Esta materia no está incluida en tu plan docente actual.",
      };
    }
    return { allowed: true };
  }

  return { allowed: true };
}

export async function assignCategoriesAdditive(
  userId: number,
  categoryIds: number[],
  categoryGrades?: Record<string, string[]> | null
): Promise<void> {
  const clean = Array.from(new Set(categoryIds.map(Number).filter((n) => Number.isFinite(n) && n > 0)));
  if (clean.length === 0) return;

  for (const catId of clean) {
    const requestedRaw = categoryGrades?.[String(catId)];
    const requestsFull =
      Array.isArray(requestedRaw) &&
      (requestedRaw.length === 0 ||
        requestedRaw.some((g) => String(g ?? "").trim().toLowerCase() === FULL_MAP_TOKEN));
    const sanitizedNew = Array.isArray(requestedRaw) ? sanitizeGradesForCategory(catId, requestedRaw) : [];

    const [existing] = await db
      .select({
        id: userCategories.id,
        assignedGrades: userCategories.assignedGrades,
      })
      .from(userCategories)
      .where(and(eq(userCategories.userId, userId), eq(userCategories.categoryId, catId)))
      .limit(1);

    if (!existing) {
      await db
        .insert(userCategories)
        .values({
          userId,
          categoryId: catId,
          assignedGrades: requestsFull && !sanitizedNew.includes(FULL_MAP_TOKEN) ? [] : sanitizedNew,
        })
        .onConflictDoNothing();
    } else if (sanitizedNew.length > 0 || requestsFull) {
      const currentGrades = Array.isArray(existing.assignedGrades)
        ? existing.assignedGrades.map(String).filter(Boolean)
        : [];
      const hasNumericNew = sanitizedNew.some((g) => g !== FULL_MAP_TOKEN);
      if (currentGrades.length > 0) {
        const toMerge = requestsFull
          ? [FULL_MAP_TOKEN, ...currentGrades, ...sanitizedNew]
          : [...currentGrades, ...sanitizedNew];
        const merged = sanitizeGradesForCategory(catId, toMerge);
        await db
          .update(userCategories)
          .set({ assignedGrades: merged })
          .where(eq(userCategories.id, existing.id));
      } else if (hasNumericNew) {
        // Student currently has [] (Super Map) and is gaining a grade-specific view: preserve Super Map + add grade!
        const merged = sanitizeGradesForCategory(catId, [FULL_MAP_TOKEN, ...sanitizedNew]);
        await db
          .update(userCategories)
          .set({ assignedGrades: merged })
          .where(eq(userCategories.id, existing.id));
      }
    }
  }
}

export async function syncAssignmentsToStudent(classroomId: number, studentId: number): Promise<void> {
  const assignments = await db
    .select({
      quizId: classroomAssignments.quizId,
      responseMode: classroomAssignments.responseMode,
      targetStudentIds: classroomAssignments.targetStudentIds,
    })
    .from(classroomAssignments)
    .where(eq(classroomAssignments.classroomId, classroomId));

  for (const a of assignments) {
    if (
      Array.isArray(a.targetStudentIds) &&
      a.targetStudentIds.length > 0 &&
      !a.targetStudentIds.map(Number).includes(Number(studentId))
    ) {
      continue;
    }
    await db
      .insert(userQuizzes)
      .values({
        userId: studentId,
        quizId: a.quizId,
        responseMode: a.responseMode || "multiple_choice",
      })
      .onConflictDoNothing();
  }
}

export async function enrollStudentInClassroom(
  classroomId: number,
  studentId: number,
  options?: { skipApproval?: boolean }
): Promise<
  | { ok: true; status: "active" | "pending"; classroom: Classroom }
  | { ok: false; code: number; message: string }
> {
  const [cls] = await db
    .select()
    .from(classrooms)
    .where(eq(classrooms.id, classroomId))
    .limit(1);

  if (!cls || cls.isArchived) {
    return { ok: false, code: 404, message: "Grupo no encontrado o archivado." };
  }

  const [teacherProfile] = await db
    .select()
    .from(teacherProfiles)
    .where(eq(teacherProfiles.userId, cls.teacherId))
    .limit(1);

  const schoolId = cls.schoolId || teacherProfile?.schoolId || null;
  let school: School | null = null;
  if (schoolId) {
    const [s] = await db.select().from(schools).where(eq(schools.id, schoolId)).limit(1);
    school = s || null;
  }

  const [teacherUser] = await db
    .select({ role: users.role })
    .from(users)
    .where(eq(users.id, cls.teacherId))
    .limit(1);

  const isTeacherAdmin = teacherUser?.role === "admin";
  if (!isTeacherAdmin && !isTeacherLicenseActive(teacherProfile, school)) {
    return {
      ok: false,
      code: 403,
      message: "La licencia de este profesor o colegio no está vigente en este momento.",
    };
  }

  // Check if already a member
  const [existing] = await db
    .select()
    .from(classroomMembers)
    .where(and(eq(classroomMembers.classroomId, classroomId), eq(classroomMembers.studentId, studentId)))
    .limit(1);

  if (existing && existing.status === "active") {
    return { ok: true, status: "active", classroom: cls };
  }

  const desiredStatus: "active" | "pending" =
    cls.requiresApproval && !options?.skipApproval ? "pending" : "active";

  // Enforce student capacity when transitioning to active
  if (desiredStatus === "active" && !isTeacherAdmin) {
    if (school && school.maxStudents !== null && school.maxStudents !== undefined) {
      const alreadyInSchool = await isStudentAlreadyInSchool(school.id, studentId);
      if (!alreadyInSchool) {
        const count = await getSchoolUniqueStudentCount(school.id);
        if (count >= school.maxStudents) {
          return {
            ok: false,
            code: 403,
            message: `El colegio alcanzó su cupo máximo de ${school.maxStudents} estudiantes.`,
          };
        }
      }
    } else if (teacherProfile && teacherProfile.maxStudents !== null && teacherProfile.maxStudents !== undefined) {
      const alreadyWithTeacher = await isStudentAlreadyWithTeacher(cls.teacherId, studentId);
      if (!alreadyWithTeacher) {
        const count = await getTeacherUniqueStudentCount(cls.teacherId);
        if (count >= teacherProfile.maxStudents) {
          return {
            ok: false,
            code: 403,
            message: `El profesor alcanzó el cupo máximo de ${teacherProfile.maxStudents} estudiantes de su plan.`,
          };
        }
      }
    }
  }

  if (existing) {
    await db
      .update(classroomMembers)
      .set({ status: desiredStatus, joinedAt: new Date().toISOString() })
      .where(eq(classroomMembers.id, existing.id));
  } else {
    await db.insert(classroomMembers).values({
      classroomId,
      studentId,
      status: desiredStatus,
    });
  }

  if (desiredStatus === "active") {
    if (Array.isArray(cls.defaultCategoryIds) && cls.defaultCategoryIds.length > 0) {
      const teacherRestrictedMap =
        !isTeacherAdmin && !school && (teacherProfile as any)?.allowedCategoryGrades
          ? ((teacherProfile as any).allowedCategoryGrades as Record<string, string[]>)
          : null;

      const scopes = resolveClassroomAssignedMapScopes(cls as any, teacherRestrictedMap);
      const enrollGradesMap: Record<string, string[]> = {};
      for (const s of scopes) {
        const key = String(s.categoryId);
        const token = s.grade === null ? FULL_MAP_TOKEN : s.grade;
        if (!enrollGradesMap[key]) enrollGradesMap[key] = [];
        if (!enrollGradesMap[key].includes(token)) enrollGradesMap[key].push(token);
      }

      await assignCategoriesAdditive(studentId, cls.defaultCategoryIds, enrollGradesMap);
    }
    await syncAssignmentsToStudent(classroomId, studentId);
  }

  return { ok: true, status: desiredStatus, classroom: cls };
}

export async function getUserOriginMap() {
  const rows = Array.from(
    await db.execute(sql`
      SELECT
        cm.student_id,
        c.id AS classroom_id,
        c.name AS classroom_name,
        c.teacher_id,
        tu.name AS teacher_name,
        s.id AS school_id,
        s.name AS school_name,
        s.subscription_status AS s_status,
        s.subscription_end_date AS s_end,
        tp.sponsors_premium,
        tp.is_active AS tp_active,
        tp.subscription_status AS tp_status,
        tp.subscription_end_date AS tp_end
      FROM classroom_members cm
      JOIN classrooms c ON c.id = cm.classroom_id AND c.is_archived = false
      JOIN users tu ON tu.id = c.teacher_id
      LEFT JOIN teacher_profiles tp ON tp.user_id = c.teacher_id
      LEFT JOIN schools s ON s.id = COALESCE(c.school_id, tp.school_id)
      WHERE cm.status = 'active'
    `)
  ) as any[];

  const map = new Map<
    number,
    {
      schoolId: number | null;
      schoolName: string | null;
      teacherId: number | null;
      teacherName: string | null;
      classroomNames: string[];
      sponsoredBySchool: string | null;
      sponsoredByTeacher: string | null;
    }
  >();

  const now = new Date();
  for (const r of rows) {
    const sid = Number(r.student_id);
    const entry = map.get(sid) || {
      schoolId: null,
      schoolName: null,
      teacherId: null,
      teacherName: null,
      classroomNames: [],
      sponsoredBySchool: null,
      sponsoredByTeacher: null,
    };

    if (!entry.classroomNames.includes(r.classroom_name)) {
      entry.classroomNames.push(r.classroom_name);
    }

    if (r.school_id) {
      entry.schoolId = Number(r.school_id);
      entry.schoolName = r.school_name;
      if (r.s_status === "active" && isDateNotExpired(r.s_end, now)) {
        entry.sponsoredBySchool = r.school_name;
      }
    } else if (!entry.teacherId) {
      entry.teacherId = Number(r.teacher_id);
      entry.teacherName = r.teacher_name;
    }

    if (
      !r.school_id &&
      r.tp_active === true &&
      r.sponsors_premium === true &&
      (r.tp_status === "active" || r.tp_status === "trial") &&
      isDateNotExpired(r.tp_end, now)
    ) {
      entry.sponsoredByTeacher = r.teacher_name;
    }

    map.set(sid, entry);
  }

  // Also load teacher profiles for role='teacher' users
  const tRows = Array.from(
    await db.execute(sql`
      SELECT tp.user_id, tp.school_id, tp.is_school_coordinator, tp.subscription_status,
             tp.subscription_end_date, tp.is_active,
             s.name AS school_name,
             s.subscription_status AS school_status,
             s.subscription_end_date AS school_end_date
      FROM teacher_profiles tp
      LEFT JOIN schools s ON s.id = tp.school_id
    `)
  ) as any[];
  const teacherMap = new Map<number, any>();
  for (const t of tRows) teacherMap.set(Number(t.user_id), t);

  return { studentOrigins: map, teacherOrigins: teacherMap };
}

// ── Chat, visibilidad y controles de convivencia por grupo ───────────────────

export async function ensureClassroomChatColumns(): Promise<void> {
  const existingRows = Array.from(
    await db.execute(sql`
      SELECT table_name, column_name
      FROM information_schema.columns
      WHERE table_schema = current_schema()
        AND (
          (table_name = 'classrooms' AND column_name IN ('allow_student_chat', 'allow_external_search', 'default_category_grades'))
          OR (table_name = 'classroom_assignments' AND column_name = 'target_student_ids')
        )
    `)
  ) as Array<{ table_name: string; column_name: string }>;
  const existing = new Set(existingRows.map((r) => `${r.table_name}.${r.column_name}`));

  if (!existing.has("classrooms.allow_student_chat")) {
    await db.execute(sql`ALTER TABLE classrooms ADD COLUMN IF NOT EXISTS allow_student_chat BOOLEAN NOT NULL DEFAULT true`);
  }
  if (!existing.has("classrooms.allow_external_search")) {
    await db.execute(sql`ALTER TABLE classrooms ADD COLUMN IF NOT EXISTS allow_external_search BOOLEAN NOT NULL DEFAULT true`);
  }
  if (!existing.has("classrooms.default_category_grades")) {
    await db.execute(sql`ALTER TABLE classrooms ADD COLUMN IF NOT EXISTS default_category_grades JSONB`);
  }
  if (!existing.has("classroom_assignments.target_student_ids")) {
    await db.execute(sql`ALTER TABLE classroom_assignments ADD COLUMN IF NOT EXISTS target_student_ids JSONB`);
  }
}

export interface StudentChatPolicy {
  canChatWithStudents: boolean;
  allowExternalSearch: boolean;
  pausedByClassroomName: string | null;
  restrictedClassroomName: string | null;
  activeClassroomIds: number[];
  activeSchoolIds: number[];
}

export async function getStudentChatPolicy(studentId: number): Promise<StudentChatPolicy> {
  const rows = Array.from(
    await db.execute(sql`
      SELECT
        c.id AS classroom_id,
        c.name AS classroom_name,
        c.allow_student_chat,
        c.allow_external_search,
        COALESCE(c.school_id, tp.school_id) AS school_id
      FROM classroom_members cm
      JOIN classrooms c ON c.id = cm.classroom_id AND c.is_archived = false
      LEFT JOIN teacher_profiles tp ON tp.user_id = c.teacher_id
      WHERE cm.student_id = ${studentId}
        AND cm.status = 'active'
    `)
  ) as any[];

  if (rows.length === 0) {
    return {
      canChatWithStudents: true,
      allowExternalSearch: true,
      pausedByClassroomName: null,
      restrictedClassroomName: null,
      activeClassroomIds: [],
      activeSchoolIds: [],
    };
  }

  let canChatWithStudents = true;
  let allowExternalSearch = true;
  let pausedByClassroomName: string | null = null;
  let restrictedClassroomName: string | null = null;
  const classroomIds = new Set<number>();
  const schoolIds = new Set<number>();

  for (const r of rows) {
    classroomIds.add(Number(r.classroom_id));
    if (r.school_id) schoolIds.add(Number(r.school_id));
    if (r.allow_student_chat === false && canChatWithStudents) {
      canChatWithStudents = false;
      pausedByClassroomName = r.classroom_name || "un grupo";
    }
    if (r.allow_external_search === false && allowExternalSearch) {
      allowExternalSearch = false;
      restrictedClassroomName = r.classroom_name || "un grupo";
    }
  }

  return {
    canChatWithStudents,
    allowExternalSearch,
    pausedByClassroomName,
    restrictedClassroomName,
    activeClassroomIds: Array.from(classroomIds),
    activeSchoolIds: Array.from(schoolIds),
  };
}

export async function getPeerStudentIds(studentId: number): Promise<Set<number>> {
  const policy = await getStudentChatPolicy(studentId);
  const peers = new Set<number>();
  if (policy.activeClassroomIds.length === 0 && policy.activeSchoolIds.length === 0) {
    return peers;
  }

  if (policy.activeClassroomIds.length > 0) {
    const rows = Array.from(
      await db.execute(sql`
        SELECT DISTINCT cm.student_id
        FROM classroom_members cm
        JOIN classrooms c ON c.id = cm.classroom_id AND c.is_archived = false
        WHERE cm.status = 'active'
          AND cm.student_id != ${studentId}
          AND cm.classroom_id IN (${sql.join(policy.activeClassroomIds.map((id) => sql`${id}`), sql`, `)})
      `)
    ) as any[];
    for (const r of rows) peers.add(Number(r.student_id));
  }

  if (policy.activeSchoolIds.length > 0) {
    const rows = Array.from(
      await db.execute(sql`
        SELECT DISTINCT cm.student_id
        FROM classroom_members cm
        JOIN classrooms c ON c.id = cm.classroom_id AND c.is_archived = false
        LEFT JOIN teacher_profiles tp ON tp.user_id = c.teacher_id
        WHERE cm.status = 'active'
          AND cm.student_id != ${studentId}
          AND COALESCE(c.school_id, tp.school_id) IN (${sql.join(policy.activeSchoolIds.map((id) => sql`${id}`), sql`, `)})
      `)
    ) as any[];
    for (const r of rows) peers.add(Number(r.student_id));
  }

  return peers;
}

export async function canUserSearchOrRequestStudent(
  requesterId: number,
  targetId: number
): Promise<{ allowed: boolean; reason?: string }> {
  const [reqPolicy, targetPolicy] = await Promise.all([
    getStudentChatPolicy(requesterId),
    getStudentChatPolicy(targetId),
  ]);

  if (reqPolicy.allowExternalSearch && targetPolicy.allowExternalSearch) {
    return { allowed: true };
  }

  const peerIds = await getPeerStudentIds(requesterId);
  if (peerIds.has(targetId)) {
    return { allowed: true };
  }

  return {
    allowed: false,
    reason: "Este grupo solo permite conectar con compañeros del mismo grupo o colegio.",
  };
}

export async function canUsersChat(
  senderId: number,
  receiverId: number
): Promise<{ allowed: boolean; reason?: string }> {
  const rows = await db
    .select({ id: users.id, role: users.role })
    .from(users)
    .where(inArray(users.id, [senderId, receiverId]));

  const sender = rows.find((u) => u.id === senderId);
  const receiver = rows.find((u) => u.id === receiverId);
  if (!sender || !receiver) {
    return { allowed: false, reason: "Usuario no encontrado." };
  }

  const friendshipRows = await db
    .select({ id: friendships.id, status: friendships.status })
    .from(friendships)
    .where(
      or(
        and(eq(friendships.userId, senderId), eq(friendships.friendId, receiverId)),
        and(eq(friendships.userId, receiverId), eq(friendships.friendId, senderId))
      )
    );

  if (friendshipRows.some((f) => f.status === "blocked")) {
    return { allowed: false, reason: "No puedes enviar mensajes a este usuario." };
  }

  const isAcceptedFriend = friendshipRows.some((f) => f.status === "accepted");

  if (sender.role === "admin" || receiver.role === "admin") {
    return { allowed: true };
  }

  if (
    (sender.role === "teacher" && receiver.role === "student") ||
    (sender.role === "student" && receiver.role === "teacher")
  ) {
    const teacherId = sender.role === "teacher" ? senderId : receiverId;
    const studentId = sender.role === "student" ? senderId : receiverId;
    const memRows = Array.from(
      await db.execute(sql`
        SELECT 1
        FROM classroom_members cm
        JOIN classrooms c ON c.id = cm.classroom_id AND c.is_archived = false
        WHERE cm.student_id = ${studentId}
          AND c.teacher_id = ${teacherId}
          AND cm.status = 'active'
        LIMIT 1
      `)
    );
    if (memRows.length > 0 || isAcceptedFriend) {
      return { allowed: true };
    }
    return { allowed: false, reason: "Solo puedes chatear con estudiantes de tus grupos activos." };
  }

  if (sender.role === "teacher" && receiver.role === "teacher") {
    const profiles = await db
      .select({ userId: teacherProfiles.userId, schoolId: teacherProfiles.schoolId })
      .from(teacherProfiles)
      .where(inArray(teacherProfiles.userId, [senderId, receiverId]));
    const p1 = profiles.find((p) => p.userId === senderId);
    const p2 = profiles.find((p) => p.userId === receiverId);
    if ((p1?.schoolId && p2?.schoolId && p1.schoolId === p2.schoolId) || isAcceptedFriend) {
      return { allowed: true };
    }
    return { allowed: false, reason: "Solo puedes chatear con colegas de tu mismo colegio o amigos." };
  }

  if (sender.role === "student" && receiver.role === "student") {
    if (!isAcceptedFriend) {
      return { allowed: false, reason: "Deben ser amigos para chatear." };
    }
    const [sPolicy, rPolicy] = await Promise.all([
      getStudentChatPolicy(senderId),
      getStudentChatPolicy(receiverId),
    ]);
    if (!sPolicy.canChatWithStudents || !rPolicy.canChatWithStudents) {
      return { allowed: false, reason: "El chat entre compañeros está pausado temporalmente por el profesor." };
    }
    return { allowed: true };
  }

  if (isAcceptedFriend) return { allowed: true };
  return { allowed: false, reason: "No tienes permiso para enviar mensajes a este usuario." };
}
