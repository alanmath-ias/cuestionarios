export const ALL_SCHOOL_GRADES = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11"] as const;

export type SchoolGrade = (typeof ALL_SCHOOL_GRADES)[number];

/**
 * Grados con mapa curricular dedicado por materia (ID real de categories en BD).
 * Las demás materias (Cálculo, Física, Trigonometría, Circuitos, etc.) se asignan como mapa completo.
 */
export const SUBJECT_GRADES_BY_CATEGORY: Record<number, string[]> = {
  1: ["1", "2", "3", "4", "5", "6", "7"], // Aritmética
  2: ["8", "9"], // Álgebra
  22: ["1", "2", "3", "4", "5", "6", "7", "8", "9"], // Geometría General
  19: ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11"], // Estadística
};

/**
 * Paquetes rápidos por grado escolar (para asignar de un clic todas las materias de ese grado).
 */
export const GRADE_BUNDLES: Record<string, Array<{ categoryId: number; grade: string | null }>> = {
  "1": [
    { categoryId: 1, grade: "1" },
    { categoryId: 22, grade: "1" },
    { categoryId: 19, grade: "1" },
  ],
  "2": [
    { categoryId: 1, grade: "2" },
    { categoryId: 22, grade: "2" },
    { categoryId: 19, grade: "2" },
  ],
  "3": [
    { categoryId: 1, grade: "3" },
    { categoryId: 22, grade: "3" },
    { categoryId: 19, grade: "3" },
  ],
  "4": [
    { categoryId: 1, grade: "4" },
    { categoryId: 22, grade: "4" },
    { categoryId: 19, grade: "4" },
  ],
  "5": [
    { categoryId: 1, grade: "5" },
    { categoryId: 22, grade: "5" },
    { categoryId: 19, grade: "5" },
  ],
  "6": [
    { categoryId: 1, grade: "6" },
    { categoryId: 22, grade: "6" },
    { categoryId: 19, grade: "6" },
  ],
  "7": [
    { categoryId: 1, grade: "7" },
    { categoryId: 22, grade: "7" },
    { categoryId: 19, grade: "7" },
  ],
  "8": [
    { categoryId: 2, grade: "8" },
    { categoryId: 22, grade: "8" },
    { categoryId: 19, grade: "8" },
  ],
  "9": [
    { categoryId: 2, grade: "9" },
    { categoryId: 22, grade: "9" },
    { categoryId: 19, grade: "9" },
  ],
  "10": [
    { categoryId: 3, grade: null }, // Trigonometría (10°)
    { categoryId: 19, grade: "10" }, // Estadística 10°
  ],
  "11": [
    { categoryId: 4, grade: null }, // Cálculo Diferencial (11°)
    { categoryId: 19, grade: "11" }, // Estadística 11°
  ],
};

export const FULL_MAP_TOKEN = "full";

export function getAllowedGradesForCategory(categoryId: number): string[] {
  return SUBJECT_GRADES_BY_CATEGORY[Number(categoryId)] || [];
}

export function getCategoryGradeRangeLabel(categoryId: number): string | null {
  const allowed = getAllowedGradesForCategory(categoryId);
  if (allowed.length === 0) return null;
  if (allowed.length === 1) return `${allowed[0]}°`;
  return `${allowed[0]}°–${allowed[allowed.length - 1]}°`;
}

export function sanitizeGradesForCategory(categoryId: number, grades?: unknown): string[] {
  const allowed = getAllowedGradesForCategory(categoryId);
  if (allowed.length === 0 || !Array.isArray(grades)) return [];
  const allowedSet = new Set(allowed);
  const unique = new Set<string>();
  let hasFull = false;
  for (const g of grades) {
    const raw = String(g ?? "").trim();
    if (raw.toLowerCase() === FULL_MAP_TOKEN) {
      hasFull = true;
      continue;
    }
    const clean = raw.replace(/^grade-/i, "").trim();
    if (allowedSet.has(clean)) unique.add(clean);
  }
  const numeric = Array.from(unique).sort((a, b) => Number(a) - Number(b));
  if (hasFull && numeric.length === 0) return [];
  if (hasFull && numeric.length > 0) return [FULL_MAP_TOKEN, ...numeric];
  return numeric;
}

export function hasFullMapAssigned(categoryId: number, assignedGrades?: string[] | null): boolean {
  if (getAllowedGradesForCategory(categoryId).length === 0) return true;
  if (!Array.isArray(assignedGrades) || assignedGrades.length === 0) return true;
  return assignedGrades.some((g) => String(g ?? "").trim().toLowerCase() === FULL_MAP_TOKEN);
}

