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
