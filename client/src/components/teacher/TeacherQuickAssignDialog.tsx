import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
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
import { Badge } from "@/components/ui/badge";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import {
  Users,
  UserPlus,
  Search,
  Check,
  X,
  Loader2,
  BookOpen,
  ArrowRight,
  Calendar,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { formatGradeLabel } from "@/components/teacher/TeacherHint";

export interface TeacherClassroomSummary {
  id: number;
  name: string;
  grade?: string | null;
  studentCount?: number;
  defaultCategoryIds?: number[];
  defaultCategoryGrades?: Record<string, string[]> | null;
  mapCustomizations?: Array<{
    categoryId: number;
    grade: string;
    hiddenCount: number;
    requiredCount: number;
  }>;
}

export interface QuickAssignQuizItem {
  id: number;
  title: string;
}

interface TeacherQuickAssignDialogProps {
  mode: "pick-group" | "assign";
  intent?: "assign" | "customize" | "exam";
  filterClassrooms?: TeacherClassroomSummary[];
  isOpen: boolean;
  onClose: () => void;
  // pick-group mode
  onSelectGroup?: (classroom: TeacherClassroomSummary) => void;
  // assign mode
  quizzes?: QuickAssignQuizItem[];
  initialClassroomId?: number | null;
  onRemoveQuiz?: (quizId: number) => void;
  onSuccess?: (result: {
    classroomId: number;
    classroomName: string;
    assignedCount: number;
    quizCount: number;
  }) => void;
}

export function TeacherQuickAssignDialog({
  mode,
  intent = "assign",
  filterClassrooms,
  isOpen,
  onClose,
  onSelectGroup,
  quizzes = [],
  initialClassroomId = null,
  onRemoveQuiz,
  onSuccess,
}: TeacherQuickAssignDialogProps) {
  const { toast } = useToast();

  const [selectedClassroomId, setSelectedClassroomId] = useState<string>("");
  const [recipientScope, setRecipientScope] = useState<"all" | "specific">("all");
  const [selectedStudentIds, setSelectedStudentIds] = useState<number[]>([]);
  const [studentSearch, setStudentSearch] = useState("");
  const [responseMode, setResponseMode] = useState<"multiple_choice" | "direct_input">("multiple_choice");
  const [dueAt, setDueAt] = useState("");
  const [notes, setNotes] = useState("");

  const { data: classroomsData, isLoading: loadingClassrooms } = useQuery<any>({
    queryKey: ["/api/teacher/classrooms"],
    enabled: isOpen,
  });

  const classrooms: TeacherClassroomSummary[] = useMemo(() => {
    const raw = classroomsData?.classrooms || [];
    return Array.isArray(raw) ? raw : [];
  }, [classroomsData]);

  // Reset form only when dialog opens or initialClassroomId changes
  useEffect(() => {
    if (!isOpen) return;
    setRecipientScope("all");
    setSelectedStudentIds([]);
    setStudentSearch("");
    setResponseMode("multiple_choice");
    setDueAt("");
    setNotes("");
    setSelectedClassroomId(
      initialClassroomId && Number.isFinite(Number(initialClassroomId))
        ? String(initialClassroomId)
        : ""
    );
  }, [isOpen, initialClassroomId]);

  // Auto-select when there is only 1 classroom, without wiping user input on refetch
  useEffect(() => {
    if (!isOpen || selectedClassroomId || classrooms.length !== 1) return;
    setSelectedClassroomId(String(classrooms[0].id));
  }, [isOpen, selectedClassroomId, classrooms]);

  // Fetch members when a classroom is selected in assign mode
  const activeClassroomIdNum = Number(selectedClassroomId);
  const { data: classroomDetail, isLoading: loadingDetail } = useQuery<any>({
    queryKey: [`/api/teacher/classrooms/${activeClassroomIdNum}/detail`],
    enabled: isOpen && mode === "assign" && Number.isFinite(activeClassroomIdNum) && activeClassroomIdNum > 0,
  });

  const activeStudents = useMemo(() => {
    const members = Array.isArray(classroomDetail?.members) ? classroomDetail.members : [];
    return members.filter((m: any) => !m.status || m.status === "active");
  }, [classroomDetail]);

  const filteredStudents = useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    if (!q) return activeStudents;
    return activeStudents.filter((m: any) =>
      `${m.name || ""} ${m.username || ""}`.toLowerCase().includes(q)
    );
  }, [activeStudents, studentSearch]);

  const selectedClassroomObj = useMemo(
    () => classrooms.find((c) => c.id === activeClassroomIdNum) || null,
    [classrooms, activeClassroomIdNum]
  );

  // Clear selected students when switching classroom
  const handleChangeClassroom = (newId: string) => {
    setSelectedClassroomId(newId);
    setSelectedStudentIds([]);
    setStudentSearch("");
  };

  const toggleStudent = (studentId: number) => {
    setSelectedStudentIds((prev) =>
      prev.includes(studentId) ? prev.filter((id) => id !== studentId) : [...prev, studentId]
    );
  };

  const assignMutation = useMutation({
    mutationFn: async () => {
      if (!Number.isFinite(activeClassroomIdNum) || activeClassroomIdNum <= 0) {
        throw new Error("Selecciona un grupo.");
      }
      if (quizzes.length === 0) {
        throw new Error("No hay cuestionarios seleccionados.");
      }
      if (recipientScope === "specific" && selectedStudentIds.length === 0) {
        throw new Error("Selecciona al menos un estudiante.");
      }

      const payload: Record<string, any> = {
        quizIds: quizzes.map((q) => q.id),
        responseMode,
        dueAt: dueAt || null,
        notes: notes.trim() || null,
      };
      if (recipientScope === "specific") {
        payload.studentIds = selectedStudentIds;
      }

      const res = await apiRequest(
        "POST",
        `/api/teacher/classrooms/${activeClassroomIdNum}/assignments`,
        payload
      );
      return res.json();
    },
    onSuccess: (data: any) => {
      const assignedCount = Number(data?.assignedCount ?? 0);
      const quizCount = Number(data?.quizCount ?? quizzes.length);
      const classroomName = selectedClassroomObj?.name || "el grupo";

      queryClient.invalidateQueries({ queryKey: [`/api/teacher/classrooms/${activeClassroomIdNum}/detail`] });
      queryClient.invalidateQueries({ queryKey: [`/api/teacher/classrooms/${activeClassroomIdNum}/gradebook`] });
      queryClient.invalidateQueries({ queryKey: ["/api/teacher/classrooms"] });
      queryClient.invalidateQueries({ queryKey: ["/api/teacher/dashboard"] });

      toast({
        title: quizCount === 1 ? "Actividad asignada" : `${quizCount} actividades asignadas`,
        description:
          recipientScope === "specific"
            ? `Asignada a ${assignedCount} estudiante(s) de ${classroomName}.`
            : `Asignada a ${assignedCount} estudiante(s) activo(s) de ${classroomName}.`,
      });

      onSuccess?.({
        classroomId: activeClassroomIdNum,
        classroomName,
        assignedCount,
        quizCount,
      });
      onClose();
    },
    onError: (err: any) => {
      toast({
        title: "No se pudo asignar",
        description: err?.message || "Intenta nuevamente.",
        variant: "destructive",
      });
    },
  });

  if (mode === "pick-group") {
    const isCustomizeIntent = intent === "customize";
    const isExamIntent = intent === "exam";
    const isFilteredByMap = isCustomizeIntent || isExamIntent;
    const listToShow = filterClassrooms !== undefined ? filterClassrooms : classrooms;
    return (
      <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
        <DialogContent className="bg-slate-900 border-white/10 text-white w-[95vw] sm:max-w-md max-h-[88dvh] p-4 sm:p-6 flex flex-col rounded-xl">
          <DialogHeader className="pr-7 text-left shrink-0">
            <DialogTitle className="flex items-center gap-2 text-lg">
              <UserPlus className="h-5 w-5 text-emerald-400 shrink-0" />
              {isCustomizeIntent
                ? "¿Para qué grupo vas a personalizar este mapa?"
                : isExamIntent
                  ? "¿Para qué grupo vas a armar el parcial?"
                  : "¿A qué grupo vas a asignar?"}
            </DialogTitle>
            <DialogDescription className="text-slate-400 text-xs sm:text-sm">
              {isFilteredByMap
                ? "Solo se muestran los grupos que tienen este mapa asignado."
                : "Elige un grupo para activar el Modo Asignar en este mapa y seleccionar actividades directamente en los nodos."}
            </DialogDescription>
          </DialogHeader>

          <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain space-y-2 py-2">
            {loadingClassrooms && listToShow.length === 0 ? (
              <div className="flex justify-center py-10">
                <Loader2 className="h-6 w-6 animate-spin text-emerald-400" />
              </div>
            ) : listToShow.length === 0 ? (
              <div className="rounded-xl border border-dashed border-white/15 bg-slate-950/50 p-6 text-center space-y-3">
                <Users className="h-8 w-8 mx-auto text-slate-500" />
                <p className="text-sm text-slate-300 font-medium">
                  {isFilteredByMap
                    ? "Ningún grupo tiene este mapa asignado todavía."
                    : "Aún no tienes grupos creados."}
                </p>
                {isFilteredByMap && (
                  <p className="text-xs text-slate-400">
                    Asigna este mapa desde Mis Grupos → Editar materias para poder usarlo aquí.
                  </p>
                )}
                <Link href="/teacher/classrooms">
                  <Button size="sm" className="bg-cyan-600 hover:bg-cyan-500 text-white">
                    {isFilteredByMap ? "Ir a Mis Grupos" : "Crear mi primer grupo"}
                  </Button>
                </Link>
              </div>
            ) : (
              listToShow.map((cls) => (
                <button
                  key={cls.id}
                  type="button"
                  onClick={() => {
                    onSelectGroup?.(cls);
                    onClose();
                  }}
                  className="w-full text-left p-3.5 rounded-xl bg-slate-950/70 border border-white/10 hover:border-emerald-400/60 hover:bg-emerald-500/10 transition-all flex items-center justify-between gap-3 cursor-pointer group"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-sm text-white group-hover:text-emerald-200 truncate">
                        {cls.name}
                      </span>
                      {cls.grade && (
                        <Badge variant="outline" className="border-cyan-500/30 text-cyan-300 text-[10px]">
                          {formatGradeLabel(cls.grade)}
                        </Badge>
                      )}
                    </div>
                    <div className="text-xs text-slate-400 flex items-center gap-1.5">
                      <Users className="h-3.5 w-3.5 text-slate-500" />
                      {cls.studentCount ?? 0} estudiante{(cls.studentCount ?? 0) === 1 ? "" : "s"} activo{(cls.studentCount ?? 0) === 1 ? "" : "s"}
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 text-slate-500 group-hover:text-emerald-400 shrink-0 transition-transform group-hover:translate-x-0.5" />
                </button>
              ))
            )}
          </div>

          <DialogFooter className="shrink-0 pt-2 border-t border-white/10">
            <Button variant="outline" onClick={onClose} className="w-full sm:w-auto">
              Cancelar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="bg-slate-900 border-white/10 text-white w-[95vw] sm:max-w-lg max-h-[88dvh] p-4 sm:p-6 flex flex-col rounded-xl">
        <DialogHeader className="pr-7 text-left shrink-0">
          <DialogTitle className="flex items-center gap-2 text-lg">
            <UserPlus className="h-5 w-5 text-emerald-400 shrink-0" />
            {quizzes.length === 1 ? "Asignar Actividad" : `Asignar ${quizzes.length} Actividades`}
          </DialogTitle>
          <DialogDescription className="text-slate-400 text-xs sm:text-sm">
            Elige el grupo y decide si va para todos o solo para estudiantes específicos.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain space-y-4 py-2 pr-0.5">
          {/* Quizzes Preview */}
          <div className="rounded-xl bg-slate-950/60 border border-white/10 p-3 space-y-2">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <BookOpen className="h-3.5 w-3.5 text-emerald-400" />
              {quizzes.length === 1 ? "Cuestionario seleccionado" : `Cuestionarios (${quizzes.length})`}
            </div>
            {quizzes.length === 1 ? (
              <div className="text-sm font-bold text-white leading-snug">{quizzes[0].title}</div>
            ) : (
              <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
                {quizzes.map((q) => (
                  <span
                    key={q.id}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-200 border border-emerald-500/35"
                  >
                    <span className="truncate max-w-[190px]">{q.title}</span>
                    {onRemoveQuiz && quizzes.length > 1 && (
                      <button
                        type="button"
                        onClick={() => onRemoveQuiz(q.id)}
                        className="hover:text-white cursor-pointer"
                        aria-label={`Quitar ${q.title}`}
                      >
                        <X className="h-3 w-3" />
                      </button>
                    )}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Group Selector */}
          <div className="space-y-1.5">
            <Label className="text-xs font-bold text-slate-300">Grupo *</Label>
            {loadingClassrooms ? (
              <div className="flex items-center gap-2 text-xs text-slate-400 py-2">
                <Loader2 className="h-4 w-4 animate-spin text-emerald-400" /> Cargando grupos...
              </div>
            ) : classrooms.length === 0 ? (
              <div className="rounded-lg border border-dashed border-white/15 p-3 text-xs text-slate-400 flex items-center justify-between gap-2">
                <span>No tienes grupos creados.</span>
                <Link href="/teacher/classrooms">
                  <Button size="sm" variant="outline" className="h-7 text-xs">
                    Crear grupo
                  </Button>
                </Link>
              </div>
            ) : (
              <select
                value={selectedClassroomId}
                onChange={(e) => handleChangeClassroom(e.target.value)}
                className="w-full h-10 rounded-lg bg-slate-950 border border-white/15 px-3 text-sm text-white focus:outline-none focus:border-emerald-400"
              >
                <option value="">Selecciona un grupo...</option>
                {classrooms.map((cls) => (
                  <option key={cls.id} value={cls.id}>
                    {cls.name}
                    {cls.grade ? ` (${formatGradeLabel(cls.grade)})` : ""} · {cls.studentCount ?? 0} alum.
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Recipients Scope: Whole Group vs Specific Students */}
          {selectedClassroomId && (
            <div className="space-y-2.5">
              <Label className="text-xs font-bold text-slate-300">Destinatarios</Label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setRecipientScope("all")}
                  className={cn(
                    "h-10 px-3 rounded-lg border text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer",
                    recipientScope === "all"
                      ? "bg-emerald-600/25 border-emerald-400 text-emerald-100"
                      : "bg-slate-950/60 border-white/10 text-slate-400 hover:text-slate-200 hover:border-white/25"
                  )}
                >
                  <Users className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">
                    Todo el grupo ({loadingDetail ? "…" : activeStudents.length})
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setRecipientScope("specific")}
                  className={cn(
                    "h-10 px-3 rounded-lg border text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer",
                    recipientScope === "specific"
                      ? "bg-cyan-600/25 border-cyan-400 text-cyan-100"
                      : "bg-slate-950/60 border-white/10 text-slate-400 hover:text-slate-200 hover:border-white/25"
                  )}
                >
                  <UserPlus className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">
                    Específicos{selectedStudentIds.length > 0 ? ` (${selectedStudentIds.length})` : ""}
                  </span>
                </button>
              </div>

              {recipientScope === "specific" && (
                <div className="rounded-xl border border-white/10 bg-slate-950/60 p-2.5 space-y-2">
                  <div className="flex items-center gap-2">
                    <div className="relative flex-1">
                      <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-500" />
                      <Input
                        placeholder="Buscar estudiante..."
                        value={studentSearch}
                        onChange={(e) => setStudentSearch(e.target.value)}
                        className="pl-8 h-8 text-xs bg-slate-900 border-white/10 text-white"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedStudentIds(activeStudents.map((m: any) => Number(m.studentId)))}
                      className="text-[11px] font-bold text-cyan-300 hover:text-cyan-200 cursor-pointer whitespace-nowrap"
                    >
                      Todos
                    </button>
                    <span className="text-slate-600">·</span>
                    <button
                      type="button"
                      onClick={() => setSelectedStudentIds([])}
                      className="text-[11px] font-bold text-slate-400 hover:text-white cursor-pointer whitespace-nowrap"
                    >
                      Ninguno
                    </button>
                  </div>

                  {loadingDetail ? (
                    <div className="flex justify-center py-4">
                      <Loader2 className="h-4 w-4 animate-spin text-cyan-400" />
                    </div>
                  ) : filteredStudents.length === 0 ? (
                    <p className="text-xs text-slate-500 text-center py-3">
                      {activeStudents.length === 0
                        ? "Este grupo aún no tiene estudiantes activos."
                        : "Sin coincidencias."}
                    </p>
                  ) : (
                    <div className="max-h-40 overflow-y-auto overscroll-contain space-y-1 pr-1">
                      {filteredStudents.map((m: any) => {
                        const sid = Number(m.studentId);
                        const checked = selectedStudentIds.includes(sid);
                        return (
                          <button
                            key={sid}
                            type="button"
                            onClick={() => toggleStudent(sid)}
                            className={cn(
                              "w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-left text-xs border transition-all cursor-pointer",
                              checked
                                ? "bg-cyan-500/15 border-cyan-400/50 text-white"
                                : "bg-slate-900/60 border-transparent text-slate-300 hover:bg-slate-800/80"
                            )}
                          >
                            <div className="min-w-0 flex-1">
                              <div className="font-semibold truncate">{m.name}</div>
                              <div className="text-[10px] text-slate-400 truncate">@{m.username}</div>
                            </div>
                            <div
                              className={cn(
                                "w-4 h-4 rounded flex items-center justify-center shrink-0 border transition-colors",
                                checked
                                  ? "bg-cyan-500 border-cyan-400 text-slate-950"
                                  : "border-white/25 bg-slate-950 text-transparent"
                              )}
                            >
                              <Check className="w-3 h-3" />
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Options */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label className="text-xs font-bold text-slate-300">Modo de respuesta</Label>
              <select
                value={responseMode}
                onChange={(e) => setResponseMode(e.target.value as any)}
                className="w-full h-10 rounded-lg bg-slate-950 border border-white/15 px-3 text-sm text-white focus:outline-none focus:border-emerald-400"
              >
                <option value="multiple_choice">Opción múltiple</option>
                <option value="direct_input">Respuesta directa</option>
              </select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-bold text-slate-300 flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5 text-slate-400" />
                Fecha límite (opcional)
              </Label>
              <Input
                type="date"
                value={dueAt}
                onChange={(e) => setDueAt(e.target.value)}
                className="h-10 bg-slate-950 border-white/15 text-white"
              />
            </div>
          </div>

          <div className="space-y-1">
            <Label className="text-xs font-bold text-slate-300">Notas para el estudiante (opcional)</Label>
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              placeholder="Ej: Resolver antes del viernes y anotar dudas..."
              className="bg-slate-950 border-white/15 text-white text-sm"
            />
          </div>
        </div>

        <DialogFooter className="shrink-0 flex flex-row items-center justify-end gap-2 pt-3 border-t border-white/10">
          <Button variant="outline" onClick={onClose} className="flex-1 sm:flex-none">
            Cancelar
          </Button>
          <Button
            onClick={() => assignMutation.mutate()}
            disabled={
              assignMutation.isPending ||
              !selectedClassroomId ||
              quizzes.length === 0 ||
              (recipientScope === "specific" && selectedStudentIds.length === 0)
            }
            className="flex-1 sm:flex-none bg-emerald-600 hover:bg-emerald-500 text-white font-bold"
          >
            {assignMutation.isPending && <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />}
            {recipientScope === "specific" && selectedStudentIds.length > 0
              ? `Asignar (${selectedStudentIds.length})`
              : "Asignar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