export function getNumericAssignedGrades(categoryId: number, assignedGrades?: string[] | null): string[] {
  const sanitized = sanitizeGradesForCategory(categoryId, assignedGrades);
  return sanitized.filter((g) => g !== FULL_MAP_TOKEN);
}

export function resolveCategoryStarViews(
  categoryId: number,
  assignedGrades?: string[] | null
): Array<{ key: string; grade: string | null }> {
  const views: Array<{ key: string; grade: string | null }> = [];
  if (hasFullMapAssigned(categoryId, assignedGrades)) {
    views.push({ key: String(categoryId), grade: null });
  }
  for (const g of getNumericAssignedGrades(categoryId, assignedGrades)) {
    views.push({ key: `${categoryId}:g${g}`, grade: g });
  }
  if (views.length === 0) {
    return [{ key: String(categoryId), grade: null }];
  }
  return views;
}

export function formatStarDisplayName(categoryName: string, grade: string | null): string {
  if (!grade) return categoryName;
  const trimmed = categoryName.trim();
  const shortName = /^geometr[ií]a\s+general$/i.test(trimmed) ? "Geometría" : trimmed;
  return `${shortName} ${grade}°`;
}

export function formatAssignedGradesLabel(grades?: string[] | null): string | null {
  if (!Array.isArray(grades) || grades.length === 0) return null;
  const hasFull = grades.some((g) => String(g ?? "").trim().toLowerCase() === FULL_MAP_TOKEN);
  const numeric = Array.from(
    new Set(
      grades
        .map((g) => String(g ?? "").trim())
        .filter((g) => g.toLowerCase() !== FULL_MAP_TOKEN && g !== "")
        .map((g) => g.replace(/^grade-/i, ""))
    )
  ).sort((a, b) => Number(a) - Number(b));

  if (numeric.length === 0) return null;
  const numLabel =
    numeric.length <= 2
      ? numeric.map((g) => `${g}°`).join(", ")
      : `${numeric[0]}°, ${numeric[1]}° +${numeric.length - 2}`;

  return hasFull ? `Súper + ${numLabel}` : numLabel;
}

export interface ClassroomMapScope {
  categoryId: number;
  grade: string | null; // null = Súper Mapa completo; "1".."11" = grado específico
}

/**
 * Sanitizes explicit category-to-grade/full-map assignments for a classroom,
 * preserving FULL_MAP_TOKEN when the user explicitly selects the Super Map
 * so it is distinguished from legacy NULL default_category_grades.
 */
export function sanitizeClassroomCategoryGrades(
  categoryIds: number[],
  rawGrades?: Record<string, unknown> | null,
  teacherAllowedGrades?: Record<string, string[]> | null
): Record<string, string[]> {
  const result: Record<string, string[]> = {};
  const uniqueIds = Array.from(
    new Set(categoryIds.map(Number).filter((n) => Number.isFinite(n) && n > 0))
  );

  for (const cid of uniqueIds) {
    const allowed = getAllowedGradesForCategory(cid);
    if (allowed.length === 0) continue; // Siempre es mapa completo

    const key = String(cid);
    const rawTeacherRestricted = Array.isArray(teacherAllowedGrades?.[key])
      ? teacherAllowedGrades![key]
      : [];
    const teacherAllowsFull = rawTeacherRestricted.some(
      (g) => String(g ?? "").trim().toLowerCase() === FULL_MAP_TOKEN
    );
    const teacherRestricted = rawTeacherRestricted.length > 0
      ? sanitizeGradesForCategory(cid, rawTeacherRestricted).filter((g) => g !== FULL_MAP_TOKEN)
      : [];

    const incomingRaw = rawGrades && typeof rawGrades === "object" ? (rawGrades as any)[key] : undefined;

    if (teacherRestricted.length > 0) {
      // Teacher plan restricts grades for this category (may also allow FULL_MAP_TOKEN)
      if (Array.isArray(incomingRaw) && incomingRaw.length > 0) {
        const wantsFull =
          teacherAllowsFull &&
          incomingRaw.some((g) => String(g ?? "").trim().toLowerCase() === FULL_MAP_TOKEN);
        const picked = sanitizeGradesForCategory(cid, incomingRaw).filter(
          (g) => g !== FULL_MAP_TOKEN && teacherRestricted.includes(g)
        );
        if (wantsFull && picked.length > 0) {
          result[key] = [FULL_MAP_TOKEN, ...picked];
        } else if (wantsFull) {
          result[key] = [FULL_MAP_TOKEN];
        } else {
          result[key] = picked.length > 0 ? picked : teacherRestricted;
        }
      } else {
        result[key] = teacherAllowsFull ? [FULL_MAP_TOKEN, ...teacherRestricted] : teacherRestricted;
      }
      continue;
    }

    if (Array.isArray(incomingRaw) && incomingRaw.length > 0) {
      const hasFull = incomingRaw.some((g) => String(g ?? "").trim().toLowerCase() === FULL_MAP_TOKEN);
      const numeric = sanitizeGradesForCategory(cid, incomingRaw).filter((g) => g !== FULL_MAP_TOKEN);
      if (hasFull && numeric.length === 0) {
        result[key] = [FULL_MAP_TOKEN];
      } else if (hasFull && numeric.length > 0) {
        result[key] = [FULL_MAP_TOKEN, ...numeric];
      } else if (numeric.length > 0) {
        result[key] = numeric;
      } else {
        result[key] = [FULL_MAP_TOKEN];
      }
    } else {
      result[key] = [FULL_MAP_TOKEN];
    }
  }

  return result;
}

