import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, useEffect, useMemo } from "react";
import { Loader2, CheckCircle2, BookOpen, ChevronDown, ChevronUp, Lock, GraduationCap, Sparkles } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import {
    ALL_SCHOOL_GRADES,
    FULL_MAP_TOKEN,
    GRADE_BUNDLES,
    getAllowedGradesForCategory,
    getCategoryGradeRangeLabel,
    hasFullMapAssigned,
    getNumericAssignedGrades,
    sanitizeGradesForCategory,
    formatAssignedGradesLabel,
    parseTeacherCategoryGradeRestriction,
    formatTeacherGradeRestrictionLabel,
} from "@shared/subject-grades";

interface Category {
    id: number;
    name: string;
    description: string;
    colorClass: string;
    assignedGrades?: string[];
}

export interface TeacherPlanCategoryAccess {
    allowedCategoryIds: number[] | null;
    allowedCategoryGrades?: Record<string, string[]> | null;
    maxCategories: number | null;
    usedCategoryIds: number[];
}

interface UserCategoriesDialogProps {
    userId: number | null;
    username: string | null;
    isOpen: boolean;
    onClose: () => void;
    mode?: "admin" | "teacher";
    classroomId?: number;
    initialCategoryIds?: number[];
    initialCategoryGrades?: Record<number, string[]>;
    planAccess?: TeacherPlanCategoryAccess | null;
    onSaved?: () => void;
}

