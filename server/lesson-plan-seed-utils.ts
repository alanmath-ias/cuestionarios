import { and, eq } from "drizzle-orm";
import { db } from "./db.js";
import {
  categories,
  subcategories,
  nodeContentMappings,
  quizzes,
  teacherLessonPlans,
} from "../shared/schema.js";
import type { TeacherLessonPlanContent } from "./ai-utils.js";

export interface OfficialLessonPlanInput {
  targetType: "node" | "quiz" | "topic";
  /** Clave única canónica, ej: 'node:1:c0-det-conjuntos', 'quiz:42', 'topic:ecuaciones-cuadraticas' */
  targetKey: string;
  title: string;
  topic: string;
  categoryId: number | null;
  gradeLevel?: string | null;
  durationMinutes?: number;
  focus?: string;
  selectedNodeIds?: string[];
  selectedNodeLabels?: string[];
  selectedQuizIds?: number[];
  planContent: TeacherLessonPlanContent;
  teacherNotes?: string;
  authorTeacherId?: number;
}

const LESSON_STOPWORDS = new Set([
  "de", "la", "el", "los", "las", "en", "y", "a", "para", "con", "por",
  "del", "al", "un", "una", "unos", "unas", "sobre", "clase", "tema", "temas",
  "curso", "guia", "repaso", "introduccion", "basico", "basica", "grado",
]);