/**
 * Resolves the exact list of map scopes (categoryId + grade|null) assigned to a classroom.
 * - Uses explicit `defaultCategoryGrades` when present.
 * - Falls back to regex on `classroom.grade` ONLY for legacy rows where `defaultCategoryGrades` is null/undefined.
 * - Respects teacher plan grade restrictions when `teacherAllowedGrades` is provided.
 */
export function resolveClassroomAssignedMapScopes(
  classroom: {
    grade?: string | null;
    defaultCategoryIds?: number[] | null;
    defaultCategoryGrades?: Record<string, string[]> | null;
  } | null | undefined,
  teacherAllowedGrades?: Record<string, string[]> | null
): ClassroomMapScope[] {
  if (!classroom || !Array.isArray(classroom.defaultCategoryIds) || classroom.defaultCategoryIds.length === 0) {
    return [];
  }

  const gradeMatch = String(classroom.grade || "").match(/\b(1[01]|[1-9])\b/);
  const clsGradeNum = gradeMatch ? gradeMatch[1] : null;
  const hasExplicitGradesMap =
    classroom.defaultCategoryGrades !== null &&
    classroom.defaultCategoryGrades !== undefined &&
    typeof classroom.defaultCategoryGrades === "object";

  const scopes: ClassroomMapScope[] = [];
  const seenCats = new Set<number>();

  for (const rawCid of classroom.defaultCategoryIds) {
    const cid = Number(rawCid);
    if (!Number.isFinite(cid) || cid <= 0 || seenCats.has(cid)) continue;
    seenCats.add(cid);

    const key = String(cid);
    const allowedGrades = getAllowedGradesForCategory(cid);
    if (allowedGrades.length === 0) {
      scopes.push({ categoryId: cid, grade: null });
      continue;
    }

    const rawTeacherRestricted = Array.isArray(teacherAllowedGrades?.[key])
      ? teacherAllowedGrades![key]
      : [];
    const teacherAllowsFull = rawTeacherRestricted.some(
      (g) => String(g ?? "").trim().toLowerCase() === FULL_MAP_TOKEN
    );
    const teacherRestricted = rawTeacherRestricted.length > 0
      ? sanitizeGradesForCategory(cid, rawTeacherRestricted).filter((g) => g !== FULL_MAP_TOKEN)
      : [];

    if (teacherRestricted.length > 0) {
      const explicitRaw = hasExplicitGradesMap ? classroom.defaultCategoryGrades![key] : undefined;
      if (Array.isArray(explicitRaw) && explicitRaw.length > 0) {
        const wantsFull =
          teacherAllowsFull &&
          explicitRaw.some((g) => String(g ?? "").trim().toLowerCase() === FULL_MAP_TOKEN);
        const intersected = sanitizeGradesForCategory(cid, explicitRaw).filter(
          (g) => g !== FULL_MAP_TOKEN && teacherRestricted.includes(g)
        );
        if (wantsFull) scopes.push({ categoryId: cid, grade: null });
        if (intersected.length > 0) {
          for (const g of intersected) scopes.push({ categoryId: cid, grade: g });
        } else if (!wantsFull) {
          for (const g of teacherRestricted) scopes.push({ categoryId: cid, grade: g });
        }
      } else {
        if (teacherAllowsFull) scopes.push({ categoryId: cid, grade: null });
        for (const g of teacherRestricted) scopes.push({ categoryId: cid, grade: g });
      }
      continue;
    }

    if (hasExplicitGradesMap && Object.prototype.hasOwnProperty.call(classroom.defaultCategoryGrades!, key)) {
      const views = resolveCategoryStarViews(cid, classroom.defaultCategoryGrades![key]);
      for (const v of views) {
        scopes.push({ categoryId: cid, grade: v.grade });
      }
      continue;
    }

    // Legacy fallback: classroom has no explicit defaultCategoryGrades yet
    if (clsGradeNum && allowedGrades.includes(clsGradeNum)) {
      scopes.push({ categoryId: cid, grade: clsGradeNum });
    } else {
      scopes.push({ categoryId: cid, grade: null });
    }
  }

  return scopes;
}

