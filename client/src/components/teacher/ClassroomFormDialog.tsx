import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Link } from "wouter";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import {
  ALL_SCHOOL_GRADES,
  FULL_MAP_TOKEN,
  GRADE_BUNDLES,
  getAllowedGradesForCategory,
  parseTeacherCategoryGradeRestriction,
  resolveClassroomAssignedMapScopes,
} from "@shared/subject-grades";
import { Check, GraduationCap, Loader2, Lock, Map as MapIcon, X } from "lucide-react";

export interface ClassroomFormTarget {
  id: number;
  name: string;
  description?: string | null;
  grade?: string | null;
  defaultCategoryIds?: number[] | null;
  defaultCategoryGrades?: Record<string, string[]> | null;
  requiresApproval?: boolean;
  studentCount?: number;
}

interface ClassroomFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: "create" | "edit";
  classroom?: ClassroomFormTarget | null;
  categories: any[];
  profile?: any;
  isTeacherRole: boolean;
  onSaved?: (updated: any) => void;
}

export function ClassroomFormDialog({
  open,
  onOpenChange,
  mode,
  classroom,
  categories,
  profile,
  isTeacherRole,
  onSaved,
}: ClassroomFormDialogProps) {
  const { toast } = useToast();
  const [name, setName] = useState("");
  const [grade, setGrade] = useState("");
  const [description, setDescription] = useState("");
  const [requiresApproval, setRequiresApproval] = useState(false);
  const [syncToExistingMembers, setSyncToExistingMembers] = useState(true);
  // Maps categoryId -> list of tokens (FULL_MAP_TOKEN and/or numeric grade strings).
  // For categories without grade sub-maps, value is [].
  const [selectedMap, setSelectedMap] = useState<Record<number, string[]>>({});

  const restrictedGradesMap: Record<string, string[]> | null = useMemo(() => {
    if (!isTeacherRole || !profile || profile.isUnlimitedCategories) return null;
    return profile.effectiveAllowedCategoryGrades && typeof profile.effectiveAllowedCategoryGrades === "object"
      ? profile.effectiveAllowedCategoryGrades
      : null;
  }, [isTeacherRole, profile]);

  const unlockedCategories = useMemo(() => {
    if (!isTeacherRole || !profile || profile.isUnlimitedCategories) return categories;
    if (!profile.licenseActive) return [];
    const hasExplicitAllowlist =
      Array.isArray(profile.effectiveAllowedCategoryIds) && profile.effectiveAllowedCategoryIds.length > 0;
    if (hasExplicitAllowlist) {
      const allowed = profile.effectiveAllowedCategoryIds.map(Number);
      return categories.filter((c: any) => allowed.includes(Number(c.id)));
    }
    if (profile.effectiveMaxCategories !== null) {
      const usedIds = (profile.usedCategoryIds || []).map(Number);
      if (usedIds.length < profile.effectiveMaxCategories || mode === "edit") {
        return categories;
      }
      return categories.filter((c: any) => usedIds.includes(Number(c.id)));
    }
    return categories;
  }, [isTeacherRole, profile, categories, mode]);

  const unlockedCatIdsSet = useMemo(
    () => new Set(unlockedCategories.map((c: any) => Number(c.id))),
    [unlockedCategories]
  );

  // Initialize form only when dialog opens (after teacher profile is ready) or switches target classroom
  const initKeyRef = useRef<string>("");
  useEffect(() => {
    if (!open) {
      initKeyRef.current = "";
      return;
    }
    if (isTeacherRole && profile === undefined) return;
    const nextKey = `${mode}:${classroom?.id ?? "new"}`;
    if (initKeyRef.current === nextKey) return;
    initKeyRef.current = nextKey;

    if (mode === "edit" && classroom) {
      setName(classroom.name || "");
      setGrade(classroom.grade || "");
      setDescription(classroom.description || "");
      setRequiresApproval(Boolean(classroom.requiresApproval));
      setSyncToExistingMembers(true);

      const initial: Record<number, string[]> = {};
      const resolved = resolveClassroomAssignedMapScopes(classroom, restrictedGradesMap);
      for (const scope of resolved) {
        const hasGrades = getAllowedGradesForCategory(scope.categoryId).length > 0;
        if (!hasGrades) {
          initial[scope.categoryId] = [];
          continue;
        }
        const token = scope.grade === null ? FULL_MAP_TOKEN : scope.grade;
        if (!initial[scope.categoryId]) initial[scope.categoryId] = [];
        if (!initial[scope.categoryId].includes(token)) {
          initial[scope.categoryId].push(token);
        }
      }
      setSelectedMap(initial);
    } else {
      setName("");
      setGrade("");
      setDescription("");
      setRequiresApproval(false);
      setSyncToExistingMembers(true);
      setSelectedMap({});
    }
  }, [open, mode, classroom, isTeacherRole, profile, restrictedGradesMap]);

  const getCategoryPlanGrades = (catId: number): { allowedGrades: string[]; canUseFull: boolean } => {
    const r = parseTeacherCategoryGradeRestriction(catId, restrictedGradesMap);
    return { allowedGrades: r.allowedGrades, canUseFull: r.canUseFull };
  };

  // School grades available given the teacher's unlocked plan
  const quickGradeOptions = useMemo(() => {
    return ALL_SCHOOL_GRADES.filter((g) => {
      const bundle = GRADE_BUNDLES[g] || [];
      return bundle.some((item) => {
        if (!unlockedCatIdsSet.has(item.categoryId)) return false;
        if (item.grade === null) return true;
        const { allowedGrades } = getCategoryPlanGrades(item.categoryId);
        return allowedGrades.includes(item.grade);
      });
    });
  }, [unlockedCatIdsSet, restrictedGradesMap]);

  const isQuickGradeActive = (g: string) => {
    const bundle = (GRADE_BUNDLES[g] || []).filter((item) => {
      if (!unlockedCatIdsSet.has(item.categoryId)) return false;
      if (item.grade === null) return true;
      return getCategoryPlanGrades(item.categoryId).allowedGrades.includes(item.grade);
    });
    if (bundle.length === 0) return false;
    return bundle.every((item) => {
      const cur = selectedMap[item.categoryId];
      if (!cur) return false;
      if (item.grade === null) return true;
      return cur.includes(item.grade);
    });
  };

  const toggleQuickGrade = (g: string) => {
    const bundle = (GRADE_BUNDLES[g] || []).filter((item) => {
      if (!unlockedCatIdsSet.has(item.categoryId)) return false;
      if (item.grade === null) return true;
      return getCategoryPlanGrades(item.categoryId).allowedGrades.includes(item.grade);
    });
    if (bundle.length === 0) return;

    const active = isQuickGradeActive(g);
    setSelectedMap((prev) => {
      const next: Record<number, string[]> = { ...prev };
      for (const item of bundle) {
        if (item.grade === null) {
          if (active) delete next[item.categoryId];
          else next[item.categoryId] = [];
          continue;
        }
        const cur = next[item.categoryId] ? [...next[item.categoryId]] : [];
        if (active) {
          const filtered = cur.filter((t) => t !== item.grade);
          if (filtered.length === 0) delete next[item.categoryId];
          else next[item.categoryId] = filtered;
        } else {
          if (!cur.includes(item.grade)) cur.push(item.grade);
          next[item.categoryId] = cur;
        }
      }
      return next;
    });

    if (!active && !grade.trim()) {
      setGrade(`Grado ${g}`);
    }
  };

  const toggleCategory = (catId: number) => {
    const { allowedGrades, canUseFull } = getCategoryPlanGrades(catId);
    setSelectedMap((prev) => {
      const next = { ...prev };
      if (Object.prototype.hasOwnProperty.call(next, catId)) {
        delete next[catId];
      } else if (allowedGrades.length === 0) {
        next[catId] = [];
      } else if (canUseFull) {
        next[catId] = [FULL_MAP_TOKEN];
      } else {
        next[catId] = [allowedGrades[0]];
      }
      return next;
    });
  };

  const toggleScopeToken = (catId: number, token: string) => {
    setSelectedMap((prev) => {
      const next = { ...prev };
      const cur = next[catId] ? [...next[catId]] : [];
      const exists = cur.includes(token);
      const updated = exists ? cur.filter((t) => t !== token) : [...cur, token];
      if (updated.length === 0) {
        delete next[catId];
      } else {
        next[catId] = updated;
      }
      return next;
    });
  };

  const summaryChips = useMemo(() => {
    const chips: Array<{ key: string; catId: number; token: string | null; label: string }> = [];
    for (const [rawId, tokens] of Object.entries(selectedMap)) {
      const catId = Number(rawId);
      const catName = categories.find((c: any) => Number(c.id) === catId)?.name || `Materia #${catId}`;
      const baseGrades = getAllowedGradesForCategory(catId);
      if (baseGrades.length === 0) {
        chips.push({ key: `${catId}:all`, catId, token: null, label: `${catName} · Súper Mapa` });
        continue;
      }
      const ordered = [...tokens].sort((a, b) => {
        if (a === FULL_MAP_TOKEN) return -1;
        if (b === FULL_MAP_TOKEN) return 1;
        return Number(a) - Number(b);
      });
      for (const token of ordered) {
        chips.push({
          key: `${catId}:${token}`,
          catId,
          token,
          label: token === FULL_MAP_TOKEN ? `${catName} · Súper Mapa` : `${catName} · Grado ${token}°`,
        });
      }
    }
    return chips;
  }, [selectedMap, categories]);

  const selectedCategoryIds = useMemo(
    () => Object.keys(selectedMap).map(Number).filter((n) => Number.isFinite(n) && n > 0),
    [selectedMap]
  );

  const buildPayloadGrades = () => {
    const payload: Record<string, string[]> = {};
    for (const cid of selectedCategoryIds) {
      if (getAllowedGradesForCategory(cid).length === 0) continue;
      payload[String(cid)] = selectedMap[cid]?.length ? selectedMap[cid] : [FULL_MAP_TOKEN];
    }
    return payload;
  };

  const saveMutation = useMutation({
    mutationFn: async () => {
      const body: Record<string, any> = {
        name: name.trim(),
        grade: grade.trim() || null,
        description: description.trim() || null,
        requiresApproval,
        defaultCategoryIds: selectedCategoryIds,
        defaultCategoryGrades: buildPayloadGrades(),
      };
      if (mode === "edit" && classroom) {
        body.syncToExistingMembers = syncToExistingMembers;
        const res = await apiRequest("PATCH", `/api/teacher/classrooms/${classroom.id}`, body);
        return res.json();
      }
      const res = await apiRequest("POST", "/api/teacher/classrooms", body);
      return res.json();
    },
    onSuccess: (updated: any) => {
      queryClient.invalidateQueries({ queryKey: ["/api/teacher/classrooms"] });
      queryClient.invalidateQueries({ queryKey: ["/api/teacher/dashboard"] });
      if (mode === "edit" && classroom?.id) {
        queryClient.invalidateQueries({ queryKey: [`/api/teacher/classrooms/${classroom.id}/detail`] });
      }
      onSaved?.(updated);
      onOpenChange(false);
      toast({
        title: mode === "edit" ? "Grupo actualizado" : "Grupo creado",
        description:
          mode === "edit"
            ? syncToExistingMembers && (classroom?.studentCount ?? 0) > 0
              ? "Los mapas asignados se guardaron y se aplicaron a los estudiantes actuales."
              : "Los mapas asignados al grupo se actualizaron correctamente."
            : "Comparte el código o QR con tus estudiantes.",
      });
    },
    onError: (err: any) => {
      toast({
        title: "Error",
        description: err?.message || (mode === "edit" ? "No se pudo actualizar el grupo." : "No se pudo crear el grupo."),
        variant: "destructive",
      });
    },
  });

  const maxCats = isTeacherRole && profile && !profile.isUnlimitedCategories ? profile.effectiveMaxCategories : null;
  const studentCount = classroom?.studentCount ?? 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-slate-900 border-white/10 text-white w-[95vw] sm:max-w-2xl max-h-[90dvh] p-0 flex flex-col rounded-2xl overflow-hidden">
        <DialogHeader className="px-5 pt-5 pb-3 pr-10 border-b border-white/10 shrink-0 text-left">
          <DialogTitle className="flex items-center gap-2 text-lg">
            <MapIcon className="h-5 w-5 text-cyan-400 shrink-0" />
            {mode === "edit" ? `Editar grupo y materias — ${classroom?.name || ""}` : "Crear Nuevo Grupo"}
          </DialogTitle>
          <DialogDescription className="text-slate-400 text-xs sm:text-sm">
            Elige exactamente qué mapas (grados específicos y/o Súper Mapas) tendrá este grupo. Solo esos mapas se podrán personalizar y se asignarán a sus estudiantes.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 py-4 space-y-4">
          {/* Datos básicos */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label className="text-xs text-slate-300">Nombre del grupo *</Label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ej: Mate 4°A"
                className="bg-slate-950 border-white/10 mt-1"
              />
            </div>
            <div>
              <Label className="text-xs text-slate-300">Etiqueta de grado / nivel (opcional)</Label>
              <Input
                value={grade}
                onChange={(e) => setGrade(e.target.value)}
                placeholder="Ej: 4°A, Nivelación, Semillero"
                className="bg-slate-950 border-white/10 mt-1"
              />
            </div>
          </div>

          <div>
            <Label className="text-xs text-slate-300">Descripción (opcional)</Label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
              placeholder="Ej: Grupo de la mañana, refuerzo de fracciones y geometría."
              className="bg-slate-950 border-white/10 mt-1"
            />
          </div>

          {/* Atajo por grado escolar */}
          {quickGradeOptions.length > 0 && (
            <div className="rounded-xl border border-white/10 bg-slate-950/60 p-3 space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-cyan-300">
                <GraduationCap className="h-3.5 w-3.5 shrink-0" />
                Atajo rápido por grado escolar
              </div>
              <div className="flex flex-wrap gap-1.5">
                {quickGradeOptions.map((g) => {
                  const active = isQuickGradeActive(g);
                  return (
                    <button
                      key={g}
                      type="button"
                      onClick={() => toggleQuickGrade(g)}
                      className={`h-7 px-2.5 rounded-full text-xs font-bold border transition cursor-pointer ${
                        active
                          ? "bg-cyan-500/25 border-cyan-400/60 text-cyan-100"
                          : "bg-slate-900 border-white/10 text-slate-300 hover:border-white/25 hover:text-white"
                      }`}
                    >
                      {g}°
                    </button>
                  );
                })}
              </div>
              <p className="text-[11px] text-slate-400">
                Toca un grado para agregar sus materias disponibles en tu plan. Luego puedes quitar o ajustar cualquiera abajo.
              </p>
            </div>
          )}

          {/* Selector por materia + grado / Súper Mapa */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Label className="text-xs font-semibold text-slate-200">
                Mapas por materia
              </Label>
              {maxCats !== null &&
                maxCats !== undefined &&
                !(Array.isArray(profile?.effectiveAllowedCategoryIds) && profile.effectiveAllowedCategoryIds.length > 0) && (
                <span className="text-[11px] text-slate-400">
                  Límite de tu plan: {maxCats} materia{maxCats === 1 ? "" : "s"}
                </span>
              )}
            </div>

            {unlockedCategories.length === 0 ? (
              <div className="rounded-xl border border-dashed border-white/15 bg-slate-950/50 p-4 text-xs text-slate-400 text-center">
                Tu plan actual no tiene materias disponibles para asignar.
              </div>
            ) : (
              <div className="space-y-2 max-h-60 overflow-y-auto overscroll-contain pr-1">
                {unlockedCategories.map((cat: any) => {
                  const cid = Number(cat.id);
                  const isSelected = Object.prototype.hasOwnProperty.call(selectedMap, cid);
                  const { allowedGrades, canUseFull } = getCategoryPlanGrades(cid);
                  const hasGradeChoices = allowedGrades.length > 0;
                  const curTokens = selectedMap[cid] || [];

                  return (
                    <div
                      key={cid}
                      className={`rounded-xl border p-2.5 transition ${
                        isSelected
                          ? "bg-teal-950/25 border-teal-400/40"
                          : "bg-slate-950/60 border-white/10 hover:border-white/20"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => toggleCategory(cid)}
                        className="w-full flex items-center justify-between gap-2 text-left cursor-pointer"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                              isSelected
                                ? "bg-teal-500 border-teal-400 text-slate-950"
                                : "border-white/25 bg-slate-900"
                            }`}
                          >
                            {isSelected && <Check className="h-3 w-3 stroke-[3]" />}
                          </span>
                          <span className={`text-sm font-semibold truncate ${isSelected ? "text-white" : "text-slate-200"}`}>
                            {cat.name}
                          </span>
                        </div>
                        <Badge variant="outline" className="border-white/10 text-[10px] text-slate-400 shrink-0">
                          {hasGradeChoices
                            ? canUseFull
                              ? "Súper Mapa o grados"
                              : `Grado${allowedGrades.length === 1 ? "" : "s"} ${allowedGrades.map((g) => `${g}°`).join(", ")}`
                            : "Mapa completo"}
                        </Badge>
                      </button>

                      {isSelected && hasGradeChoices && (
                        <div className="mt-2.5 pt-2 border-t border-white/10 flex flex-wrap gap-1.5 pl-6">
                          {canUseFull && (
                            <button
                              type="button"
                              onClick={() => toggleScopeToken(cid, FULL_MAP_TOKEN)}
                              className={`h-7 px-2.5 rounded-full text-[11px] font-bold border transition cursor-pointer ${
                                curTokens.includes(FULL_MAP_TOKEN)
                                  ? "bg-blue-500/25 border-blue-400/60 text-blue-100"
                                  : "bg-slate-900 border-white/15 text-slate-400 hover:text-white"
                              }`}
                            >
                              {curTokens.includes(FULL_MAP_TOKEN) ? "✓ " : ""}Súper Mapa
                            </button>
                          )}
                          {allowedGrades.map((g) => {
                            const active = curTokens.includes(g);
                            return (
                              <button
                                key={g}
                                type="button"
                                onClick={() => toggleScopeToken(cid, g)}
                                className={`h-7 px-2.5 rounded-full text-[11px] font-bold border transition cursor-pointer ${
                                  active
                                    ? "bg-teal-500/30 border-teal-400/60 text-teal-100"
                                    : "bg-slate-900 border-white/15 text-slate-400 hover:text-white"
                                }`}
                              >
                                {active ? "✓ " : ""}Grado {g}°
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {unlockedCategories.length < categories.length && (
              <p className="text-[11px] text-amber-300/90 flex items-center gap-1.5 flex-wrap pt-0.5">
                <Lock className="h-3 w-3 shrink-0" />
                <span>
                  Tu plan incluye {unlockedCategories.length} de {categories.length} materias.
                </span>
                <Link href="/subscription" className="underline hover:text-amber-200 font-semibold">
                  Mejorar plan
                </Link>
              </p>
            )}
          </div>

          {/* Resumen de mapas seleccionados */}
          <div className="rounded-xl border border-white/10 bg-slate-950/70 p-3 space-y-2">
            <div className="text-[11px] uppercase tracking-wider font-bold text-slate-400">
              Mapas que verán los estudiantes ({summaryChips.length})
            </div>
            {summaryChips.length === 0 ? (
              <p className="text-xs text-slate-500">
                Ningún mapa seleccionado aún. Puedes agregarlos ahora o editarlo más adelante.
              </p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {summaryChips.map((chip) => (
                  <span
                    key={chip.key}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-500/15 border border-emerald-400/35 text-emerald-200"
                  >
                    <span>{chip.label}</span>
                    <button
                      type="button"
                      onClick={() => {
                        if (chip.token === null) toggleCategory(chip.catId);
                        else toggleScopeToken(chip.catId, chip.token);
                      }}
                      className="text-emerald-300/80 hover:text-white cursor-pointer"
                      aria-label={`Quitar ${chip.label}`}
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Opciones adicionales */}
          <div className="space-y-2.5 pt-1">
            <div className="flex items-center justify-between gap-3">
              <Label className="text-xs sm:text-sm text-slate-200">
                Requerir aprobación manual para ingresar
              </Label>
              <Switch checked={requiresApproval} onCheckedChange={setRequiresApproval} />
            </div>

            {mode === "edit" && studentCount > 0 && (
              <div className="flex items-center justify-between gap-3 rounded-xl border border-cyan-500/25 bg-cyan-950/20 px-3 py-2.5">
                <div className="space-y-0.5">
                  <Label className="text-xs sm:text-sm text-cyan-100">
                    Aplicar también a los {studentCount} estudiante{studentCount === 1 ? "" : "s"} actual{studentCount === 1 ? "" : "es"}
                  </Label>
                  <p className="text-[11px] text-cyan-200/70">
                    Agrega los nuevos mapas sin borrar su progreso ni otras materias personales.
                  </p>
                </div>
                <Switch checked={syncToExistingMembers} onCheckedChange={setSyncToExistingMembers} />
              </div>
            )}
          </div>
        </div>

        <DialogFooter className="px-5 py-3 border-t border-white/10 bg-slate-950/60 shrink-0 flex flex-row justify-end gap-2 sm:space-x-0">
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button
            onClick={() => saveMutation.mutate()}
            disabled={saveMutation.isPending || !name.trim()}
            className="bg-cyan-600 hover:bg-cyan-500 font-semibold"
          >
            {saveMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            {mode === "edit" ? "Guardar cambios" : "Crear Grupo"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
