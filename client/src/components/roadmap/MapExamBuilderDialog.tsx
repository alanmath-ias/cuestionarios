import { useEffect, useRef, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import {
  Database,
  Wand2,
  X,
  Clock,
  Loader2,
  Sparkles,
  CheckCircle2,
  Coins,
  Layers,
  Lock,
  Users,
  UserPlus,
  Send,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useLocation } from "wouter";
import { cn } from "@/lib/utils";

export interface SelectedExamTopic {
  kind: "node" | "quiz";
  nodeId: string; // node.id for whole node, "quiz-{id}" for individual quiz
  sourceNodeId?: string;
  quizId?: number;
  nodeLabel?: string;
  label: string;
  description?: string;
  subcategoryIds: number[];
  quizIds: number[];
}

interface ClassroomRef {
  id: number;
  name: string;
  grade?: string | null;
  studentCount?: number;
}

interface MapExamBuilderDialogProps {
  isOpen: boolean;
  onClose: () => void;
  categoryId: number;
  categoryTitle: string;
  selectedTopics: SelectedExamTopic[];
  onRemoveTopic: (nodeId: string) => void;
  onClearSelection: () => void;
  canUseAi: boolean;
  credits: number;
  userId?: number;
  userRole?: string;
  targetClassroom?: ClassroomRef | null;
  availableClassrooms?: ClassroomRef[];
  onExamAssignedToClassroom?: (classroomId: number) => void;
  onExamCreated?: () => void;
}

export function MapExamBuilderDialog({
  isOpen,
  onClose,
  categoryId,
  categoryTitle,
  selectedTopics,
  onRemoveTopic,
  onClearSelection,
  canUseAi,
  credits,
  userId,
  userRole,
  targetClassroom = null,
  availableClassrooms = [],
  onExamAssignedToClassroom,
  onExamCreated,
}: MapExamBuilderDialogProps) {
  const [mode, setMode] = useState<"bank" | "ai">("bank");
  const [bankCount, setBankCount] = useState<10 | 15 | 20>(15);
  const [bankMinutes, setBankMinutes] = useState<15 | 25 | 40>(25);

  const [aiCount, setAiCount] = useState<5 | 10 | 15>(10);
  const [aiDifficulty, setAiDifficulty] = useState<"easy" | "medium" | "hard">("medium");
  const [aiMinutes, setAiMinutes] = useState<number>(20);

  // Teacher classroom assignment state
  const isTeacherOrAdmin = userRole === "teacher" || userRole === "admin";
  const [selectedClassroomId, setSelectedClassroomId] = useState<number | null>(targetClassroom?.id ?? null);
  const [examTitle, setExamTitle] = useState("");
  const [teacherQuestionCount, setTeacherQuestionCount] = useState<number>(10);
  const [teacherTimeMinutes, setTeacherTimeMinutes] = useState<number>(25);
  const [responseMode, setResponseMode] = useState<"multiple_choice" | "direct_input">("multiple_choice");
  const [dueAt, setDueAt] = useState("");
  const [assignScope, setAssignScope] = useState<"all" | "specific">("all");
  const [selectedStudentIds, setSelectedStudentIds] = useState<number[]>([]);

  const [isCreating, setIsCreating] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();

  // Merge targetClassroom into options if missing
  const classroomOptions: ClassroomRef[] = (() => {
    const map = new Map<number, ClassroomRef>();
    for (const c of availableClassrooms) map.set(c.id, c);
    if (targetClassroom) map.set(targetClassroom.id, targetClassroom);
    return Array.from(map.values());
  })();

  const activeClassroom = selectedClassroomId
    ? classroomOptions.find((c) => c.id === selectedClassroomId) || null
    : null;
  const isAssigningToClassroom = isTeacherOrAdmin && Boolean(activeClassroom);

  // Reset teacher defaults only on dialog open transition (false -> true) so removing chips never wipes edits
  const prevOpenRef = useRef(false);
  useEffect(() => {
    const justOpened = isOpen && !prevOpenRef.current;
    prevOpenRef.current = isOpen;
    if (!justOpened) return;
    setSelectedClassroomId(targetClassroom?.id ?? null);
    setAssignScope("all");
    setSelectedStudentIds([]);
    setDueAt("");
    if (isTeacherOrAdmin && selectedTopics.length > 0) {
      const topicShort = selectedTopics
        .slice(0, 2)
        .map((t) => t.label)
        .join(", ");
      const suffix = selectedTopics.length > 2 ? "..." : "";
      setExamTitle(`Parcial de ${categoryTitle} — ${topicShort}${suffix}`.slice(0, 110));
    }
  }, [isOpen, targetClassroom?.id, isTeacherOrAdmin, categoryTitle, selectedTopics]);

  const { data: classroomDetailData } = useQuery<any>({
    queryKey: [`/api/teacher/classrooms/${selectedClassroomId}/detail`],
    enabled: isOpen && isAssigningToClassroom && assignScope === "specific" && !!selectedClassroomId,
  });

  const activeMembers: any[] = Array.isArray(classroomDetailData?.members)
    ? classroomDetailData.members.filter((m: any) => !m.status || m.status === "active")
    : [];

  const isAdminOrFree = userRole === "admin" || userId === 1 || userId === 2;
  const aiCost = isAdminOrFree || isAssigningToClassroom ? 0 : 10;
  const canGenerateWithAi = isAdminOrFree || isAssigningToClassroom || canUseAi;

  const parseErrorMessage = (error: any, fallback: string) => {
    if (!error?.message) return fallback;
    try {
      const jsonPart = error.message.split(": ").slice(1).join(": ");
      if (jsonPart) {
        const parsed = JSON.parse(jsonPart);
        return parsed.message || fallback;
      }
      return error.message;
    } catch {
      return error.message || fallback;
    }
  };

  const handleAssignExamToClassroom = async () => {
    if (!activeClassroom || selectedTopics.length === 0) return;
    if (!examTitle.trim()) {
      toast({
        title: "Falta el título",
        description: "Escribe un nombre para identificar este parcial.",
        variant: "destructive",
      });
      return;
    }
    if (assignScope === "specific" && selectedStudentIds.length === 0) {
      toast({
        title: "Selecciona al menos un estudiante",
        description: "O cambia a 'Todo el grupo'.",
        variant: "destructive",
      });
      return;
    }

    setIsCreating(true);
    try {
      const res = await apiRequest(
        "POST",
        `/api/teacher/classrooms/${activeClassroom.id}/create-exam-assignment`,
        {
          title: examTitle.trim(),
          categoryId,
          topics: selectedTopics.map((t) => ({
            kind: t.kind,
            nodeId: t.nodeId,
            nodeLabel: t.nodeLabel,
            label: t.label,
            subcategoryIds: t.subcategoryIds,
            quizIds: t.quizIds,
          })),
          mode,
          difficulty: aiDifficulty,
          questionCount: teacherQuestionCount,
          timeLimitMinutes: teacherTimeMinutes,
          responseMode,
          dueAt: dueAt || null,
          studentIds: assignScope === "specific" ? selectedStudentIds : undefined,
        }
      );
      const data = await res.json();
      queryClient.invalidateQueries({ queryKey: [`/api/teacher/classrooms/${activeClassroom.id}/detail`] });
      queryClient.invalidateQueries({ queryKey: [`/api/teacher/classrooms/${activeClassroom.id}/gradebook`] });
      queryClient.invalidateQueries({ queryKey: ["/api/teacher/classrooms"] });
      queryClient.invalidateQueries({ queryKey: ["/api/teacher/dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["/api/teacher/quizzes"] });

      toast({
        title: `¡Parcial asignado a ${activeClassroom.name}!`,
        description: `${data.questionCount ?? teacherQuestionCount} preguntas (${mode === "ai" ? "generadas con IA" : "Banco Real"}) · enviado a ${data.assignedCount ?? 0} estudiante(s).`,
      });
      onClearSelection();
      onClose();
      onExamAssignedToClassroom?.(activeClassroom.id);
    } catch (error: any) {
      toast({
        title: "No se pudo crear el parcial",
        description: parseErrorMessage(error, "Intenta nuevamente."),
        variant: "destructive",
      });
    } finally {
      setIsCreating(false);
    }
  };

  const handleCreateFromBank = async () => {
    if (selectedTopics.length === 0) return;
    setIsCreating(true);
    try {
      const res = await apiRequest("POST", "/api/quizzes/create-from-nodes", {
        categoryId,
        topics: selectedTopics.map((t) => ({
          kind: t.kind,
          nodeId: t.nodeId,
          nodeLabel: t.nodeLabel,
          label: t.label,
          subcategoryIds: t.subcategoryIds,
          quizIds: t.quizIds,
        })),
        questionCount: bankCount,
        timeLimitMinutes: bankMinutes,
      });
      const data = await res.json();
      toast({
        title: "¡Simulacro listo!",
        description: `Se armó tu parcial con ${data.totalQuestions} preguntas reales de AlanMath.`,
      });
      queryClient.invalidateQueries({ queryKey: ["/api/user/quizzes"] });
      queryClient.invalidateQueries({ queryKey: ["user-quizzes"] });
      onClearSelection();
      onExamCreated?.();
      onClose();
      setTimeout(() => setLocation(`/quiz/${data.quizId}`), 250);
    } catch (error: any) {
      let message = "No se pudo crear el simulacro.";
      if (error?.message) {
        try {
          const jsonPart = error.message.split(": ").slice(1).join(": ");
          if (jsonPart) {
            const parsed = JSON.parse(jsonPart);
            message = parsed.message || message;
          } else {
            message = error.message;
          }
        } catch {
          message = error.message;
        }
      }
      toast({
        title: "No se pudo crear el simulacro",
        description: message,
        variant: "destructive",
      });
    } finally {
      setIsCreating(false);
    }
  };

  const handleCreateWithAi = async () => {
    if (selectedTopics.length === 0) return;
    if (!canGenerateWithAi) {
      toast({
        title: "Permiso requerido",
        description: "Solicita acceso al Cuestionario Mágico IA al administrador.",
        variant: "destructive",
      });
      return;
    }
    if (credits < aiCost) {
      toast({
        title: "Créditos insuficientes",
        description: `Necesitas ${aiCost} créditos para generar un parcial con IA.`,
        variant: "destructive",
      });
      return;
    }

    const topicSummary = selectedTopics
      .map((t) => {
        if (t.kind === "quiz") {
          return t.nodeLabel
            ? `Cuestionario específico: "${t.label}" (del tema "${t.nodeLabel}")`
            : `Cuestionario específico: "${t.label}"`;
        }
        return t.description
          ? `Tema completo: "${t.label}" (${t.description.slice(0, 90)})`
          : `Tema completo: "${t.label}"`;
      })
      .join("; ");

    setIsCreating(true);
    try {
      const res = await apiRequest("POST", "/api/ai/generate-quiz", {
        categoryId,
        subcategoryId: null,
        topicDescription: `Simulacro combinado de ${categoryTitle}. Genera preguntas ÚNICAMENTE sobre los siguientes contenidos seleccionados (sin agregar subtemas fuera de la lista): ${topicSummary}`,
        questionCount: aiCount,
        difficulty: aiDifficulty,
        timeLimit: aiMinutes,
      });
      const data = await res.json();
      toast({
        title: "¡Parcial Mágico creado!",
        description: "La IA generó ejercicios inéditos combinando tus temas seleccionados.",
      });
      queryClient.invalidateQueries({ queryKey: ["current-user"] });
      queryClient.invalidateQueries({ queryKey: ["/api/user/quizzes"] });
      queryClient.invalidateQueries({ queryKey: ["user-quizzes"] });
      onClearSelection();
      onExamCreated?.();
      onClose();
      setTimeout(() => setLocation(`/quiz/${data.quizId}`), 300);
    } catch (error: any) {
      let message = "Hubo un problema al contactar con la IA.";
      if (error?.message) {
        try {
          const jsonPart = error.message.split(": ").slice(1).join(": ");
          if (jsonPart) {
            const parsed = JSON.parse(jsonPart);
            message = parsed.message || message;
          } else {
            message = error.message;
          }
        } catch {
          message = error.message;
        }
      }
      toast({
        title: "Error mágico",
        description: message,
        variant: "destructive",
      });
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && !isCreating && onClose()}>
      <DialogContent className="z-[200] w-[95vw] sm:max-w-[580px] max-h-[90dvh] overflow-y-auto bg-slate-950 border border-amber-500/30 text-white p-0">
        <div className="p-5 sm:p-6 space-y-4">
          <DialogHeader className="pr-7 text-left">
            <DialogTitle className="flex items-center gap-2 text-lg sm:text-xl font-extrabold text-white">
              <Layers className="w-5 h-5 text-amber-400 shrink-0" />
              {isAssigningToClassroom
                ? `Armar Parcial para ${activeClassroom!.name}`
                : isTeacherOrAdmin
                  ? "Armar Parcial"
                  : "Simular Parcial"}
            </DialogTitle>
            <DialogDescription className="text-slate-400 text-xs sm:text-sm">
              {isAssigningToClassroom
                ? `Combina los temas y cuestionarios elegidos de ${categoryTitle} en una evaluación privada asignada a tu grupo.`
                : <>Combina los temas y cuestionarios seleccionados de <span className="text-slate-200 font-medium">{categoryTitle}</span> en un simulacro privado y cronometrado.</>}
            </DialogDescription>
          </DialogHeader>

          {/* Teacher destination selector */}
          {isTeacherOrAdmin && classroomOptions.length > 0 && (
            <div className="rounded-xl bg-slate-900/70 border border-white/10 p-3 space-y-1.5">
              <Label className="text-[11px] uppercase tracking-wider font-bold text-slate-400">
                Destino del parcial
              </Label>
              <select
                value={selectedClassroomId ? String(selectedClassroomId) : "personal"}
                onChange={(e) => {
                  const val = e.target.value;
                  setSelectedClassroomId(val === "personal" ? null : Number(val));
                  setAssignScope("all");
                  setSelectedStudentIds([]);
                }}
                className="w-full h-9 rounded-lg bg-slate-950 border border-white/15 px-3 text-sm text-white"
              >
                {classroomOptions.map((c) => (
                  <option key={c.id} value={c.id}>
                    Grupo: {c.name}{c.studentCount !== undefined ? ` (${c.studentCount} alumnos)` : ""}
                  </option>
                ))}
                <option value="personal">Solo simulacro personal (sin asignar)</option>
              </select>
            </div>
          )}

          {/* Exam title when assigning to classroom */}
          {isAssigningToClassroom && (
            <div>
              <Label className="text-xs font-bold text-slate-300">Título del parcial *</Label>
              <Input
                value={examTitle}
                onChange={(e) => setExamTitle(e.target.value)}
                placeholder="Ej: Parcial 1 — Conjuntos y Fracciones"
                className="bg-slate-900 border-white/15 mt-1 text-white"
              />
            </div>
          )}

          {/* Selected topics chips */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                {(() => {
                  const fullCount = selectedTopics.filter((t) => t.kind === "node").length;
                  const quizCount = selectedTopics.filter((t) => t.kind === "quiz").length;
                  const parts: string[] = [];
                  if (fullCount > 0) parts.push(`${fullCount} tema${fullCount === 1 ? "" : "s"} completo${fullCount === 1 ? "" : "s"}`);
                  if (quizCount > 0) parts.push(`${quizCount} cuestionario${quizCount === 1 ? "" : "s"}`);
                  return parts.length > 0 ? `Seleccionados: ${parts.join(" · ")}` : "Sin selección";
                })()}
              </span>
              {selectedTopics.length > 0 && (
                <button
                  type="button"
                  disabled={isCreating}
                  onClick={onClearSelection}
                  className="text-xs text-slate-400 hover:text-red-400 transition-colors cursor-pointer"
                >
                  Limpiar todo
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-2 max-h-28 overflow-y-auto pr-1">
              {selectedTopics.map((topic) => {
                const isQuiz = topic.kind === "quiz";
                return (
                  <Badge
                    key={topic.nodeId}
                    variant="outline"
                    className={cn(
                      "text-xs py-1 pl-2 pr-1.5 flex items-center gap-1.5",
                      isQuiz
                        ? "bg-violet-500/15 border-violet-400/45 text-violet-100"
                        : "bg-amber-500/15 border-amber-400/45 text-amber-100"
                    )}
                    title={isQuiz && topic.nodeLabel ? `${topic.label} (${topic.nodeLabel})` : topic.label}
                  >
                    <span
                      className={cn(
                        "text-[9.5px] font-black uppercase tracking-wider shrink-0",
                        isQuiz ? "text-violet-300" : "text-amber-300"
                      )}
                    >
                      {isQuiz ? "Quiz:" : "Tema:"}
                    </span>
                    <span className="truncate max-w-[185px]">{topic.label}</span>
                    <button
                      type="button"
                      disabled={isCreating}
                      onClick={() => onRemoveTopic(topic.nodeId)}
                      className={cn(
                        "rounded-full p-0.5 cursor-pointer",
                        isQuiz
                          ? "hover:bg-violet-500/25 text-violet-300"
                          : "hover:bg-amber-500/25 text-amber-300"
                      )}
                      title={isQuiz ? "Quitar cuestionario" : "Quitar tema"}
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </Badge>
                );
              })}
            </div>
          </div>

          {/* Mode selector cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              disabled={isCreating}
              onClick={() => setMode("bank")}
              className={cn(
                "text-left p-4 rounded-2xl border-2 transition-all space-y-1.5 relative",
                mode === "bank"
                  ? "bg-emerald-500/10 border-emerald-400 shadow-[0_0_20px_rgba(16,185,129,0.18)]"
                  : "bg-slate-900/70 border-white/10 hover:border-white/25"
              )}
            >
              <div className="flex items-center justify-between">
                <Database className={cn("w-5 h-5", mode === "bank" ? "text-emerald-400" : "text-slate-400")} />
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300">
                  {isAssigningToClassroom ? "Equilibrado" : "Gratis"}
                </span>
              </div>
              <div className="font-bold text-sm text-white">Banco Real AlanMath</div>
              <p className="text-[11px] text-slate-400 leading-snug">
                {isAssigningToClassroom
                  ? "Preguntas reales repartidas de forma equilibrada entre los temas elegidos."
                  : "Instantáneo, con imágenes reales, pistas verificadas y desglose por tema al finalizar."}
              </p>
            </button>

            <button
              type="button"
              disabled={isCreating}
              onClick={() => setMode("ai")}
              className={cn(
                "text-left p-4 rounded-2xl border-2 transition-all space-y-1.5 relative",
                mode === "ai"
                  ? "bg-amber-500/10 border-amber-400 shadow-[0_0_20px_rgba(245,158,11,0.18)]"
                  : "bg-slate-900/70 border-white/10 hover:border-white/25"
              )}
            >
              <div className="flex items-center justify-between">
                <Wand2 className={cn("w-5 h-5", mode === "ai" ? "text-amber-400" : "text-slate-400")} />
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 flex items-center gap-1">
                  {isAssigningToClassroom ? (
                    "Docente"
                  ) : (
                    <>
                      <Coins className="w-2.5 h-2.5" />
                      {aiCost === 0 ? "Admin" : `${aiCost} créd.`}
                    </>
                  )}
                </span>
              </div>
              <div className="font-bold text-sm text-white">Cuestionario Mágico IA</div>
              <p className="text-[11px] text-slate-400 leading-snug">
                Genera ejercicios inéditos combinando automáticamente todos tus temas elegidos.
              </p>
            </button>
          </div>

          {/* Mode configuration */}
          {isAssigningToClassroom ? (
            <div className="rounded-2xl bg-slate-900/70 border border-white/10 p-4 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <span className="text-xs font-bold text-slate-300">Cantidad de preguntas</span>
                  <div className="flex gap-1.5">
                    {([5, 10, 15, 20] as const).map((cnt) => (
                      <button
                        key={cnt}
                        type="button"
                        onClick={() => setTeacherQuestionCount(cnt)}
                        className={cn(
                          "flex-1 py-1.5 rounded-lg border text-xs font-bold transition-all cursor-pointer",
                          teacherQuestionCount === cnt
                            ? "bg-amber-500/20 border-amber-400 text-amber-200"
                            : "bg-slate-950/60 border-white/10 text-slate-400 hover:text-white"
                        )}
                      >
                        {cnt}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="space-y-1.5">
                  <span className="text-xs font-bold text-slate-300 flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-slate-400" /> Tiempo (min)
                  </span>
                  <div className="flex gap-1.5">
                    {([15, 25, 40, 60] as const).map((mins) => (
                      <button
                        key={mins}
                        type="button"
                        onClick={() => setTeacherTimeMinutes(mins)}
                        className={cn(
                          "flex-1 py-1.5 rounded-lg border text-xs font-bold transition-all cursor-pointer",
                          teacherTimeMinutes === mins
                            ? "bg-emerald-500/20 border-emerald-400 text-emerald-200"
                            : "bg-slate-950/60 border-white/10 text-slate-400 hover:text-white"
                        )}
                      >
                        {mins}m
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {mode === "ai" && (
                <div className="space-y-1.5">
                  <span className="text-xs font-bold text-slate-300">Dificultad</span>
                  <div className="grid grid-cols-3 gap-2">
                    {([
                      { id: "easy", label: "Básica" },
                      { id: "medium", label: "Intermedia" },
                      { id: "hard", label: "Avanzada" },
                    ] as const).map((d) => (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => setAiDifficulty(d.id)}
                        className={cn(
                          "py-1.5 rounded-lg border text-xs font-bold transition-all cursor-pointer",
                          aiDifficulty === d.id
                            ? "bg-amber-500/20 border-amber-400 text-amber-200"
                            : "bg-slate-950/60 border-white/10 text-slate-400 hover:text-white"
                        )}
                      >
                        {d.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs text-slate-300">Modo de respuesta</Label>
                  <select
                    value={responseMode}
                    onChange={(e) => setResponseMode(e.target.value as "multiple_choice" | "direct_input")}
                    className="w-full h-9 mt-1 rounded-lg bg-slate-950 border border-white/15 px-3 text-xs text-white"
                  >
                    <option value="multiple_choice">Opción múltiple</option>
                    <option value="direct_input">Respuesta directa</option>
                  </select>
                </div>
                <div>
                  <Label className="text-xs text-slate-300">Fecha límite (opcional)</Label>
                  <Input
                    type="date"
                    value={dueAt}
                    onChange={(e) => setDueAt(e.target.value)}
                    className="bg-slate-950 border-white/15 h-9 mt-1 text-xs text-white"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <span className="text-xs font-bold text-slate-300">¿A quién asignar?</span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setAssignScope("all")}
                    className={cn(
                      "h-9 px-2.5 rounded-lg border text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer",
                      assignScope === "all"
                        ? "bg-emerald-600/25 border-emerald-400 text-emerald-100"
                        : "bg-slate-950/60 border-white/10 text-slate-400 hover:text-white"
                    )}
                  >
                    <Users className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">
                      Todo el grupo{activeClassroom?.studentCount !== undefined ? ` (${activeClassroom.studentCount})` : ""}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setAssignScope("specific")}
                    className={cn(
                      "h-9 px-2.5 rounded-lg border text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer",
                      assignScope === "specific"
                        ? "bg-cyan-600/25 border-cyan-400 text-cyan-100"
                        : "bg-slate-950/60 border-white/10 text-slate-400 hover:text-white"
                    )}
                  >
                    <UserPlus className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">
                      Específicos{selectedStudentIds.length > 0 ? ` (${selectedStudentIds.length})` : ""}
                    </span>
                  </button>
                </div>

                {assignScope === "specific" && (
                  <div className="rounded-lg border border-white/10 bg-slate-950/60 p-2 max-h-32 overflow-y-auto space-y-1">
                    {activeMembers.length === 0 ? (
                      <p className="text-xs text-slate-500 text-center py-2">
                        Cargando o sin estudiantes activos en este grupo.
                      </p>
                    ) : (
                      activeMembers.map((m: any) => {
                        const sid = Number(m.studentId);
                        const checked = selectedStudentIds.includes(sid);
                        return (
                          <button
                            key={sid}
                            type="button"
                            onClick={() =>
                              setSelectedStudentIds((prev) =>
                                prev.includes(sid) ? prev.filter((id) => id !== sid) : [...prev, sid]
                              )
                            }
                            className={cn(
                              "w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-md text-left text-xs border transition-colors cursor-pointer",
                              checked
                                ? "bg-cyan-500/15 border-cyan-400/50 text-white"
                                : "border-transparent text-slate-300 hover:bg-white/5"
                            )}
                          >
                            <span className="truncate font-medium">{m.name}</span>
                            <span className="text-[11px] font-bold shrink-0">{checked ? "✓" : "+"}</span>
                          </button>
                        );
                      })
                    )}
                  </div>
                )}
              </div>
            </div>
          ) : mode === "bank" ? (
            <div className="rounded-2xl bg-slate-900/70 border border-white/10 p-4 space-y-4">
              <div className="space-y-2">
                <span className="text-xs font-bold text-slate-300">Cantidad de preguntas</span>
                <div className="grid grid-cols-3 gap-2">
                  {([10, 15, 20] as const).map((cnt) => (
                    <button
                      key={cnt}
                      type="button"
                      onClick={() => setBankCount(cnt)}
                      className={cn(
                        "py-2 rounded-xl border text-sm font-bold transition-all",
                        bankCount === cnt
                          ? "bg-emerald-500/20 border-emerald-400 text-emerald-200"
                          : "bg-slate-950/60 border-white/10 text-slate-400 hover:text-white"
                      )}
                    >
                      {cnt} preg.
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <span className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                  Tiempo límite
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {([15, 25, 40] as const).map((mins) => (
                    <button
                      key={mins}
                      type="button"
                      onClick={() => setBankMinutes(mins)}
                      className={cn(
                        "py-2 rounded-xl border text-sm font-bold transition-all",
                        bankMinutes === mins
                          ? "bg-emerald-500/20 border-emerald-400 text-emerald-200"
                          : "bg-slate-950/60 border-white/10 text-slate-400 hover:text-white"
                      )}
                    >
                      {mins} min
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl bg-slate-900/70 border border-white/10 p-4 space-y-4">
              {!canGenerateWithAi && (
                <div className="flex items-start gap-2.5 text-xs text-amber-200 bg-amber-500/10 border border-amber-400/30 rounded-xl p-3">
                  <Lock className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
                  <span>
                    Tu cuenta aún no tiene habilitado el Cuestionario Mágico IA. Puedes usar el <strong>Banco Real AlanMath</strong> gratis o pedir acceso al administrador.
                  </span>
                </div>
              )}

              {canGenerateWithAi && !isAssigningToClassroom && aiCost > 0 && credits < aiCost && (
                <div className="flex items-start gap-2.5 text-xs text-rose-200 bg-rose-500/10 border border-rose-400/30 rounded-xl p-3">
                  <Coins className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
                  <span>
                    Necesitas <strong>{aiCost} créditos</strong> para generar con IA (tienes {credits}). Puedes usar el <strong>Banco Real AlanMath</strong> gratis.
                  </span>
                </div>
              )}

              <div className="space-y-2">
                <span className="text-xs font-bold text-slate-300">Cantidad de preguntas IA</span>
                <div className="grid grid-cols-3 gap-2">
                  {([5, 10, 15] as const).map((cnt) => (
                    <button
                      key={cnt}
                      type="button"
                      onClick={() => setAiCount(cnt)}
                      className={cn(
                        "py-2 rounded-xl border text-sm font-bold transition-all",
                        aiCount === cnt
                          ? "bg-amber-500/20 border-amber-400 text-amber-200"
                          : "bg-slate-950/60 border-white/10 text-slate-400 hover:text-white"
                      )}
                    >
                      {cnt} preg.
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <span className="text-xs font-bold text-slate-300">Dificultad</span>
                <div className="grid grid-cols-3 gap-2">
                  {([
                    { id: "easy", label: "Básica" },
                    { id: "medium", label: "Intermedia" },
                    { id: "hard", label: "Avanzada" },
                  ] as const).map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => setAiDifficulty(d.id)}
                      className={cn(
                        "py-2 rounded-xl border text-xs font-bold transition-all",
                        aiDifficulty === d.id
                          ? "bg-amber-500/20 border-amber-400 text-amber-200"
                          : "bg-slate-950/60 border-white/10 text-slate-400 hover:text-white"
                      )}
                    >
                      {d.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-300">Tiempo límite</span>
                  <span className="text-amber-300 font-bold">{aiMinutes} min</span>
                </div>
                <Slider
                  value={[aiMinutes]}
                  min={10}
                  max={60}
                  step={5}
                  onValueChange={(v) => setAiMinutes(v[0])}
                />
              </div>
            </div>
          )}

          {/* Action buttons */}
          <div className="flex items-center justify-end gap-2 pt-1">
            <Button
              type="button"
              variant="ghost"
              disabled={isCreating}
              onClick={onClose}
              className="text-slate-400 hover:text-white"
            >
              Cancelar
            </Button>
            <Button
              type="button"
              disabled={
                isCreating ||
                selectedTopics.length === 0 ||
                (isAssigningToClassroom
                  ? !examTitle.trim() || (assignScope === "specific" && selectedStudentIds.length === 0)
                  : mode === "ai" && (!canGenerateWithAi || credits < aiCost))
              }
              onClick={
                isAssigningToClassroom
                  ? handleAssignExamToClassroom
                  : mode === "bank"
                    ? handleCreateFromBank
                    : handleCreateWithAi
              }
              className={cn(
                "font-bold px-5",
                isAssigningToClassroom
                  ? "bg-amber-500 hover:bg-amber-400 text-slate-950"
                  : mode === "bank"
                    ? "bg-emerald-600 hover:bg-emerald-500 text-white"
                    : "bg-amber-500 hover:bg-amber-400 text-slate-950"
              )}
            >
              {isCreating ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  {isAssigningToClassroom
                    ? mode === "ai"
                      ? "Generando y asignando..."
                      : "Creando y asignando..."
                    : mode === "bank"
                      ? "Armando simulacro..."
                      : "Generando con IA..."}
                </>
              ) : isAssigningToClassroom ? (
                <>
                  <Send className="w-4 h-4 mr-2" />
                  Crear y Asignar a {activeClassroom!.name}
                </>
              ) : mode === "bank" ? (
                <>
                  <CheckCircle2 className="w-4 h-4 mr-2" />
                  Iniciar Simulacro
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 mr-2" />
                  Generar con IA
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