export function classroomHasMapScope(
  classroom: {
    grade?: string | null;
    defaultCategoryIds?: number[] | null;
    defaultCategoryGrades?: Record<string, string[]> | null;
  } | null | undefined,
  categoryId: number,
  grade: string | null | undefined,
  teacherAllowedGrades?: Record<string, string[]> | null
): boolean {
  const targetCat = Number(categoryId);
  const cleanGrade = String(grade ?? "").replace(/^grade-/i, "").trim();
  const normGrade = cleanGrade === "" || cleanGrade.toLowerCase() === FULL_MAP_TOKEN ? null : cleanGrade;

  return resolveClassroomAssignedMapScopes(classroom, teacherAllowedGrades).some(
    (s) => s.categoryId === targetCat && s.grade === normGrade
  );
}

export interface TeacherCategoryGradeRestriction {
  isRestricted: boolean;
  canUseFull: boolean;
  allowedGrades: string[];
  rawTokens: string[];
}

/**
 * Single source of truth for parsing a teacher's grade restriction on a category,
 * correctly separating FULL_MAP_TOKEN ("full") from numeric grade strings.
 */
export function parseTeacherCategoryGradeRestriction(
  categoryId: number,
  allowedCategoryGrades?: Record<string, string[]> | null
): TeacherCategoryGradeRestriction {
  const baseGrades = getAllowedGradesForCategory(categoryId);
  if (baseGrades.length === 0) {
    return { isRestricted: false, canUseFull: true, allowedGrades: [], rawTokens: [] };
  }
  const raw = allowedCategoryGrades?.[String(categoryId)];
  if (!Array.isArray(raw) || raw.length === 0) {
    return { isRestricted: false, canUseFull: true, allowedGrades: baseGrades, rawTokens: [] };
  }
  const canUseFull = raw.some((g) => String(g ?? "").trim().toLowerCase() === FULL_MAP_TOKEN);
  const numeric = sanitizeGradesForCategory(categoryId, raw).filter((g) => g !== FULL_MAP_TOKEN);
  if (!canUseFull && numeric.length === 0) {
    return { isRestricted: false, canUseFull: true, allowedGrades: baseGrades, rawTokens: [] };
  }
  const isRestricted = !(canUseFull && numeric.length === 0);
  const rawTokens = canUseFull
    ? numeric.length > 0
      ? [FULL_MAP_TOKEN, ...numeric]
      : [FULL_MAP_TOKEN]
    : numeric;
  return {
    isRestricted,
    canUseFull,
    allowedGrades: isRestricted ? numeric : baseGrades,
    rawTokens: isRestricted ? rawTokens : [],
  };
}

export function formatTeacherGradeRestrictionLabel(
  categoryId: number,
  allowedCategoryGrades?: Record<string, string[]> | null
): string | null {
  const r = parseTeacherCategoryGradeRestriction(categoryId, allowedCategoryGrades);
  if (!r.isRestricted || r.allowedGrades.length === 0) return null;
  const numLabel = r.allowedGrades.map((g) => `${g}°`).join(", ");
  return r.canUseFull ? `Súper + ${numLabel}` : `Grado ${numLabel}`;
}

export function buildTeacherRestrictedMapHref(
  categoryId: number,
  allowedCategoryGrades?: Record<string, string[]> | null,
  extraQuery?: string
): string {
  const r = parseTeacherCategoryGradeRestriction(categoryId, allowedCategoryGrades);
  const gradePart =
    r.isRestricted && !r.canUseFull && r.allowedGrades.length > 0
      ? `&grade=${encodeURIComponent(r.allowedGrades[0])}`
      : "";
  const extraPart = extraQuery ? `&${extraQuery.replace(/^&+/, "")}` : "";
  return `/category/${categoryId}?view=roadmap${gradePart}${extraPart}`;
}