export function normalizeOfficialTopic(raw: string): string {
  return String(raw || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .split(" ")
    .filter((t) => t.length > 0 && !LESSON_STOPWORDS.has(t))
    .join(" ");
}

function cleanYtUrl(v?: string | null): string | null {
  if (!v) return null;
  const t = String(v).trim();
  if (!t || t.toUpperCase() === "NULL") return null;
  return t;
}

function difficultyRank(d?: string | null): number {
  const k = String(d || "").toLowerCase();
  if (k === "easy" || k === "baja" || k === "basico") return 1;
  if (k === "medium" || k === "media" || k === "intermedio") return 2;
  if (k === "hard" || k === "alta" || k === "avanzado") return 3;
  return 4;
}

async function resolveSeedPlatformResources(input: OfficialLessonPlanInput) {
  const selectedNodeIds = input.selectedNodeIds || [];
  const selectedNodeLabels = input.selectedNodeLabels || [];
  const selectedQuizIds = input.selectedQuizIds || [];
  const categoryId = input.categoryId;

  const [catRows, subRows, mappingRows, quizRows] = await Promise.all([
    db.select({ id: categories.id, name: categories.name }).from(categories),
    db
      .select({
        id: subcategories.id,
        name: subcategories.name,
        categoryId: subcategories.categoryId,
        youtube_sublink: subcategories.youtube_sublink,
      })
      .from(subcategories),
    db
      .select({
        mapId: nodeContentMappings.mapId,
        nodeId: nodeContentMappings.nodeId,
        subcategoryId: nodeContentMappings.subcategoryId,
        additionalSubcategories: nodeContentMappings.additionalSubcategories,
        additionalQuizzes: nodeContentMappings.additionalQuizzes,
        overrideLabel: nodeContentMappings.overrideLabel,
      })
      .from(nodeContentMappings),
    db
      .select({
        id: quizzes.id,
        title: quizzes.title,
        description: quizzes.description,
        categoryId: quizzes.categoryId,
        subcategoryId: quizzes.subcategoryId,
        difficulty: quizzes.difficulty,
        youtubeLink: quizzes.youtubeLink,
        totalQuestions: quizzes.totalQuestions,
      })
      .from(quizzes),
  ]);

  const catById = new Map(catRows.map((c) => [c.id, c.name]));
  const subById = new Map(subRows.map((s) => [s.id, s]));
  const selectedNodeSet = new Set(selectedNodeIds);
  const selectedQuizSet = new Set(selectedQuizIds);
  const labelByNode = new Map<string, string>();
  selectedNodeIds.forEach((nid, i) => {
    if (selectedNodeLabels[i]) labelByNode.set(nid, selectedNodeLabels[i]);
  });

  const nodeSubIds = new Set<number>();
  const nodeQuizIds = new Set<number>();
  const recommendedNodes: any[] = [];

  for (const m of mappingRows) {
    const isSel = selectedNodeSet.has(m.nodeId) && (categoryId === null || m.mapId === categoryId);
    const primarySub = m.subcategoryId ? subById.get(m.subcategoryId) : null;
    const addSubs = Array.isArray(m.additionalSubcategories)
      ? m.additionalSubcategories.map(Number).filter(Number.isFinite)
      : [];
    const addQuizzes = Array.isArray(m.additionalQuizzes)
      ? m.additionalQuizzes.map(Number).filter(Number.isFinite)
      : [];
    const subSet = new Set<number>([...(m.subcategoryId ? [m.subcategoryId] : []), ...addSubs]);
    const nodeQuizzes = quizRows.filter((q) => (q.subcategoryId && subSet.has(q.subcategoryId)) || addQuizzes.includes(q.id));

    const containsSelectedQuiz = selectedQuizSet.size > 0 && nodeQuizzes.some((q) => selectedQuizSet.has(q.id));

    if (isSel || containsSelectedQuiz) {
      if (isSel) {
        subSet.forEach((sid) => nodeSubIds.add(sid));
        nodeQuizzes.forEach((q) => nodeQuizIds.add(q.id));
      }
      const qs = new URLSearchParams({ view: "roadmap", nodeId: m.nodeId });
      const gradePrefix = m.nodeId.match(/^g(1[01]|[1-9])-/i)?.[1];
      if (gradePrefix) qs.set("grade", gradePrefix);

      recommendedNodes.push({
        nodeId: m.nodeId,
        mapId: m.mapId,
        categoryName: catById.get(m.mapId) || "Materia",
        label: labelByNode.get(m.nodeId) || m.overrideLabel || primarySub?.name || m.nodeId,
        subcategoryId: m.subcategoryId || null,
        youtubeLink: cleanYtUrl(primarySub?.youtube_sublink),
        quizCount: nodeQuizzes.length,
        url: `/category/${m.mapId}?${qs.toString()}`,
        fromSelection: isSel,
      });
    }
  }

  for (const nid of selectedNodeIds) {
    if (!recommendedNodes.some((n) => n.nodeId === nid)) {
      const targetMap = categoryId || 1;
      const qs = new URLSearchParams({ view: "roadmap", nodeId: nid });
      const gradePrefix = nid.match(/^g(1[01]|[1-9])-/i)?.[1];
      if (gradePrefix) qs.set("grade", gradePrefix);
      recommendedNodes.push({
        nodeId: nid,
        mapId: targetMap,
        categoryName: catById.get(targetMap) || "Materia",
        label: labelByNode.get(nid) || nid,
        subcategoryId: null,
        youtubeLink: null,
        quizCount: 0,
        url: `/category/${targetMap}?${qs.toString()}`,
        fromSelection: true,
      });
    }
  }

  const recommendedQuizzes = quizRows
    .filter((q) => selectedQuizSet.has(q.id) || nodeQuizIds.has(q.id) || (q.subcategoryId && nodeSubIds.has(q.subcategoryId)))
    .sort((a, b) => {
      const aExp = selectedQuizSet.has(a.id) ? 0 : 1;
      const bExp = selectedQuizSet.has(b.id) ? 0 : 1;
      if (aExp !== bExp) return aExp - bExp;
      return difficultyRank(a.difficulty) - difficultyRank(b.difficulty);
    })
    .slice(0, 12)
    .map((q) => {
      const sub = q.subcategoryId ? subById.get(q.subcategoryId) : null;
      return {
        id: q.id,
        title: q.title,
        description: q.description || null,
        difficulty: q.difficulty || null,
        categoryId: q.categoryId,
        categoryName: catById.get(q.categoryId) || "Materia",
        subcategoryId: q.subcategoryId || null,
        subcategoryName: sub?.name || null,
        youtubeLink: cleanYtUrl(q.youtubeLink) || cleanYtUrl(sub?.youtube_sublink),
        totalQuestions: q.totalQuestions || null,
        fromSelection: selectedQuizSet.has(q.id),
      };
    });

  const seenUrls = new Set<string>();
  const videos: Array<{ title: string; url: string; sourceType: "node" | "quiz"; targetId: string | number }> = [];
  for (const n of recommendedNodes) {
    if (n.youtubeLink && !seenUrls.has(n.youtubeLink)) {
      seenUrls.add(n.youtubeLink);
      videos.push({ title: n.label, url: n.youtubeLink, sourceType: "node", targetId: n.nodeId });
    }
  }
  for (const q of recommendedQuizzes) {
    if (q.youtubeLink && !seenUrls.has(q.youtubeLink)) {
      seenUrls.add(q.youtubeLink);
      videos.push({ title: q.title, url: q.youtubeLink, sourceType: "quiz", targetId: q.id });
    }
  }

  const matchedCatId = categoryId || recommendedNodes[0]?.mapId || recommendedQuizzes[0]?.categoryId || null;

  return {
    matchedCategory: matchedCatId ? { id: matchedCatId, name: catById.get(matchedCatId) || "Materia" } : null,
    recommendedNodes: recommendedNodes.slice(0, 8),
    recommendedQuizzes,
    videos: videos.slice(0, 8),
    classroomInsights: null,
  };
}

/**
 * Inserta o actualiza (idempotente) una Guía Oficial de AlanMath.
 * Pensado para poblar la BD por lotes (nodos, cuestionarios o temas) con texto e imágenes.
 */
export async function upsertOfficialLessonPlan(input: OfficialLessonPlanInput): Promise<{
  action: "inserted" | "updated";
  id: number;
  targetKey: string;
}> {
  const targetKey = String(input.targetKey || "").trim();
  if (!targetKey) {
    throw new Error("targetKey es obligatorio para una guía oficial.");
  }

  const platformResources = await resolveSeedPlatformResources(input);
  const cleanGrade =
    input.gradeLevel && input.gradeLevel !== "general"
      ? String(input.gradeLevel).replace("grade-", "").trim()
      : null;

  const [existing] = await db
    .select({ id: teacherLessonPlans.id })
    .from(teacherLessonPlans)
    .where(and(eq(teacherLessonPlans.isOfficial, true), eq(teacherLessonPlans.targetKey, targetKey)))
    .limit(1);

  const values = {
    teacherId: input.authorTeacherId || 1,
    classroomId: null,
    title: input.title.trim(),
    topic: input.topic.trim(),
    normalizedTopic: normalizeOfficialTopic(input.topic),
    gradeLevel: cleanGrade,
    durationMinutes: input.durationMinutes || 50,
    focus: input.focus || "conceptual_y_practica",
    categoryId: input.categoryId ?? platformResources.matchedCategory?.id ?? null,
    selectedNodeIds: input.selectedNodeIds || [],
    selectedNodeLabels: input.selectedNodeLabels || [],
    selectedQuizIds: input.selectedQuizIds || [],
    platformResources,
    planContent: input.planContent,
    teacherNotes: input.teacherNotes || "",
    isShared: true,
    isOfficial: true,
    targetType: input.targetType,
    targetKey,
    updatedAt: new Date().toISOString(),
  };

  if (existing) {
    await db
      .update(teacherLessonPlans)
      .set(values)
      .where(eq(teacherLessonPlans.id, existing.id));
    return { action: "updated", id: existing.id, targetKey };
  }

  const [inserted] = await db
    .insert(teacherLessonPlans)
    .values(values)
    .returning({ id: teacherLessonPlans.id });

  return { action: "inserted", id: inserted.id, targetKey };
}

export async function upsertOfficialLessonPlansBatch(items: OfficialLessonPlanInput[]): Promise<{
  inserted: number;
  updated: number;
  total: number;
}> {
  let inserted = 0;
  let updated = 0;
  for (const item of items) {
    const res = await upsertOfficialLessonPlan(item);
    if (res.action === "inserted") inserted++;
    else updated++;
  }
  return { inserted, updated, total: items.length };
}