export function UserCategoriesDialog({
    userId,
    username,
    isOpen,
    onClose,
    mode = "admin",
    classroomId,
    initialCategoryIds,
    initialCategoryGrades,
    planAccess,
    onSaved,
}: UserCategoriesDialogProps) {
    const { toast } = useToast();
    const queryClient = useQueryClient();
    const [selectedCategories, setSelectedCategories] = useState<number[]>([]);
    const [selectedGrades, setSelectedGrades] = useState<Record<number, string[]>>({});
    const [expandedCategoryId, setExpandedCategoryId] = useState<number | null>(null);

    const isTeacherMode = mode === "teacher";

    // Fetch all categories
    const { data: allCategories = [], isLoading: isLoadingCategories } = useQuery<Category[]>({
        queryKey: ["/api/categories"],
        enabled: isOpen,
    });

    // Fetch user categories (admin mode only — teacher passes initial state from classroom detail)
    const { data: userCategories, isLoading: isLoadingUserCategories } = useQuery<any[]>({
        queryKey: [`/api/users/${userId}/categories`],
        enabled: !isTeacherMode && !!userId && isOpen,
    });

    const normalizeGradesForUi = (categoryId: number, rawGrades: unknown): string[] => {
        if (getAllowedGradesForCategory(categoryId).length === 0) return [];
        const sanitized = sanitizeGradesForCategory(categoryId, rawGrades);
        const numeric = getNumericAssignedGrades(categoryId, sanitized);
        if (hasFullMapAssigned(categoryId, sanitized) && numeric.length === 0) {
            return [FULL_MAP_TOKEN];
        }
        return sanitized;
    };

    // Sync state when modal opens or data loads
    useEffect(() => {
        if (!isOpen) {
            setExpandedCategoryId(null);
            return;
        }
        if (isTeacherMode) {
            const ids = Array.isArray(initialCategoryIds) ? initialCategoryIds.map(Number) : [];
            const gradeMap: Record<number, string[]> = {};
            for (const cid of ids) {
                const raw =
                    initialCategoryGrades && typeof initialCategoryGrades === "object"
                        ? (initialCategoryGrades[cid] ?? [])
                        : [];
                gradeMap[cid] = normalizeGradesForUi(cid, raw);
            }
            setSelectedCategories(Array.from(new Set(ids)));
            setSelectedGrades(gradeMap);
            return;
        }
        if (userCategories) {
            const ids: number[] = [];
            const gradeMap: Record<number, string[]> = {};
            for (const c of userCategories) {
                const cid = Number(c.user_categories?.categoryId ?? c.categories?.id ?? c.id);
                if (!Number.isFinite(cid) || cid <= 0) continue;
                ids.push(cid);
                const rawGrades = c.user_categories?.assignedGrades ?? c.assignedGrades ?? [];
                gradeMap[cid] = normalizeGradesForUi(cid, rawGrades);
            }
            setSelectedCategories(Array.from(new Set(ids)));
            setSelectedGrades(gradeMap);
        }
    }, [userCategories, isOpen, isTeacherMode, initialCategoryIds, initialCategoryGrades]);

    const getCategoryRestriction = (categoryId: number) =>
        parseTeacherCategoryGradeRestriction(categoryId, isTeacherMode ? planAccess?.allowedCategoryGrades : null);

    const getRestrictedGradesForCategory = (categoryId: number): string[] | null => {
        if (!isTeacherMode || !planAccess?.allowedCategoryGrades) return null;
        const r = parseTeacherCategoryGradeRestriction(categoryId, planAccess.allowedCategoryGrades);
        return r.isRestricted ? r.allowedGrades : null;
    };

    const isCategoryOutsideTeacherPlan = (categoryId: number): boolean => {
        if (!isTeacherMode || !planAccess) return false;
        return Boolean(
            Array.isArray(planAccess.allowedCategoryIds) &&
                planAccess.allowedCategoryIds.length > 0 &&
                !planAccess.allowedCategoryIds.includes(categoryId)
        );
    };

    // Check whether a teacher can enable a given category under their plan
    const getCategoryPlanBlockReason = (categoryId: number): string | null => {
        if (!isTeacherMode || !planAccess) return null;
        // When an explicit allowlist is set (e.g. a grade bundle like 9° -> [2, 22, 19]),
        // any subset of those allowed categories is permitted regardless of maxCategories.
        if (Array.isArray(planAccess.allowedCategoryIds) && planAccess.allowedCategoryIds.length > 0) {
            return planAccess.allowedCategoryIds.includes(categoryId) ? null : "Fuera de tu plan";
        }
        const alreadyAssignedInitially = (initialCategoryIds || []).includes(categoryId);
        const alreadyUsedByTeacher = (planAccess.usedCategoryIds || []).includes(categoryId);
        if (planAccess.maxCategories !== null && !alreadyAssignedInitially && !alreadyUsedByTeacher) {
            const currentPool = new Set<number>([
                ...(planAccess.usedCategoryIds || []),
                ...selectedCategories.filter((id) => !planAccess.allowedCategoryIds || planAccess.allowedCategoryIds.includes(id)),
            ]);
            if (!currentPool.has(categoryId) && currentPool.size >= planAccess.maxCategories) {
                return "Cupo lleno";
            }
        }
        return null;
    };

    const teacherUsedCount = useMemo(() => {
        if (!isTeacherMode || !planAccess) return 0;
        const pool = new Set<number>([
            ...(planAccess.usedCategoryIds || []),
            ...selectedCategories.filter((id) => !planAccess.allowedCategoryIds || planAccess.allowedCategoryIds.includes(id)),
        ]);
        return pool.size;
    }, [isTeacherMode, planAccess, selectedCategories]);

    const updateCategoriesMutation = useMutation({
        mutationFn: async () => {
            if (!userId) throw new Error("No user selected");
            const prevIds = Array.isArray(initialCategoryIds) ? initialCategoryIds.map(Number) : [];
            const payloadGrades: Record<number, string[]> = {};
            for (const cid of selectedCategories) {
                if (isTeacherMode && isCategoryOutsideTeacherPlan(cid)) continue;
                const nextSanitized = sanitizeGradesForCategory(cid, selectedGrades[cid] || []);
                if (isTeacherMode) {
                    const wasAssigned = prevIds.includes(cid);
                    if (wasAssigned) {
                        const prevRaw =
                            initialCategoryGrades && typeof initialCategoryGrades === "object"
                                ? (initialCategoryGrades[cid] ?? [])
                                : [];
                        const prevUi = normalizeGradesForUi(cid, prevRaw);
                        const nextUi = normalizeGradesForUi(cid, nextSanitized);
                        const unchanged =
                            prevUi.length === nextUi.length && prevUi.every((t) => nextUi.includes(t));
                        if (unchanged) continue;
                    }
                }
                payloadGrades[cid] = nextSanitized;
            }

            if (isTeacherMode) {
                if (!classroomId) throw new Error("Grupo no especificado");
                const prev = prevIds;
                const addCategoryIds = selectedCategories.filter((id) => !prev.includes(id));
                const removeCategoryIds = prev.filter((id) => !selectedCategories.includes(id));
                const response = await fetch(`/api/teacher/classrooms/${classroomId}/members/${userId}/categories`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    credentials: "include",
                    body: JSON.stringify({
                        addCategoryIds,
                        removeCategoryIds,
                        categoryGrades: payloadGrades,
                    }),
                });
                const data = await response.json().catch(() => ({}));
                if (!response.ok) throw new Error(data?.message || "No se pudieron actualizar las materias.");
                return data;
            }

            const response = await fetch(`/api/users/${userId}/categories`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                credentials: "include",
                body: JSON.stringify({
                    categoryIds: selectedCategories,
                    categoryGrades: payloadGrades,
                }),
            });
            const data = await response.json().catch(() => ({}));
            if (!response.ok) throw new Error(data?.message || "Failed to update categories");
            return data;
        },
        onSuccess: () => {
            if (!isTeacherMode) {
                queryClient.invalidateQueries({ queryKey: [`/api/users/${userId}/categories`] });
            }
            onSaved?.();
            toast({
                title: "Materias y grados actualizados",
                description: `Se guardó la asignación de ${username}.`,
            });
            onClose();
        },
        onError: (error: any) => {
            toast({
                title: "Error",
                description: error?.message || "No se pudieron actualizar las materias.",
                variant: "destructive",
            });
        },
    });

    const handleToggleCategory = (categoryId: number) => {
        const isSelected = selectedCategories.includes(categoryId);
        if (!isSelected) {
            const blockReason = getCategoryPlanBlockReason(categoryId);
            if (blockReason) {
                toast({
                    title: blockReason === "Cupo lleno" ? "Cupo de materias alcanzado" : "Materia no incluida en tu plan",
                    description:
                        blockReason === "Cupo lleno"
                            ? `Tu plan permite hasta ${planAccess?.maxCategories} materia(s).`
                            : "Esta materia no está autorizada en tu suscripción actual.",
                    variant: "destructive",
                });
                return;
            }
            setSelectedCategories((prev) => [...prev, categoryId]);
            if (getAllowedGradesForCategory(categoryId).length > 0) {
                const r = getCategoryRestriction(categoryId);
                setSelectedGrades((prev) => {
                    if (r.isRestricted) {
                        return { ...prev, [categoryId]: r.rawTokens };
                    }
                    const existing = prev[categoryId];
                    if (Array.isArray(existing) && existing.length > 0) return prev;
                    return { ...prev, [categoryId]: [FULL_MAP_TOKEN] };
                });
            }
            return;
        }
        if (isTeacherMode && isCategoryOutsideTeacherPlan(categoryId)) {
            toast({
                title: "Materia previa del alumno",
                description: "Esta materia pertenece a otro plan y se conserva intacta.",
            });
            return;
        }
        if (isTeacherMode) {
            const r = getCategoryRestriction(categoryId);
            if (r.isRestricted) {
                const current = selectedGrades[categoryId] || [];
                const outOfPlan = current.filter((t) =>
                    t === FULL_MAP_TOKEN ? !r.canUseFull : !r.allowedGrades.includes(t)
                );
                if (outOfPlan.length > 0) {
                    const hadInPlan = current.some((t) =>
                        t === FULL_MAP_TOKEN ? r.canUseFull : r.allowedGrades.includes(t)
                    );
                    if (hadInPlan) {
                        setSelectedGrades((prev) => ({ ...prev, [categoryId]: sortCategoryTokens(outOfPlan) }));
                        toast({
                            title: "Se quitaron tus grados",
                            description: "Los demás grados del estudiante se conservan intactos.",
                        });
                    } else {
                        toast({
                            title: "Grados previos del alumno",
                            description: "Los grados restantes pertenecen a otro plan y no se pueden eliminar desde tu cuenta.",
                        });
                    }
                    return;
                }
            }
        }
        setSelectedCategories((prev) => prev.filter((id) => id !== categoryId));
        if (expandedCategoryId === categoryId) setExpandedCategoryId(null);
    };

    const sortCategoryTokens = (tokens: string[]): string[] => {
        const hasFull = tokens.includes(FULL_MAP_TOKEN);
        const nums = Array.from(new Set(tokens.filter((t) => t !== FULL_MAP_TOKEN))).sort(
            (a, b) => Number(a) - Number(b)
        );
        return hasFull ? [FULL_MAP_TOKEN, ...nums] : nums;
    };

    const handleToggleGradeInCategory = (categoryId: number, grade: string) => {
        const r = getCategoryRestriction(categoryId);
        if (r.isRestricted && !r.allowedGrades.includes(String(grade))) {
            toast({
                title: "Grado no incluido en tu plan",
                description: `Tu plan permite únicamente ${formatTeacherGradeRestrictionLabel(categoryId, planAccess?.allowedCategoryGrades) || "los grados asignados"} en esta materia.`,
                variant: "destructive",
            });
            return;
        }
        const current = selectedGrades[categoryId] || [];
        const nextTokens = current.includes(grade)
            ? current.filter((g) => g !== grade)
            : sortCategoryTokens([...current, grade]);

        if (nextTokens.length === 0) {
            setSelectedGrades((prev) => ({ ...prev, [categoryId]: [] }));
            setSelectedCategories((prev) => prev.filter((id) => id !== categoryId));
            if (expandedCategoryId === categoryId) setExpandedCategoryId(null);
            return;
        }

        setSelectedGrades((prev) => ({ ...prev, [categoryId]: nextTokens }));
    };

    const handleToggleFullMapForCategory = (categoryId: number) => {
        const r = getCategoryRestriction(categoryId);
        if (r.isRestricted && !r.canUseFull) {
            toast({
                title: "Súper Mapa no incluido en tu plan",
                description: `Tu plan permite únicamente ${formatTeacherGradeRestrictionLabel(categoryId, planAccess?.allowedCategoryGrades) || "los grados asignados"} en esta materia.`,
                variant: "destructive",
            });
            return;
        }
        const current = selectedGrades[categoryId] || [];
        const nextTokens = current.includes(FULL_MAP_TOKEN)
            ? current.filter((t) => t !== FULL_MAP_TOKEN)
            : sortCategoryTokens([FULL_MAP_TOKEN, ...current]);

        if (nextTokens.length === 0) {
            setSelectedGrades((prev) => ({ ...prev, [categoryId]: [] }));
            setSelectedCategories((prev) => prev.filter((id) => id !== categoryId));
            if (expandedCategoryId === categoryId) setExpandedCategoryId(null);
            return;
        }

        setSelectedGrades((prev) => ({ ...prev, [categoryId]: nextTokens }));
    };

    const getAllowedBundleItems = (grade: string) => {
        const bundle = GRADE_BUNDLES[grade] || [];
        return bundle.filter((item) => {
            if (!allCategories.some((c) => c.id === item.categoryId)) return false;
            if (!isTeacherMode || !planAccess) return true;
            if (isCategoryOutsideTeacherPlan(item.categoryId)) return false;
            if (item.grade === null) return true;
            const r = getCategoryRestriction(item.categoryId);
            return !r.isRestricted || r.allowedGrades.includes(String(item.grade));
        });
    };

    const isGradeBundleActive = (grade: string): boolean => {
        const effectiveBundle = getAllowedBundleItems(grade);
        if (effectiveBundle.length === 0) return false;
        return effectiveBundle.every((item) => {
            if (!selectedCategories.includes(item.categoryId)) return false;
            if (item.grade === null) return true;
            return (selectedGrades[item.categoryId] || []).includes(item.grade);
        });
    };

    const handleQuickToggleGradeBundle = (grade: string) => {
        const bundle = GRADE_BUNDLES[grade];
        if (!bundle) return;

        const effectiveBundle = getAllowedBundleItems(grade);
        const alreadyFullyActive = isGradeBundleActive(grade);

        if (alreadyFullyActive) {
            // Remove this grade only from bundle categories allowed in the teacher's plan
            const nextGrades: Record<number, string[]> = { ...selectedGrades };
            for (const item of effectiveBundle) {
                if (item.grade !== null) {
                    nextGrades[item.categoryId] = (nextGrades[item.categoryId] || []).filter((g) => g !== item.grade);
                }
            }
            setSelectedGrades(nextGrades);
            setSelectedCategories((prev) =>
                prev.filter((cid) => {
                    const entry = effectiveBundle.find((b) => b.categoryId === cid);
                    if (!entry) return true;
                    if (entry.grade === null) return false;
                    return (nextGrades[cid] || []).length > 0;
                })
            );
            return;
        }

        // Activate bundle respecting teacher plan limits (grade-only when category wasn't already selected)
        const nextCats = new Set(selectedCategories);
        const nextGrades: Record<number, string[]> = { ...selectedGrades };
        const skipped: string[] = [];

        for (const item of bundle) {
            const existsInCatalog = allCategories.some((c) => c.id === item.categoryId);
            if (!existsInCatalog) continue;

            const wasAlreadySelected = nextCats.has(item.categoryId);
            if (isTeacherMode && planAccess) {
                const r = getCategoryRestriction(item.categoryId);
                if (r.isRestricted && (item.grade === null ? !r.canUseFull : !r.allowedGrades.includes(String(item.grade)))) {
                    skipped.push(allCategories.find((c) => c.id === item.categoryId)?.name || String(item.categoryId));
                    continue;
                }
            }
            if (!wasAlreadySelected) {
                if (isTeacherMode && planAccess) {
                    const hasAllowlist =
                        Array.isArray(planAccess.allowedCategoryIds) && planAccess.allowedCategoryIds.length > 0;
                    if (hasAllowlist) {
                        if (!planAccess.allowedCategoryIds!.includes(item.categoryId)) {
                            skipped.push(allCategories.find((c) => c.id === item.categoryId)?.name || String(item.categoryId));
                            continue;
                        }
                    } else {
                        const alreadyAssignedInitially = (initialCategoryIds || []).includes(item.categoryId);
                        const alreadyUsed = (planAccess.usedCategoryIds || []).includes(item.categoryId);
                        if (planAccess.maxCategories !== null && !alreadyAssignedInitially && !alreadyUsed) {
                            const pool = new Set<number>([
                                ...(planAccess.usedCategoryIds || []),
                                ...Array.from(nextCats),
                            ]);
                            if (pool.size >= planAccess.maxCategories) {
                                skipped.push(allCategories.find((c) => c.id === item.categoryId)?.name || String(item.categoryId));
                                continue;
                            }
                        }
                    }
                }
                nextCats.add(item.categoryId);
                if (item.grade !== null) {
                    nextGrades[item.categoryId] = [item.grade];
                    continue;
                }
            }

            if (item.grade !== null) {
                const cur = nextGrades[item.categoryId] || [];
                nextGrades[item.categoryId] = sortCategoryTokens([...cur, item.grade]);
            }
        }

        setSelectedCategories(Array.from(nextCats));
        setSelectedGrades(nextGrades);

        if (skipped.length > 0) {
            toast({
                title: `Grado ${grade}° aplicado parcialmente`,
                description: `Omitido por límites de tu plan: ${skipped.join(", ")}.`,
            });
        } else {
            toast({
                title: `Paquete de Grado ${grade}° seleccionado`,
                description: "Puedes combinar grados o activar el Súper Mapa dentro de cada materia.",
            });
        }
    };

    const allActiveGradesSummary = useMemo(() => {
        const set = new Set<string>();
        for (const cid of selectedCategories) {
            (selectedGrades[cid] || [])
                .filter((g) => g !== FULL_MAP_TOKEN)
                .forEach((g) => set.add(g));
        }
        return Array.from(set).sort((a, b) => Number(a) - Number(b));
    }, [selectedCategories, selectedGrades]);

    const isLoading = isLoadingCategories || (!isTeacherMode && isLoadingUserCategories);

    return (
        <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="sm:max-w-[740px] w-[95vw] bg-slate-900 border-white/10 text-slate-200 shadow-2xl max-h-[88dvh] sm:max-h-[90vh] p-4 sm:p-6 gap-3 sm:gap-4 rounded-xl flex flex-col">
                <DialogHeader className="shrink-0 pr-7 text-left">
                    <DialogTitle className="flex items-start sm:items-center gap-2 text-base sm:text-xl leading-snug text-slate-100">
                        <BookOpen className="h-5 w-5 text-blue-400 shrink-0 mt-0.5 sm:mt-0" />
                        <span className="min-w-0 line-clamp-2 sm:truncate">
                            Gestionar Materias y Grados{" "}
                            <span className="text-blue-300 font-semibold">— {username}</span>
                        </span>
                    </DialogTitle>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400 pt-1">
                        <span>
                            Elige materias completas o fija uno o varios grados específicos dentro de cada materia.
                        </span>
                        {isTeacherMode &&
                            planAccess &&
                            (planAccess.maxCategories !== null ||
                                (Array.isArray(planAccess.allowedCategoryIds) &&
                                    planAccess.allowedCategoryIds.length > 0)) && (() => {
                                const allTokens = planAccess.allowedCategoryGrades
                                    ? Object.values(planAccess.allowedCategoryGrades).flat().map((t) => String(t).trim()).filter(Boolean)
                                    : [];
                                const hasFullToken = allTokens.some((t) => t.toLowerCase() === FULL_MAP_TOKEN);
                                const gradeValues = Array.from(
                                    new Set(allTokens.filter((t) => t.toLowerCase() !== FULL_MAP_TOKEN))
                                ).sort((a, b) => Number(a) - Number(b));
                                const allowedCount = Array.isArray(planAccess.allowedCategoryIds)
                                    ? planAccess.allowedCategoryIds.length
                                    : 0;
                                const badgeLabel =
                                    gradeValues.length > 0
                                        ? hasFullToken
                                            ? `Plan: Súper + Grado ${gradeValues.map((g) => `${g}°`).join(", ")} (${allowedCount} mapa${allowedCount === 1 ? "" : "s"})`
                                            : `Plan: Grado ${gradeValues.map((g) => `${g}°`).join(", ")} (${allowedCount} mapa${allowedCount === 1 ? "" : "s"} incluido${allowedCount === 1 ? "" : "s"})`
                                        : allowedCount > 0
                                            ? `Plan: ${allowedCount} materia${allowedCount === 1 ? "" : "s"} incluida${allowedCount === 1 ? "" : "s"} (grados ilimitados)`
                                            : `Plan: ${teacherUsedCount}/${planAccess.maxCategories} materia${planAccess.maxCategories === 1 ? "" : "s"} (grados ilimitados)`;
                                return (
                                    <Badge className="bg-cyan-500/15 text-cyan-300 border border-cyan-500/35 text-[10px] font-bold">
                                        {badgeLabel}
                                    </Badge>
                                );
                            })()}
                    </div>
                </DialogHeader>

                {isLoading ? (
                    <div className="flex justify-center p-10">
                        <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
                    </div>
                ) : (
                    <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain space-y-4 pr-1 py-1 sm:py-2">
                        {/* Quick-assign strip by school grade */}
                        <div className="p-3 rounded-xl bg-slate-950/60 border border-white/10 space-y-2">
                            <div className="flex items-center justify-between gap-2 flex-wrap">
                                <span className="text-[11px] font-bold uppercase tracking-wider text-cyan-300 flex items-center gap-1.5">
                                    <Sparkles className="w-3.5 h-3.5" />
                                    Asignación rápida por grado
                                </span>
                                <span className="text-[10px] text-slate-500">
                                    Un clic activa las materias base de ese grado
                                </span>
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                                {ALL_SCHOOL_GRADES.map((g) => {
                                    const active = isGradeBundleActive(g);
                                    const bundle = GRADE_BUNDLES[g] || [];
                                    const isGradeBundleAllowed =
                                        !isTeacherMode ||
                                        !planAccess ||
                                        bundle.some((item) => {
                                            if (isCategoryOutsideTeacherPlan(item.categoryId)) return false;
                                            if (item.grade === null) return true;
                                            const restricted = getRestrictedGradesForCategory(item.categoryId);
                                            return !restricted || restricted.includes(String(item.grade));
                                        });
                                    if (isTeacherMode && planAccess && !isGradeBundleAllowed && !active) {
                                        return null;
                                    }
                                    return (
                                        <button
                                            key={g}
                                            type="button"
                                            disabled={!isGradeBundleAllowed && !active}
                                            onClick={() => handleQuickToggleGradeBundle(g)}
                                            className={cn(
                                                "h-8 sm:h-7 min-w-[40px] sm:min-w-[38px] px-2 rounded-lg text-xs font-bold border transition-all cursor-pointer",
                                                active
                                                    ? "bg-cyan-500 text-slate-950 border-cyan-300 shadow-[0_0_10px_rgba(6,182,212,0.45)]"
                                                    : "bg-slate-900 text-slate-300 border-white/10 hover:bg-slate-800 hover:border-cyan-400/50 hover:text-white",
                                                !isGradeBundleAllowed && !active && "opacity-40 cursor-not-allowed"
                                            )}
                                            title={
                                                active
                                                    ? `Quitar paquete de Grado ${g}°`
                                                    : `Activar materias recomendadas para Grado ${g}°`
                                            }
                                        >
                                            {g}°
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Subject Grid with inline expandable grade drawers */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            {allCategories.length === 0 ? (
                                <p className="col-span-full text-center text-slate-500 py-6">
                                    No hay materias disponibles.
                                </p>
                            ) : (
                                allCategories.map((category) => {
                                    const isSelected = selectedCategories.includes(category.id);
                                    const outsidePlan = isCategoryOutsideTeacherPlan(category.id);
                                    const restriction = getCategoryRestriction(category.id);
                                    const restrictionLabel = formatTeacherGradeRestrictionLabel(category.id, isTeacherMode ? planAccess?.allowedCategoryGrades : null);
                                    const blockReason = !isSelected ? getCategoryPlanBlockReason(category.id) : null;
                                    const allowedGrades = getAllowedGradesForCategory(category.id);
                                    const visibleGrades = restriction.isRestricted
                                        ? allowedGrades.filter((g) => restriction.allowedGrades.includes(g))
                                        : allowedGrades;
                                    const hasGrades = allowedGrades.length > 0;
                                    const rangeLabel = getCategoryGradeRangeLabel(category.id);
                                    const catGrades = selectedGrades[category.id] || [];
                                    const outOfPlanGrades = restriction.isRestricted
                                        ? catGrades.filter(
                                              (t) =>
                                                  t === FULL_MAP_TOKEN
                                                      ? !restriction.canUseFull
                                                      : !restriction.allowedGrades.includes(t)
                                          )
                                        : [];
                                    const gradesSummary = formatAssignedGradesLabel(catGrades);
                                    const isExpanded = isSelected && hasGrades && !outsidePlan && expandedCategoryId === category.id;

                                    return (
                                        <div
                                            key={category.id}
                                            className={cn(
                                                "rounded-xl border transition-all duration-200 overflow-hidden",
                                                isSelected
                                                    ? "border-blue-500/55 bg-blue-500/10 shadow-md shadow-blue-950/30"
                                                    : blockReason
                                                        ? "border-white/5 bg-slate-950/50 opacity-60"
                                                        : "border-white/10 bg-slate-800/35 hover:border-slate-500/60 hover:bg-slate-800/60",
                                                isExpanded && "sm:col-span-2"
                                            )}
                                        >
                                            <div
                                                className="cursor-pointer flex items-center justify-between gap-2 p-2.5 sm:p-3"
                                                onClick={() => handleToggleCategory(category.id)}
                                            >
                                                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                                    <div className={cn("w-2.5 h-2.5 rounded-full shrink-0 ring-2 ring-white/10", category.colorClass)} />
                                                    <div className="min-w-0 flex-1">
                                                        <div className={cn("font-semibold text-sm truncate", isSelected ? "text-blue-200" : "text-slate-200")}>
                                                            {category.name}
                                                        </div>
                                                        {isSelected && outsidePlan ? (
                                                            <div className="text-[10px] text-slate-400 flex items-center gap-1">
                                                                Previa del alumno
                                                            </div>
                                                        ) : hasGrades ? (
                                                            <div className="text-[10px] text-slate-400">
                                                                {restrictionLabel
                                                                    ? `Incluido: ${restrictionLabel}`
                                                                    : `Mapas por grado: ${rangeLabel}`}
                                                            </div>
                                                        ) : blockReason ? (
                                                            <div className="text-[10px] text-amber-300/90 flex items-center gap-1">
                                                                <Lock className="w-2.5 h-2.5" /> {blockReason}
                                                            </div>
                                                        ) : null}
                                                    </div>
                                                </div>

                                                <div className="flex items-center gap-1.5 shrink-0">
                                                    {isSelected && hasGrades && !outsidePlan && (
                                                        <button
                                                            type="button"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                setExpandedCategoryId((prev) => (prev === category.id ? null : category.id));
                                                            }}
                                                            className={cn(
                                                                "h-7 sm:h-6 px-2 max-w-[132px] sm:max-w-none rounded-md text-[10px] font-bold border transition-all flex items-center gap-1 cursor-pointer",
                                                                catGrades.some((g) => g !== FULL_MAP_TOKEN)
                                                                    ? "bg-cyan-500/20 text-cyan-200 border-cyan-400/45 hover:bg-cyan-500/30"
                                                                    : "bg-slate-900/90 text-slate-300 border-white/15 hover:bg-slate-800 hover:text-white"
                                                            )}
                                                            title="Elegir Súper Mapa o grados específicos de esta materia"
                                                        >
                                                            <GraduationCap className="w-3 h-3 shrink-0" />
                                                            <span className="truncate">{gradesSummary || "Súper Mapa"}</span>
                                                            {isExpanded ? <ChevronUp className="w-3 h-3 shrink-0" /> : <ChevronDown className="w-3 h-3 shrink-0" />}
                                                        </button>
                                                    )}

                                                    <div
                                                        className={cn(
                                                            "w-5 h-5 rounded-full flex items-center justify-center transition-all duration-200 shrink-0",
                                                            isSelected
                                                                ? "bg-blue-500 text-white shadow-sm shadow-blue-500/30"
                                                                : blockReason
                                                                    ? "bg-slate-800 text-slate-500"
                                                                    : "bg-slate-700/60 text-transparent"
                                                        )}
                                                    >
                                                        {blockReason ? <Lock className="h-3 w-3" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Inline Grade Picker Drawer */}
                                            {isExpanded && (
                                                <div
                                                    className="px-3 pb-3 pt-2 border-t border-blue-400/20 bg-slate-950/60 space-y-2"
                                                    onClick={(e) => e.stopPropagation()}
                                                >
                                                    <div className="text-[11px] text-slate-300 flex items-center justify-between gap-2 flex-wrap">
                                                        <span>
                                                            Mapas activos para <strong className="text-white">{category.name}</strong> (cada opción crea su propia estrella en el dashboard):
                                                        </span>
                                                    </div>
                                                    <div className="flex flex-wrap gap-1.5">
                                                        {(!restriction.isRestricted || restriction.canUseFull) && (
                                                            <button
                                                                type="button"
                                                                onClick={() => handleToggleFullMapForCategory(category.id)}
                                                                className={cn(
                                                                    "h-8 sm:h-7 px-2.5 rounded-lg text-[11px] font-bold border transition-all cursor-pointer",
                                                                    catGrades.includes(FULL_MAP_TOKEN)
                                                                        ? "bg-blue-600 text-white border-blue-400"
                                                                        : "bg-slate-900 text-slate-300 border-white/15 hover:bg-slate-800 hover:text-white"
                                                                )}
                                                            >
                                                                Súper Mapa
                                                            </button>
                                                        )}
                                                        {visibleGrades.map((g) => {
                                                            const gActive = catGrades.includes(g);
                                                            return (
                                                                <button
                                                                    key={g}
                                                                    type="button"
                                                                    onClick={() => handleToggleGradeInCategory(category.id, g)}
                                                                    className={cn(
                                                                        "h-8 sm:h-7 min-w-[38px] px-2 rounded-lg text-[11px] font-bold border transition-all cursor-pointer",
                                                                        gActive
                                                                            ? "bg-cyan-500 text-slate-950 border-cyan-300"
                                                                            : "bg-slate-900 text-slate-300 border-white/15 hover:bg-slate-800 hover:border-cyan-400/50 hover:text-white"
                                                                    )}
                                                                >
                                                                    {g}°
                                                                </button>
                                                            );
                                                        })}
                                                        {outOfPlanGrades.map((t) => (
                                                            <span
                                                                key={`ext-${t}`}
                                                                title="Asignado previamente fuera de tu plan (se conserva intacto)"
                                                                className="h-8 sm:h-7 px-2 rounded-lg text-[11px] font-semibold border border-white/10 bg-slate-900/60 text-slate-400 inline-flex items-center gap-1"
                                                            >
                                                                <Lock className="w-2.5 h-2.5 opacity-70" />
                                                                {t === FULL_MAP_TOKEN ? "Súper Mapa" : `${t}°`}
                                                            </span>
                                                        ))}
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    );
                                })
                            )}
                        </div>
                    </div>
                )}

                <DialogFooter className="shrink-0 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 sm:gap-3 border-t border-white/10 pt-3 sm:space-x-0">
                    <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-400">
                        <span className="font-semibold text-slate-200">
                            {selectedCategories.length} materia{selectedCategories.length === 1 ? "" : "s"}
                        </span>
                        {allActiveGradesSummary.length > 0 && (
                            <>
                                <span>·</span>
                                <span className="text-cyan-300 font-semibold">
                                    Grados: {allActiveGradesSummary.map((g) => `${g}°`).join(", ")}
                                </span>
                            </>
                        )}
                    </div>
                    <div className="flex items-center gap-2 w-full sm:w-auto sm:justify-end">
                        <Button
                            variant="outline"
                            onClick={onClose}
                            className="flex-1 sm:flex-none bg-slate-800 text-slate-200 border-slate-700 hover:bg-slate-700 hover:text-white"
                        >
                            Cancelar
                        </Button>
                        <Button
                            onClick={() => updateCategoriesMutation.mutate()}
                            disabled={updateCategoriesMutation.isPending}
                            className="flex-1 sm:flex-none bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-500/20"
                        >
                            {updateCategoriesMutation.isPending ? (
                                <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    Guardando...
                                </>
                            ) : (
                                "Guardar Cambios"
                            )}
                        </Button>
                    </div>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
