import React from "react";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { resolveClassroomAssignedMapScopes } from "@shared/subject-grades";

/**
 * Formats a classroom grade string without duplicating the "Grado" prefix
 * (e.g. "Grado 4" -> "Grado 4", "4" -> "Grado 4", "Universitario" -> "Grado Universitario").
 */
export function formatGradeLabel(grade?: string | null): string {
  const clean = String(grade || "").trim();
  if (!clean) return "";
  if (/^grado\s+/i.test(clean)) return clean;
  return `Grado ${clean}`;
}

export interface ClassroomMapCustomizationSummary {
  categoryId: number;
  grade: string;
  hiddenCount: number;
  requiredCount: number;
  customQuizCount?: number;
}

export interface ResolvedClassroomMap {
  scopeKey: string;
  categoryId: number;
  categoryName: string;
  grade: string | null;
  shortScope: string;
  label: string;
  hiddenCount: number;
  requiredCount: number;
  customQuizCount: number;
  isCustomized: boolean;
  statusLabel: string;
  mapHref: string;
  customizeHref: string;
  previewStudentHref: string;
  studentViewHref: string;
}

/**
 * Resolves the exact map(s) a classroom's students see (subject + specific grade or full Super Map),
 * respecting explicit `defaultCategoryGrades` and any grade restrictions from a teacher's trial plan.
 */
export function resolveClassroomMaps(
  classroom: {
    id: number;
    grade?: string | null;
    defaultCategoryIds?: number[] | null;
    defaultCategoryGrades?: Record<string, string[]> | null;
    mapCustomizations?: ClassroomMapCustomizationSummary[] | null;
  } | null | undefined,
  categories: Array<{ id: number; name: string }> = [],
  teacherProfile?: { isUnlimitedCategories?: boolean; effectiveAllowedCategoryGrades?: Record<string, string[]> | null } | null
): ResolvedClassroomMap[] {
  if (!classroom || !Array.isArray(classroom.defaultCategoryIds) || classroom.defaultCategoryIds.length === 0) {
    return [];
  }

  const restrictedMap =
    teacherProfile && !teacherProfile.isUnlimitedCategories && teacherProfile.effectiveAllowedCategoryGrades
      ? teacherProfile.effectiveAllowedCategoryGrades
      : null;
  const customList = Array.isArray(classroom.mapCustomizations) ? classroom.mapCustomizations : [];
  const scopes = resolveClassroomAssignedMapScopes(classroom, restrictedMap);

  return scopes.map((scope) => {
    const cid = scope.categoryId;
    const resolvedGrade = scope.grade;
    const cat = categories.find((c) => Number(c.id) === cid);
    const categoryName = cat?.name || `Materia #${cid}`;

    const gradeKey = (resolvedGrade || "").replace(/^grade-/i, "").trim();
    const matchedCfg = customList.find(
      (cfg) =>
        Number(cfg.categoryId) === cid &&
        String(cfg.grade || "").replace(/^grade-/i, "").trim() === gradeKey
    );
    const hiddenCount = Number(matchedCfg?.hiddenCount || 0);
    const requiredCount = Number(matchedCfg?.requiredCount || 0);
    const customQuizCount = Number(matchedCfg?.customQuizCount || 0);
    const isCustomized = hiddenCount > 0 || requiredCount > 0 || customQuizCount > 0;

    const statusParts: string[] = [];
    if (hiddenCount > 0) statusParts.push(`${hiddenCount} oculto${hiddenCount === 1 ? "" : "s"}`);
    if (requiredCount > 0) statusParts.push(`★ ${requiredCount} meta${requiredCount === 1 ? "" : "s"}`);
    if (customQuizCount > 0) statusParts.push(`${customQuizCount} quiz${customQuizCount === 1 ? "" : "zes"}`);
    const statusLabel = statusParts.length > 0 ? statusParts.join(" · ") : "Completo";

    const gradeQs = resolvedGrade ? `&grade=${encodeURIComponent(resolvedGrade)}` : "";
    const shortScope = resolvedGrade ? `Grado ${resolvedGrade}°` : "Súper Mapa";
    const mapHref = `/category/${cid}?view=roadmap${gradeQs}`;
    const customizeHref = `/category/${cid}?view=roadmap${gradeQs}&customizeClassroomId=${classroom.id}`;
    const previewStudentHref = `/category/${cid}?view=roadmap${gradeQs}&customizeClassroomId=${classroom.id}&previewStudent=1`;

    return {
      scopeKey: `${cid}:${resolvedGrade ?? "full"}`,
      categoryId: cid,
      categoryName,
      grade: resolvedGrade,
      shortScope,
      label: `${categoryName} · ${shortScope}`,
      hiddenCount,
      requiredCount,
      customQuizCount,
      isCustomized,
      statusLabel,
      mapHref,
      customizeHref,
      previewStudentHref,
      studentViewHref: isCustomized ? previewStudentHref : mapHref,
    };
  });
}

interface TeacherHintProps {
  content: React.ReactNode;
  children: React.ReactNode;
  side?: "top" | "bottom" | "left" | "right";
  delayDuration?: number;
  disabled?: boolean;
}

/**
 * Non-intrusive contextual tooltip designed for Day-1 clarity.
 * Uses a 450ms delay by default so experienced teachers clicking quickly never see popups.
 */
export function TeacherHint({
  content,
  children,
  side = "top",
  delayDuration = 450,
  disabled = false,
}: TeacherHintProps) {
  if (disabled || !content) return <>{children}</>;
  return (
    <Tooltip delayDuration={delayDuration}>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent
        side={side}
        className="max-w-[260px] bg-slate-900/95 border border-white/15 text-slate-100 text-xs font-normal leading-snug px-3 py-2 shadow-xl backdrop-blur-md z-[80]"
      >
        {content}
      </TooltipContent>
    </Tooltip>
  );
}
