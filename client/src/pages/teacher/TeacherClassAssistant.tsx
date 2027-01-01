import React, { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useLocation } from "wouter";
import { useSmartBack } from "@/lib/smart-back";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ContentRenderer } from "@/components/ContentRenderer";
import { ZoomableImage } from "@/components/ui/ZoomableImage";
import { useVideoPlayer } from "@/components/video/FloatingVideoPlayer";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import {
  ArrowLeft,
  Sparkles,
  GraduationCap,
  History,
  Search,
  Loader2,
  Map as MapIcon,
  Eye,
  Swords,
  Users,
  Youtube,
  BookOpen,
  Clock,
  Lightbulb,
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Presentation,
  Copy,
  Trash2,
  Save,
  Plus,
  X,
  ExternalLink,
  FolderOpen,
  Share2,
  Lock,
  Target,
  FlaskConical,
  ShieldCheck,
  Image as ImageIcon,
} from "lucide-react";

interface DraftFromMap {
  categoryId: number | null;
  categoryName?: string;
  gradeLevel: string | null;
  nodes: { nodeId: string; label: string }[];
  quizzes: { id: number; title: string; nodeId?: string; nodeLabel?: string }[];
  nodeQuizIds?: number[];
  createdAt?: number;
}

interface LessonPlanSummary {
  id: number;
  teacherId: number;
  authorName: string;
  isMine: boolean;
  classroomId: number | null;
  title: string;
  topic: string;
  gradeLevel: string | null;
  durationMinutes: number;
  focus: string;
  categoryId: number | null;
  categoryName: string | null;
  selectedNodeIds: string[];
  selectedNodeLabels: string[];
  selectedQuizIds: number[];
  isShared: boolean;
  isOfficial?: boolean;
  targetType?: string | null;
  targetKey?: string | null;
  hasImages?: boolean;
  createdAt: string;
  updatedAt: string;
}

interface FullLessonPlan extends LessonPlanSummary {
  platformResources: {
    matchedCategory?: { id: number; name: string } | null;
    recommendedNodes?: Array<{
      nodeId: string;
      mapId: number;
      categoryName: string;
      label: string;
      subcategoryId: number | null;
      youtubeLink: string | null;
      quizCount: number;
      url: string;
      fromSelection?: boolean;
    }>;
    recommendedQuizzes?: Array<{
      id: number;
      title: string;
      description: string | null;
      difficulty: string | null;
      categoryId: number;
      categoryName: string;
      subcategoryName: string | null;
      youtubeLink: string | null;
      totalQuestions: number | null;
      fromSelection?: boolean;
    }>;
    videos?: Array<{
      title: string;
      url: string;
      sourceType: "node" | "quiz";
      targetId: string | number;
    }>;
    classroomInsights?: {
      classroomId: number;
      classroomName: string;
      activeStudentCount: number;
      weakTopics: Array<{
        quizId: number;
        quizTitle: string;
        avgScore: number | null;
        wrongCount: number;
        studentAttempts: number;
      }>;
      summaryText: string | null;
    } | null;
  };
  planContent: {
    title?: string;
    objective?: string;
    coverImageUrl?: string;
    visualAids?: Array<{
      title: string;
      imageUrl: string;
      caption?: string;
      placement?: "concept" | "formula" | "board";
    }>;
    hook?: { title?: string; questionOrPrompt?: string; expectedDiscussion?: string };
    timeline?: Array<{ minutes: string; phase: string; teacherAction: string; studentAction: string }>;
    formulas?: Array<{ name: string; expression: string; meaning: string; whenToUse: string; imageUrl?: string }>;
    exercises?: Array<{
      level: "Básico" | "Intermedio" | "Reto";
      title: string;
      prompt: string;
      steps: string[];
      finalAnswer: string;
      teachingTip: string;
      imageUrl?: string;
    }>;
    commonMistakes?: Array<{ mistake: string; whyItHappens: string; counterexample: string }>;
    closingActivity?: {
      summary?: string;
      exitTicketQuestion?: string;
      exitTicketAnswer?: string;
      suggestedHomework?: string;
    };
    groupFocusNote?: string;
  };
  teacherNotes: string;
}

interface ExistingMatch {
  id: number;
  score: number;
  matchReason: string;
  title: string;
  topic: string;
  gradeLevel: string | null;
  durationMinutes: number;
  categoryId: number | null;
  categoryName: string | null;
  authorName: string;
  isMine: boolean;
  isOfficial?: boolean;
  targetType?: string | null;
  hasImages?: boolean;
  selectedNodeLabels: string[];
  selectedQuizIds: number[];
  createdAt: string;
}

const FOCUS_OPTIONS = [
  { value: "conceptual_y_practica", label: "Conceptual + Práctica guiada" },
  { value: "repaso_errores", label: "Repaso y refuerzo de errores" },
  { value: "preparacion_examen", label: "Preparación de examen / parcial" },
  { value: "clase_dinamica", label: "Clase dinámica con retos" },
];

const GRADE_OPTIONS = [
  { value: "general", label: "General / Adaptable" },
  { value: "1", label: "1° Grado" },
  { value: "2", label: "2° Grado" },
  { value: "3", label: "3° Grado" },
  { value: "4", label: "4° Grado" },
  { value: "5", label: "5° Grado" },
  { value: "6", label: "6° Grado" },
  { value: "7", label: "7° Grado" },
  { value: "8", label: "8° Grado" },
  { value: "9", label: "9° Grado" },
  { value: "10", label: "10° Grado" },
  { value: "11", label: "11° Grado" },
  { value: "preu", label: "Preuniversitario / Universidad" },
];

const DURATION_OPTIONS = [30, 45, 50, 60, 90];

function difficultyBadge(diff?: string | null) {
  const k = String(diff || "").toLowerCase();
  if (k === "easy" || k === "baja" || k === "fácil" || k === "beginner") {
    return { label: "Básica", cls: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30" };
  }
  if (k === "medium" || k === "media" || k === "intermediate") {
    return { label: "Media", cls: "bg-amber-500/15 text-amber-300 border-amber-500/30" };
  }
  if (k === "hard" || k === "alta" || k === "advanced") {
    return { label: "Alta", cls: "bg-rose-500/15 text-rose-300 border-rose-500/30" };
  }
  return { label: diff || "Estándar", cls: "bg-slate-700/60 text-slate-300 border-white/10" };
}

function levelBadgeCls(level: string) {
  if (level === "Básico") return "bg-emerald-500/20 text-emerald-300 border-emerald-500/35";
  if (level === "Intermedio") return "bg-amber-500/20 text-amber-300 border-amber-500/35";
  return "bg-rose-500/20 text-rose-300 border-rose-500/35";
}

export default function TeacherClassAssistant() {
  const { toast } = useToast();
  const goBack = useSmartBack("/teacher");
  const { openVideo } = useVideoPlayer();
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState<"assistant" | "history">("assistant");

  // Form state
  const [topic, setTopic] = useState("");
  const [categoryId, setCategoryId] = useState<string>("auto");
  const [gradeLevel, setGradeLevel] = useState<string>("general");
  const [durationMinutes, setDurationMinutes] = useState<number>(50);
  const [focus, setFocus] = useState<string>("conceptual_y_practica");
  const [classroomId, setClassroomId] = useState<string>("none");
  const [isShared, setIsShared] = useState<boolean>(true);

  // Selection from maps
  const [selectedNodes, setSelectedNodes] = useState<{ nodeId: string; label: string }[]>([]);
  const [selectedQuizzes, setSelectedQuizzes] = useState<{ id: number; title: string; nodeId?: string; nodeLabel?: string }[]>([]);
  const [nodeResolvedQuizIds, setNodeResolvedQuizIds] = useState<number[]>([]);
  const [draftLoadedBanner, setDraftLoadedBanner] = useState<string | null>(null);

  // Loading / active plan state
  const [isCheckingExisting, setIsCheckingExisting] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [activePlan, setActivePlan] = useState<FullLessonPlan | null>(null);
  const [revealedExercises, setRevealedExercises] = useState<Record<number, boolean>>({});
  const [showExitTicketAnswer, setShowExitTicketAnswer] = useState(false);
  const [teacherNotesDraft, setTeacherNotesDraft] = useState("");
  const [isSavingNotes, setIsSavingNotes] = useState(false);

  // Existing class confirmation dialog
  const [existingMatches, setExistingMatches] = useState<ExistingMatch[]>([]);
  const [showExistingModal, setShowExistingModal] = useState(false);

  // Projection modal
  const [showProjectionModal, setShowProjectionModal] = useState(false);
  const [projectionSlide, setProjectionSlide] = useState<string>("formulas");
  const [projectionReveal, setProjectionReveal] = useState(false);

  // Quick assign quiz modal
  const [assignQuizTarget, setAssignQuizTarget] = useState<{ id: number; title: string } | null>(null);
  const [assignClassroomId, setAssignClassroomId] = useState<string>("");
  const [assignResponseMode, setAssignResponseMode] = useState<"multiple_choice" | "direct_input">("multiple_choice");
  const [isAssigningQuiz, setIsAssigningQuiz] = useState(false);

  // Delete confirmation
  const [deleteTarget, setDeleteTarget] = useState<LessonPlanSummary | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // History filters
  const [historyQuery, setHistoryQuery] = useState("");
  const [debouncedHistoryQuery, setDebouncedHistoryQuery] = useState("");
  const [historyScope, setHistoryScope] = useState<"all" | "official" | "mine" | "library">("all");
  const [historyCategoryId, setHistoryCategoryId] = useState<string>("all");
  const [historyGrade, setHistoryGrade] = useState<string>("all");

  useEffect(() => {
    const t = setTimeout(() => setDebouncedHistoryQuery(historyQuery), 300);
    return () => clearTimeout(t);
  }, [historyQuery]);

  // Data queries
  const { data: categories = [] } = useQuery<any[]>({
    queryKey: ["/api/categories"],
  });

  const { data: classroomsRaw } = useQuery<any>({
    queryKey: ["/api/teacher/classrooms"],
  });
  const classrooms: any[] = Array.isArray(classroomsRaw)
    ? classroomsRaw
    : Array.isArray(classroomsRaw?.classrooms)
      ? classroomsRaw.classrooms
      : [];

  const historyUrl = useMemo(() => {
    const p = new URLSearchParams();
    p.set("scope", historyScope);
    if (debouncedHistoryQuery.trim()) p.set("q", debouncedHistoryQuery.trim());
    if (historyCategoryId !== "all") p.set("categoryId", historyCategoryId);
    if (historyGrade !== "all") p.set("grade", historyGrade);
    return `/api/teacher/lesson-plans?${p.toString()}`;
  }, [debouncedHistoryQuery, historyScope, historyCategoryId, historyGrade]);

  const { data: historyPlans = [], isLoading: loadingHistory } = useQuery<LessonPlanSummary[]>({
    queryKey: [historyUrl],
    queryFn: async () => {
      const res = await fetch(historyUrl, { credentials: "include" });
      if (!res.ok) throw new Error("Error cargando historial");
      return res.json();
    },
  });

  // Load map draft if redirected from Super Map / Grade Map
  useEffect(() => {
    const raw = sessionStorage.getItem("teacher_class_builder_draft");
    if (!raw) return;
    try {
      const draft: DraftFromMap = JSON.parse(raw);
      if (draft && (draft.nodes?.length > 0 || draft.quizzes?.length > 0)) {
        setSelectedNodes(Array.isArray(draft.nodes) ? draft.nodes : []);
        setSelectedQuizzes(Array.isArray(draft.quizzes) ? draft.quizzes : []);
        setNodeResolvedQuizIds(Array.isArray(draft.nodeQuizIds) ? draft.nodeQuizIds.map(Number).filter(Number.isFinite) : []);
        if (draft.categoryId) setCategoryId(String(draft.categoryId));
        if (draft.gradeLevel) setGradeLevel(String(draft.gradeLevel).replace("grade-", ""));
        const autoTitle = [
          ...(draft.nodes || []).map((n) => n.label),
          ...(draft.quizzes || []).map((q) => q.title),
        ]
          .slice(0, 3)
          .join(", ");
        if (autoTitle) setTopic(autoTitle);
        setDraftLoadedBanner(draft.categoryName || "Mapa curricular");
        setActiveTab("assistant");
        setActivePlan(null);
      }
    } catch {
      // ignore corrupted draft
    } finally {
      sessionStorage.removeItem("teacher_class_builder_draft");
    }
  }, []);

  useEffect(() => {
    if (activePlan) {
      setTeacherNotesDraft(activePlan.teacherNotes || "");
      setRevealedExercises({});
      setShowExitTicketAnswer(false);
    }
  }, [activePlan?.id]);

  const buildRequestPayload = () => ({
    topic: topic.trim(),
    categoryId: categoryId !== "auto" ? Number(categoryId) : null,
    gradeLevel: gradeLevel !== "general" ? gradeLevel : null,
    durationMinutes,
    focus,
    classroomId: classroomId !== "none" ? Number(classroomId) : null,
    selectedNodeIds: selectedNodes.map((n) => n.nodeId),
    selectedNodeLabels: selectedNodes.map((n) => n.label),
    selectedQuizIds: selectedQuizzes.map((q) => q.id),
    nodeResolvedQuizIds,
    isShared,
  });

  const executeGenerate = async () => {
    setShowExistingModal(false);
    setIsGenerating(true);
    try {
      const res = await fetch("/api/teacher/class-assistant/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(buildRequestPayload()),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || "No se pudo generar la asistencia de clase.");
      }
      setActivePlan(data.plan);
      setActiveTab("assistant");
      queryClient.invalidateQueries({
        predicate: (q) => String(q.queryKey[0] || "").startsWith("/api/teacher/lesson-plans"),
      });
      toast({
        title: "Clase preparada y guardada",
        description: "Se guardó automáticamente en tu historial para reutilizarla cuando quieras.",
      });
    } catch (err: any) {
      toast({
        title: "Error generando asistencia",
        description: err?.message || "Inténtalo de nuevo.",
        variant: "destructive",
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const handlePrepareClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim() && selectedNodes.length === 0 && selectedQuizzes.length === 0) {
      toast({
        title: "Indica un tema",
        description: "Escribe el tema de la clase o selecciona nodos/temas desde los mapas.",
        variant: "destructive",
      });
      return;
    }

    setIsCheckingExisting(true);
    try {
      const res = await fetch("/api/teacher/class-assistant/check-existing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(buildRequestPayload()),
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.hasMatches && Array.isArray(data.matches) && data.matches.length > 0) {
          setExistingMatches(data.matches);
          setShowExistingModal(true);
          return;
        }
      }
      await executeGenerate();
    } catch {
      await executeGenerate();
    } finally {
      setIsCheckingExisting(false);
    }
  };

  const handleOpenSavedPlan = async (planId: number) => {
    try {
      const res = await fetch(`/api/teacher/lesson-plans/${planId}`, { credentials: "include" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || "No se pudo abrir la clase.");
      setShowExistingModal(false);
      setActivePlan(data);
      setActiveTab("assistant");
    } catch (err: any) {
      toast({
        title: "Error",
        description: err?.message || "No se pudo cargar la clase guardada.",
        variant: "destructive",
      });
    }
  };

  const handleClonePlan = async (planId: number) => {
    try {
      const res = await fetch(`/api/teacher/lesson-plans/${planId}/clone`, {
        method: "POST",
        credentials: "include",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || "No se pudo clonar la clase.");
      setActivePlan(data);
      setActiveTab("assistant");
      queryClient.invalidateQueries({
        predicate: (q) => String(q.queryKey[0] || "").startsWith("/api/teacher/lesson-plans"),
      });
      toast({
        title: "Copiada a Mis Clases",
        description: "Ahora puedes editar tus notas personales sobre esta copia.",
      });
    } catch (err: any) {
      toast({ title: "Error", description: err?.message, variant: "destructive" });
    }
  };

  const handleSaveNotes = async () => {
    if (!activePlan) return;
    setIsSavingNotes(true);
    try {
      const res = await fetch(`/api/teacher/lesson-plans/${activePlan.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ teacherNotes: teacherNotesDraft }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.message || "No se pudieron guardar las notas.");
      }
      setActivePlan((prev) => (prev ? { ...prev, teacherNotes: teacherNotesDraft } : prev));
      toast({ title: "Notas guardadas" });
    } catch (err: any) {
      toast({ title: "Error", description: err?.message, variant: "destructive" });
    } finally {
      setIsSavingNotes(false);
    }
  };

  const handleDeletePlan = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/teacher/lesson-plans/${deleteTarget.id}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.message || "No se pudo eliminar.");
      }
      if (activePlan?.id === deleteTarget.id) setActivePlan(null);
      setDeleteTarget(null);
      queryClient.invalidateQueries({
        predicate: (q) => String(q.queryKey[0] || "").startsWith("/api/teacher/lesson-plans"),
      });
      toast({ title: "Clase eliminada" });
    } catch (err: any) {
      toast({ title: "Error", description: err?.message, variant: "destructive" });
    } finally {
      setIsDeleting(false);
    }
  };

  const handleAssignQuiz = async () => {
    if (!assignQuizTarget || !assignClassroomId) return;
    setIsAssigningQuiz(true);
    try {
      const res = await fetch(`/api/teacher/classrooms/${assignClassroomId}/assignments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ quizId: assignQuizTarget.id, responseMode: assignResponseMode }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || "Error al asignar.");
      toast({
        title: "Cuestionario asignado",
        description: `Se asignó "${assignQuizTarget.title}" a ${data.assignedCount ?? 0} estudiante(s).`,
      });
      setAssignQuizTarget(null);
    } catch (err: any) {
      toast({ title: "Error", description: err?.message, variant: "destructive" });
    } finally {
      setIsAssigningQuiz(false);
    }
  };

  const handleCopySummary = () => {
    if (!activePlan) return;
    const p = activePlan.planContent || {};
    const lines = [
      `CLASE: ${activePlan.title}`,
      `Tema: ${activePlan.topic} | Duración: ${activePlan.durationMinutes} min${activePlan.gradeLevel ? ` | Grado: ${activePlan.gradeLevel}` : ""}`,
      "",
      p.objective ? `Objetivo: ${p.objective}` : "",
      "",
      "GANCHO INICIAL:",
      p.hook?.questionOrPrompt || "",
      "",
      "CRONOLOGÍA:",
      ...(p.timeline || []).map((t) => `- ${t.minutes} (${t.phase}): ${t.teacherAction}`),
      "",
      "FÓRMULAS CLAVE:",
      ...(p.formulas || []).map((f) => `- ${f.name}: ${f.expression}`),
      "",
      "EJERCICIOS PARA EL TABLERO:",
      ...(p.exercises || []).map((e, i) => `${i + 1}. [${e.level}] ${e.prompt}\n   Respuesta: ${e.finalAnswer}`),
      "",
      "TICKET DE SALIDA:",
      p.closingActivity?.exitTicketQuestion || "",
    ].filter((x) => x !== undefined);

    navigator.clipboard.writeText(lines.join("\n"));
    toast({ title: "Resumen copiado", description: "Listo para pegar en tus notas o WhatsApp." });
  };

  const clearMapSelection = () => {
    setSelectedNodes([]);
    setSelectedQuizzes([]);
    setNodeResolvedQuizIds([]);
    setDraftLoadedBanner(null);
  };

  const projectionSlides = useMemo(() => {
    if (!activePlan) return [];
    const slides: Array<{ id: string; label: string }> = [];
    if ((activePlan.planContent?.visualAids || []).length > 0) {
      slides.push({ id: "diagrams", label: "Diagramas" });
    }
    if ((activePlan.planContent?.formulas || []).length > 0) {
      slides.push({ id: "formulas", label: "Fórmulas" });
    }
    (activePlan.planContent?.exercises || []).forEach((ex, i) => {
      slides.push({ id: `ex-${i}`, label: `${i + 1}. ${ex.level}` });
    });
    if (activePlan.planContent?.closingActivity?.exitTicketQuestion) {
      slides.push({ id: "exit", label: "Ticket de Salida" });
    }
    return slides;
  }, [activePlan]);

  const openProjection = () => {
    if (!activePlan) return;
    const first = projectionSlides[0]?.id || "formulas";
    setProjectionSlide(first);
    setProjectionReveal(false);
    setShowProjectionModal(true);
  };

  const plan = activePlan?.planContent || {};
  const resources = activePlan?.platformResources || {};

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-4 md:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" onClick={goBack} className="text-slate-400 hover:text-white" title="Volver">
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
              <h1 className="text-2xl md:text-3xl font-black text-white flex items-center gap-2.5">
                <Sparkles className="h-7 w-7 text-indigo-400" />
                Asistente IA de Clase
              </h1>
              <p className="text-sm text-slate-400">
                Prepara tu clase en segundos con los mapas, cuestionarios y videos de AlanMath + guión IA listo para el tablero.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <Link href="/teacher/maps">
              <Button variant="outline" className="border-emerald-500/35 text-emerald-300 hover:bg-emerald-500/10 gap-1.5">
                <MapIcon className="h-4 w-4" />
                Elegir desde Mapas
              </Button>
            </Link>
          </div>
        </div>

        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)} className="space-y-6">
          <TabsList className="bg-slate-900 border border-white/10 p-1">
            <TabsTrigger value="assistant" className="data-[state=active]:bg-indigo-600 data-[state=active]:text-white gap-1.5">
              <GraduationCap className="h-4 w-4" />
              Preparar Clase
            </TabsTrigger>
            <TabsTrigger value="history" className="data-[state=active]:bg-indigo-600 data-[state=active]:text-white gap-1.5">
              <History className="h-4 w-4" />
              Historial y Buscador
              {historyPlans.length > 0 && (
                <Badge className="ml-1 bg-white/15 text-white border-0 text-[10px] px-1.5 py-0">
                  {historyPlans.length}
                </Badge>
              )}
            </TabsTrigger>
          </TabsList>

          {/* ── TAB 1: PREPARAR / VER CLASE ────────────────────────── */}
          <TabsContent value="assistant" className="space-y-6">
            {!activePlan ? (
              <Card className="bg-slate-900/80 border-indigo-500/25 shadow-xl">
                <CardHeader>
                  <CardTitle className="text-xl text-white flex items-center gap-2">
                    <Sparkles className="h-5 w-5 text-indigo-400" />
                    ¿Qué clase vas a dictar hoy?
                  </CardTitle>
                  <CardDescription className="text-slate-400">
                    Primero buscaremos si ya existe una clase guardada similar para ahorrarte tiempo; si no, generaremos una nueva con IA y los recursos exactos de AlanMath.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handlePrepareClass} className="space-y-5">
                    {/* Preloaded map selection banner */}
                    {(selectedNodes.length > 0 || selectedQuizzes.length > 0) && (
                      <div className="p-4 rounded-xl bg-indigo-950/50 border border-indigo-400/35 space-y-2.5">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <div className="text-xs font-extrabold uppercase tracking-wider text-indigo-300 flex items-center gap-1.5">
                            <MapIcon className="w-4 h-4" />
                            Selección cargada desde {draftLoadedBanner || "el mapa"}
                          </div>
                          <Button type="button" variant="ghost" size="sm" onClick={clearMapSelection} className="h-7 text-xs text-slate-400 hover:text-white">
                            Limpiar selección
                          </Button>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {selectedNodes.map((n) => (
                            <span
                              key={`n-${n.nodeId}`}
                              className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full bg-indigo-500/25 border border-indigo-400/45 text-indigo-100"
                            >
                              <span className="text-[10px] uppercase text-indigo-300 font-bold">Nodo:</span>
                              {n.label}
                              <button
                                type="button"
                                onClick={() => setSelectedNodes((prev) => prev.filter((x) => x.nodeId !== n.nodeId))}
                                className="ml-0.5 hover:text-white"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </span>
                          ))}
                          {selectedQuizzes.map((q) => (
                            <span
                              key={`q-${q.id}`}
                              className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full bg-cyan-500/20 border border-cyan-400/40 text-cyan-100"
                            >
                              <span className="text-[10px] uppercase text-cyan-300 font-bold">Tema:</span>
                              {q.title}
                              <button
                                type="button"
                                onClick={() => setSelectedQuizzes((prev) => prev.filter((x) => x.id !== q.id))}
                                className="ml-0.5 hover:text-white"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="space-y-1.5">
                      <Label htmlFor="lesson-topic" className="text-slate-200">
                        Tema de la clase {selectedNodes.length > 0 || selectedQuizzes.length > 0 ? "(opcional si ya elegiste nodos/temas)" : "*"}
                      </Label>
                      <Input
                        id="lesson-topic"
                        value={topic}
                        onChange={(e) => setTopic(e.target.value)}
                        placeholder="Ej: Ecuaciones cuadráticas por factorización, Ley de senos, Derivadas por regla de la cadena..."
                        className="bg-slate-950/70 border-white/15 text-white placeholder:text-slate-500 h-11"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                      <div className="space-y-1.5">
                        <Label className="text-slate-300 text-xs">Materia</Label>
                        <Select value={categoryId} onValueChange={setCategoryId}>
                          <SelectTrigger className="bg-slate-950/70 border-white/15 text-white">
                            <SelectValue placeholder="Auto-detectar" />
                          </SelectTrigger>
                          <SelectContent className="bg-slate-900 border-white/15 text-white">
                            <SelectItem value="auto">Auto-detectar</SelectItem>
                            {categories.map((c: any) => (
                              <SelectItem key={c.id} value={String(c.id)}>
                                {c.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-1.5">
                        <Label className="text-slate-300 text-xs">Grado / Nivel</Label>
                        <Select value={gradeLevel} onValueChange={setGradeLevel}>
                          <SelectTrigger className="bg-slate-950/70 border-white/15 text-white">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent className="bg-slate-900 border-white/15 text-white">
                            {GRADE_OPTIONS.map((g) => (
                              <SelectItem key={g.value} value={g.value}>
                                {g.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-1.5">
                        <Label className="text-slate-300 text-xs">Duración</Label>
                        <Select value={String(durationMinutes)} onValueChange={(v) => setDurationMinutes(Number(v))}>
                          <SelectTrigger className="bg-slate-950/70 border-white/15 text-white">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent className="bg-slate-900 border-white/15 text-white">
                            {DURATION_OPTIONS.map((m) => (
                              <SelectItem key={m} value={String(m)}>
                                {m} minutos
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-1.5">
                        <Label className="text-slate-300 text-xs">Enfoque pedagógico</Label>
                        <Select value={focus} onValueChange={setFocus}>
                          <SelectTrigger className="bg-slate-950/70 border-white/15 text-white">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent className="bg-slate-900 border-white/15 text-white">
                            {FOCUS_OPTIONS.map((f) => (
                              <SelectItem key={f.value} value={f.value}>
                                {f.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
                      <div className="space-y-1.5">
                        <Label className="text-slate-300 text-xs">
                          Grupo (opcional — adapta la clase a los errores reales del salón)
                        </Label>
                        <Select value={classroomId} onValueChange={setClassroomId}>
                          <SelectTrigger className="bg-slate-950/70 border-white/15 text-white">
                            <SelectValue placeholder="Sin grupo específico" />
                          </SelectTrigger>
                          <SelectContent className="bg-slate-900 border-white/15 text-white">
                            <SelectItem value="none">Sin grupo específico (clase general)</SelectItem>
                            {classrooms.map((cls: any) => (
                              <SelectItem key={cls.id} value={String(cls.id)}>
                                {cls.name} {cls.grade ? `(Grado ${cls.grade})` : ""}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <label className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-950/50 border border-white/10 cursor-pointer">
                        <Checkbox checked={isShared} onCheckedChange={(v) => setIsShared(Boolean(v))} />
                        <span className="text-xs text-slate-300 leading-snug">
                          Compartir en la <strong>biblioteca docente</strong> (permite a otros profesores reutilizar esta guía sin esperar).
                        </span>
                      </label>
                    </div>

                    <div className="flex items-center justify-between gap-3 pt-2 flex-wrap">
                      <p className="text-xs text-slate-500">
                        ¿Prefieres señalar exactamente qué nodos o cuestionarios cubrir?{" "}
                        <Link href="/teacher/maps" className="text-emerald-400 hover:underline">
                          Abrir Súper Mapas →
                        </Link>
                      </p>
                      <Button
                        type="submit"
                        disabled={isCheckingExisting || isGenerating}
                        className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold px-6 h-11 gap-2 shadow-lg shadow-indigo-900/40"
                      >
                        {isCheckingExisting || isGenerating ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            {isCheckingExisting ? "Revisando biblioteca..." : "Generando asistencia IA..."}
                          </>
                        ) : (
                          <>
                            <Sparkles className="h-4 w-4" />
                            Preparar Asistencia de Clase
                          </>
                        )}
                      </Button>
                    </div>
                  </form>
                </CardContent>
              </Card>
            ) : (
              /* ── ACTIVE LESSON PLAN VIEW ──────────────────────── */
              <div className="space-y-6">
                {/* Top Action Bar */}
                <Card className={cn(
                  "bg-gradient-to-br via-slate-900 to-slate-900",
                  activePlan.isOfficial
                    ? "from-amber-950/50 border-amber-400/45"
                    : "from-indigo-950/70 border-indigo-400/35"
                )}>
                  <CardContent className="p-5 space-y-4">
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                          {activePlan.isOfficial && (
                            <Badge className="bg-amber-500/20 text-amber-200 border border-amber-400/50 gap-1">
                              <ShieldCheck className="w-3.5 h-3.5 text-amber-300" />
                              Oficial AlanMath
                            </Badge>
                          )}
                          {activePlan.categoryName && (
                            <Badge className="bg-indigo-500/20 text-indigo-200 border-indigo-400/35">
                              {activePlan.categoryName}
                            </Badge>
                          )}
                          {activePlan.gradeLevel && (
                            <Badge variant="outline" className="border-cyan-400/35 text-cyan-200">
                              Grado {activePlan.gradeLevel}
                            </Badge>
                          )}
                          <Badge variant="outline" className="border-white/15 text-slate-300 gap-1">
                            <Clock className="w-3 h-3" /> {activePlan.durationMinutes} min
                          </Badge>
                          <Badge variant="outline" className="border-white/15 text-slate-400 gap-1">
                            {activePlan.isShared ? <Share2 className="w-3 h-3 text-emerald-400" /> : <Lock className="w-3 h-3" />}
                            {activePlan.isOfficial
                              ? "Lista al instante · 0 IA"
                              : activePlan.isMine
                                ? "Guardada en tus clases"
                                : `Por ${activePlan.authorName}`}
                          </Badge>
                        </div>
                        <h2 className="text-2xl font-black text-white leading-tight">
                          {activePlan.title}
                        </h2>
                        {plan.objective && (
                          <div className="text-sm text-slate-300 flex items-start gap-2">
                            <Target className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                            <ContentRenderer content={plan.objective} tight={true} />
                          </div>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <Button onClick={openProjection} className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold gap-1.5">
                          <Presentation className="h-4 w-4" />
                          Modo Tablero
                        </Button>
                        <Button variant="outline" onClick={handleCopySummary} className="border-white/15 text-slate-200 hover:bg-white/10 gap-1.5">
                          <Copy className="h-4 w-4" />
                          Copiar
                        </Button>
                        {(!activePlan.isMine || activePlan.isOfficial) && (
                          <Button variant="outline" onClick={() => handleClonePlan(activePlan.id)} className="border-cyan-500/40 text-cyan-300 hover:bg-cyan-500/15 gap-1.5">
                            <Plus className="h-4 w-4" />
                            Clonar a Mis Clases
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          onClick={() => setActivePlan(null)}
                          className="text-slate-300 hover:text-white"
                        >
                          Nueva consulta
                        </Button>
                      </div>
                    </div>
                    {plan.coverImageUrl && (
                      <ZoomableImage
                        src={plan.coverImageUrl}
                        alt={activePlan.title}
                        className="max-h-64 w-full object-contain rounded-lg bg-slate-950/60"
                      />
                    )}
                  </CardContent>
                </Card>

                {/* Classroom Weakness Insights (if attached to a real group) */}
                {resources.classroomInsights && resources.classroomInsights.weakTopics?.length > 0 && (
                  <Card className="bg-amber-950/25 border-amber-500/35">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-base text-amber-200 flex items-center gap-2">
                        <AlertTriangle className="h-4 w-4 text-amber-400" />
                        Diagnóstico real detectado en {resources.classroomInsights.classroomName}
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {plan.groupFocusNote && (
                        <p className="text-sm text-amber-100/90 leading-relaxed">{plan.groupFocusNote}</p>
                      )}
                      <div className="flex flex-wrap gap-2">
                        {resources.classroomInsights.weakTopics.map((w) => (
                          <div key={w.quizId} className="px-3 py-1.5 rounded-lg bg-slate-950/60 border border-amber-500/25 text-xs">
                            <span className="font-semibold text-white">{w.quizTitle}</span>
                            <span className="text-amber-300 ml-2">
                              {w.wrongCount} errores{w.avgScore !== null ? ` · prom. ${w.avgScore}/10` : ""}
                            </span>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )}

                <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
                  {/* LEFT / MAIN (2 cols): AI LESSON GUIDE */}
                  <div className="xl:col-span-2 space-y-6">
                    {/* Hook */}
                    {plan.hook?.questionOrPrompt && (
                      <Card className="bg-slate-900/80 border-white/10">
                        <CardHeader className="pb-2">
                          <CardTitle className="text-lg text-cyan-300 flex items-center gap-2">
                            <Lightbulb className="h-5 w-5 text-cyan-400" />
                            Gancho inicial: {plan.hook.title || "Activación rápida"}
                          </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-2.5 text-sm">
                          <div className="p-3.5 rounded-xl bg-cyan-950/30 border border-cyan-500/25 text-slate-100">
                            <ContentRenderer content={plan.hook.questionOrPrompt} tight={true} />
                          </div>
                          {plan.hook.expectedDiscussion && (
                            <p className="text-slate-400 text-xs leading-relaxed">
                              <strong className="text-slate-200">Qué buscar en la discusión:</strong> {plan.hook.expectedDiscussion}
                            </p>
                          )}
                        </CardContent>
                      </Card>
                    )}

                    {/* Timeline */}
                    {(plan.timeline || []).length > 0 && (
                      <Card className="bg-slate-900/80 border-white/10">
                        <CardHeader className="pb-3">
                          <CardTitle className="text-lg text-white flex items-center gap-2">
                            <Clock className="h-5 w-5 text-indigo-400" />
                            Guión minuto a minuto ({activePlan.durationMinutes} min)
                          </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-3">
                          {plan.timeline!.map((step, idx) => (
                            <div key={idx} className="p-3.5 rounded-xl bg-slate-950/60 border border-white/10 flex flex-col sm:flex-row gap-3">
                              <div className="sm:w-28 shrink-0">
                                <Badge className="bg-indigo-500/20 text-indigo-200 border-indigo-400/35 font-mono">
                                  {step.minutes}
                                </Badge>
                                <div className="text-xs font-bold text-slate-200 mt-1.5">{step.phase}</div>
                              </div>
                              <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs leading-relaxed">
                                <div>
                                  <div className="uppercase tracking-wider text-[10px] font-bold text-indigo-300 mb-0.5">Docente</div>
                                  <div className="text-slate-200">
                                    <ContentRenderer content={step.teacherAction} tight={true} />
                                  </div>
                                </div>
                                <div>
                                  <div className="uppercase tracking-wider text-[10px] font-bold text-emerald-300 mb-0.5">Estudiantes</div>
                                  <div className="text-slate-300">
                                    <ContentRenderer content={step.studentAction} tight={true} />
                                  </div>
                                </div>
                              </div>
                            </div>
                          ))}
                        </CardContent>
                      </Card>
                    )}

                    {/* Visual Aids & Diagrams */}
                    {(plan.visualAids || []).length > 0 && (
                      <Card className="bg-slate-900/80 border-amber-500/25">
                        <CardHeader className="pb-3">
                          <CardTitle className="text-lg text-amber-200 flex items-center gap-2">
                            <ImageIcon className="h-5 w-5 text-amber-400" />
                            Apoyos visuales y diagramas para el tablero
                          </CardTitle>
                        </CardHeader>
                        <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {plan.visualAids!.map((va, idx) => (
                            <div key={idx} className="p-3 rounded-xl bg-slate-950/70 border border-white/10 space-y-2">
                              <div className="text-xs font-bold text-amber-200">{va.title}</div>
                              <ZoomableImage
                                src={va.imageUrl}
                                alt={va.title}
                                className="max-h-64 w-full object-contain rounded-lg bg-slate-950"
                              />
                              {va.caption && (
                                <div className="text-[11px] text-slate-400 leading-relaxed">
                                  <ContentRenderer content={va.caption} tight={true} />
                                </div>
                              )}
                            </div>
                          ))}
                        </CardContent>
                      </Card>
                    )}

                    {/* Formulas */}
                    {(plan.formulas || []).length > 0 && (
                      <Card className="bg-slate-900/80 border-white/10">
                        <CardHeader className="pb-3">
                          <CardTitle className="text-lg text-white flex items-center gap-2">
                            <FlaskConical className="h-5 w-5 text-violet-400" />
                            Fórmulas y conceptos clave
                          </CardTitle>
                        </CardHeader>
                        <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {plan.formulas!.map((f, idx) => (
                            <div key={idx} className="p-4 rounded-xl bg-slate-950/70 border border-violet-500/25 space-y-2">
                              <div className="text-xs font-bold uppercase tracking-wider text-violet-300">{f.name}</div>
                              <div className="p-2.5 rounded-lg bg-violet-950/30 border border-violet-400/20 text-center text-base text-white overflow-x-auto">
                                <ContentRenderer content={f.expression} tight={true} />
                              </div>
                              {f.imageUrl && (
                                <ZoomableImage
                                  src={f.imageUrl}
                                  alt={f.name}
                                  className="max-h-48 w-full object-contain rounded-lg bg-slate-950"
                                />
                              )}
                              <p className="text-xs text-slate-300">{f.meaning}</p>
                              {f.whenToUse && (
                                <p className="text-[11px] text-slate-400">
                                  <strong className="text-slate-200">Cuándo usarla:</strong> {f.whenToUse}
                                </p>
                              )}
                            </div>
                          ))}
                        </CardContent>
                      </Card>
                    )}

                    {/* Progressive Board Exercises */}
                    {(plan.exercises || []).length > 0 && (
                      <Card className="bg-slate-900/80 border-white/10">
                        <CardHeader className="pb-3">
                          <CardTitle className="text-lg text-white flex items-center gap-2">
                            <BookOpen className="h-5 w-5 text-emerald-400" />
                            Ejercicios progresivos para el tablero
                          </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          {plan.exercises!.map((ex, idx) => {
                            const isOpen = Boolean(revealedExercises[idx]);
                            return (
                              <div key={idx} className="p-4 rounded-xl bg-slate-950/70 border border-white/10 space-y-3">
                                <div className="flex items-center justify-between gap-2 flex-wrap">
                                  <div className="flex items-center gap-2">
                                    <Badge className={cn("border", levelBadgeCls(ex.level))}>{ex.level}</Badge>
                                    <h4 className="font-bold text-white text-sm">{ex.title}</h4>
                                  </div>
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    onClick={() => setRevealedExercises((prev) => ({ ...prev, [idx]: !prev[idx] }))}
                                    className="h-7 text-xs border-emerald-500/35 text-emerald-300 hover:bg-emerald-500/15 gap-1"
                                  >
                                    {isOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                                    {isOpen ? "Ocultar solución" : "Mostrar solución"}
                                  </Button>
                                </div>
                                <div className="text-sm text-slate-100 leading-relaxed">
                                  <ContentRenderer content={ex.prompt} tight={true} />
                                </div>
                                {ex.imageUrl && (
                                  <ZoomableImage
                                    src={ex.imageUrl}
                                    alt={ex.title}
                                    className="max-h-64 w-full object-contain rounded-lg bg-slate-950"
                                  />
                                )}
                                {isOpen && (
                                  <div className="pt-3 border-t border-white/10 space-y-2.5 animate-in fade-in duration-150">
                                    <ol className="space-y-1.5 list-decimal list-inside text-xs text-slate-300">
                                      {(ex.steps || []).map((st, sIdx) => (
                                        <li key={sIdx} className="leading-relaxed">
                                          <ContentRenderer content={st} tight={true} />
                                        </li>
                                      ))}
                                    </ol>
                                    <div className="p-2.5 rounded-lg bg-emerald-500/15 border border-emerald-400/35 text-emerald-200 text-sm font-bold flex items-center gap-2 flex-wrap">
                                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                                      <span>Respuesta:</span>
                                      <ContentRenderer content={ex.finalAnswer} tight={true} />
                                    </div>
                                    {ex.teachingTip && (
                                      <p className="text-xs text-amber-200/90 bg-amber-500/10 border border-amber-500/20 rounded-lg p-2.5">
                                        <strong>Tip docente:</strong> {ex.teachingTip}
                                      </p>
                                    )}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </CardContent>
                      </Card>
                    )}

                    {/* Common Mistakes */}
                    {(plan.commonMistakes || []).length > 0 && (
                      <Card className="bg-slate-900/80 border-white/10">
                        <CardHeader className="pb-3">
                          <CardTitle className="text-lg text-rose-300 flex items-center gap-2">
                            <AlertTriangle className="h-5 w-5 text-rose-400" />
                            Errores frecuentes y contraejemplos
                          </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-3">
                          {plan.commonMistakes!.map((m, idx) => (
                            <div key={idx} className="p-3.5 rounded-xl bg-rose-950/20 border border-rose-500/25 space-y-1.5 text-xs">
                              <div className="font-bold text-rose-200 text-sm">
                                <ContentRenderer content={m.mistake} tight={true} />
                              </div>
                              <p className="text-slate-300">
                                <strong className="text-slate-200">Por qué pasa:</strong> {m.whyItHappens}
                              </p>
                              <div className="text-emerald-200">
                                <strong className="text-emerald-300">Cómo corregirlo:</strong>{" "}
                                <ContentRenderer content={m.counterexample} tight={true} />
                              </div>
                            </div>
                          ))}
                        </CardContent>
                      </Card>
                    )}

                    {/* Closing & Exit Ticket */}
                    {plan.closingActivity && (plan.closingActivity.summary || plan.closingActivity.exitTicketQuestion) && (
                      <Card className="bg-slate-900/80 border-white/10">
                        <CardHeader className="pb-2">
                          <CardTitle className="text-lg text-white flex items-center gap-2">
                            <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                            Cierre y Ticket de Salida
                          </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-3 text-sm">
                          {plan.closingActivity.summary && (
                            <p className="text-slate-300">{plan.closingActivity.summary}</p>
                          )}
                          {plan.closingActivity.exitTicketQuestion && (
                            <div className="p-3.5 rounded-xl bg-slate-950/70 border border-white/10 space-y-2">
                              <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300">Pregunta final (3 min)</div>
                              <div className="text-slate-100">
                                <ContentRenderer content={plan.closingActivity.exitTicketQuestion} tight={true} />
                              </div>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => setShowExitTicketAnswer((prev) => !prev)}
                                className="h-7 px-2 text-xs text-emerald-300 hover:text-emerald-200"
                              >
                                {showExitTicketAnswer ? "Ocultar respuesta" : "Ver respuesta del ticket"}
                              </Button>
                              {showExitTicketAnswer && plan.closingActivity.exitTicketAnswer && (
                                <div className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-100">
                                  <ContentRenderer content={plan.closingActivity.exitTicketAnswer} tight={true} />
                                </div>
                              )}
                            </div>
                          )}
                          {plan.closingActivity.suggestedHomework && (
                            <p className="text-xs text-slate-400">
                              <strong className="text-slate-200">Tarea sugerida:</strong> {plan.closingActivity.suggestedHomework}
                            </p>
                          )}
                        </CardContent>
                      </Card>
                    )}

                    {/* Teacher Notes */}
                    {activePlan.isMine && (
                      <Card className="bg-slate-900/80 border-white/10">
                        <CardHeader className="pb-2">
                          <CardTitle className="text-base text-white">Mis notas personales de esta clase</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-3">
                          <Textarea
                            value={teacherNotesDraft}
                            onChange={(e) => setTeacherNotesDraft(e.target.value)}
                            placeholder="Anota qué funcionó bien, qué ejercicio faltó tiempo, ajustes para el próximo grupo..."
                            className="bg-slate-950/60 border-white/15 text-slate-100 min-h-[90px]"
                          />
                          <div className="flex justify-end">
                            <Button
                              size="sm"
                              onClick={handleSaveNotes}
                              disabled={isSavingNotes}
                              className="bg-indigo-600 hover:bg-indigo-500 gap-1.5"
                            >
                              {isSavingNotes ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                              Guardar notas
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    )}
                  </div>

                  {/* RIGHT COLUMN (1 col): GROUNDED ALANMATH RESOURCES */}
                  <div className="space-y-6 xl:sticky xl:top-4">
                    {/* Recommended Nodes */}
                    <Card className="bg-slate-900/90 border-emerald-500/25">
                      <CardHeader className="pb-2">
                        <CardTitle className="text-base text-emerald-300 flex items-center gap-2">
                          <MapIcon className="h-4 w-4" />
                          Mapas y nodos de AlanMath
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-2">
                        {(resources.recommendedNodes || []).length === 0 ? (
                          <p className="text-xs text-slate-500">No se encontraron nodos exactos para este tema.</p>
                        ) : (
                          resources.recommendedNodes!.map((n) => (
                            <Link key={`${n.mapId}-${n.nodeId}`} href={n.url}>
                              <div className="p-2.5 rounded-lg bg-slate-950/70 border border-white/10 hover:border-emerald-400/50 transition cursor-pointer flex items-center justify-between gap-2">
                                <div className="min-w-0">
                                  <div className="text-xs font-bold text-white truncate flex items-center gap-1.5">
                                    {n.label}
                                    {n.fromSelection && (
                                      <Badge className="bg-indigo-500/25 text-indigo-200 border-0 text-[9px] px-1 py-0">Elegido</Badge>
                                    )}
                                  </div>
                                  <div className="text-[11px] text-slate-400 truncate">
                                    {n.categoryName} · {n.quizCount} cuestionario(s)
                                  </div>
                                </div>
                                <ExternalLink className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                              </div>
                            </Link>
                          ))
                        )}
                      </CardContent>
                    </Card>

                    {/* Recommended Quizzes */}
                    <Card className="bg-slate-900/90 border-cyan-500/25">
                      <CardHeader className="pb-2">
                        <CardTitle className="text-base text-cyan-300 flex items-center gap-2">
                          <GraduationCap className="h-4 w-4" />
                          Cuestionarios sugeridos
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-2.5 max-h-[520px] overflow-y-auto pr-1">
                        {(resources.recommendedQuizzes || []).length === 0 ? (
                          <p className="text-xs text-slate-500">No se encontraron cuestionarios asociados.</p>
                        ) : (
                          resources.recommendedQuizzes!.map((q) => {
                            const db = difficultyBadge(q.difficulty);
                            return (
                              <div key={q.id} className="p-3 rounded-xl bg-slate-950/75 border border-white/10 space-y-2">
                                <div className="flex items-start justify-between gap-2">
                                  <div className="min-w-0">
                                    <div className="text-xs font-bold text-white leading-snug">{q.title}</div>
                                    <div className="text-[10px] text-slate-400 mt-0.5">{q.categoryName}</div>
                                  </div>
                                  <Badge variant="outline" className={cn("text-[9px] px-1.5 py-0 shrink-0", db.cls)}>
                                    {db.label}
                                  </Badge>
                                </div>
                                <div className="flex flex-wrap gap-1.5 pt-1">
                                  <Link href={`/quiz/${q.id}`}>
                                    <Button size="sm" variant="outline" className="h-7 px-2 text-[11px] border-indigo-400/35 text-indigo-200 hover:bg-indigo-500/20 gap-1">
                                      <Eye className="w-3 h-3" /> Ver
                                    </Button>
                                  </Link>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => {
                                      setAssignQuizTarget({ id: q.id, title: q.title });
                                      if (activePlan.classroomId) setAssignClassroomId(String(activePlan.classroomId));
                                    }}
                                    className="h-7 px-2 text-[11px] border-cyan-400/35 text-cyan-200 hover:bg-cyan-500/20 gap-1"
                                  >
                                    <Users className="w-3 h-3" /> Asignar
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => {
                                      const p = new URLSearchParams({ quizId: String(q.id), topic: q.title });
                                      if (activePlan.classroomId) p.set("classroomId", String(activePlan.classroomId));
                                      setLocation(`/teacher/challenges?${p.toString()}`);
                                    }}
                                    className="h-7 px-2 text-[11px] border-amber-400/35 text-amber-200 hover:bg-amber-500/20 gap-1"
                                  >
                                    <Swords className="w-3 h-3" /> Reto
                                  </Button>
                                </div>
                              </div>
                            );
                          })
                        )}
                      </CardContent>
                    </Card>

                    {/* YouTube Videos */}
                    {(resources.videos || []).length > 0 && (
                      <Card className="bg-slate-900/90 border-rose-500/25">
                        <CardHeader className="pb-2">
                          <CardTitle className="text-base text-rose-300 flex items-center gap-2">
                            <Youtube className="h-4 w-4 text-rose-400" />
                            Videos de apoyo
                          </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-2">
                          {resources.videos!.map((v, i) => (
                            <button
                              key={i}
                              type="button"
                              onClick={() =>
                                openVideo({
                                  url: v.url,
                                  title: v.title,
                                  sourceLabel: v.sourceType === "node" ? "Video del tema" : "Video de apoyo",
                                })
                              }
                              className="w-full text-left p-2.5 rounded-lg bg-slate-950/70 border border-white/10 hover:border-rose-400/50 hover:bg-rose-950/20 transition flex items-center justify-between gap-2 text-xs text-slate-200 cursor-pointer"
                            >
                              <span className="truncate">{v.title}</span>
                              <Youtube className="w-4 h-4 text-rose-400 shrink-0" />
                            </button>
                          ))}
                        </CardContent>
                      </Card>
                    )}
                  </div>
                </div>
              </div>
            )}
          </TabsContent>

          {/* ── TAB 2: HISTORIAL Y BUSCADOR DE CLASES ──────────────── */}
          <TabsContent value="history" className="space-y-5">
            <Card className="bg-slate-900/80 border-white/10">
              <CardContent className="p-4 space-y-4">
                <div className="flex flex-col md:flex-row gap-3">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <Input
                      value={historyQuery}
                      onChange={(e) => setHistoryQuery(e.target.value)}
                      placeholder="Buscar por tema, título, nodo o materia..."
                      className="pl-9 bg-slate-950/70 border-white/15 text-white"
                    />
                  </div>
                  <div className="flex gap-2 flex-wrap">
                    <Select value={historyCategoryId} onValueChange={setHistoryCategoryId}>
                      <SelectTrigger className="w-[170px] bg-slate-950/70 border-white/15 text-white">
                        <SelectValue placeholder="Materia" />
                      </SelectTrigger>
                      <SelectContent className="bg-slate-900 border-white/15 text-white">
                        <SelectItem value="all">Todas las materias</SelectItem>
                        {categories.map((c: any) => (
                          <SelectItem key={c.id} value={String(c.id)}>
                            {c.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>

                    <Select value={historyGrade} onValueChange={setHistoryGrade}>
                      <SelectTrigger className="w-[150px] bg-slate-950/70 border-white/15 text-white">
                        <SelectValue placeholder="Grado" />
                      </SelectTrigger>
                      <SelectContent className="bg-slate-900 border-white/15 text-white">
                        <SelectItem value="all">Todos los grados</SelectItem>
                        {GRADE_OPTIONS.filter((g) => g.value !== "general").map((g) => (
                          <SelectItem key={g.value} value={g.value}>
                            {g.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {(["all", "official", "mine", "library"] as const).map((sc) => (
                    <Button
                      key={sc}
                      size="sm"
                      variant={historyScope === sc ? "default" : "outline"}
                      onClick={() => setHistoryScope(sc)}
                      className={cn(
                        "h-8 text-xs gap-1",
                        historyScope === sc
                          ? sc === "official"
                            ? "bg-amber-500 text-slate-950 hover:bg-amber-400 font-bold"
                            : "bg-indigo-600 text-white"
                          : "border-white/15 text-slate-300 hover:text-white"
                      )}
                    >
                      {sc === "official" && <ShieldCheck className="w-3.5 h-3.5" />}
                      {sc === "all"
                        ? "Todas"
                        : sc === "official"
                          ? "Oficiales AlanMath"
                          : sc === "mine"
                            ? "Mis clases"
                            : "Biblioteca compartida"}
                    </Button>
                  ))}
                </div>
              </CardContent>
            </Card>

            {loadingHistory ? (
              <div className="flex justify-center py-14">
                <Loader2 className="h-8 w-8 animate-spin text-indigo-400" />
              </div>
            ) : historyPlans.length === 0 ? (
              <Card className="bg-slate-900/50 border-white/10">
                <CardContent className="py-14 text-center space-y-3">
                  <FolderOpen className="w-10 h-10 text-slate-600 mx-auto" />
                  <p className="text-slate-400 text-sm">
                    No se encontraron clases guardadas con esos filtros.
                  </p>
                  <Button size="sm" onClick={() => setActiveTab("assistant")} className="bg-indigo-600 hover:bg-indigo-500">
                    Preparar nueva clase con IA
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {historyPlans.map((hp) => (
                  <Card key={hp.id} className="bg-slate-900/75 border-white/10 hover:border-indigo-400/45 transition flex flex-col justify-between">
                    <CardHeader className="pb-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge className={cn(
                            "text-[10px] gap-1",
                            hp.isOfficial
                              ? "bg-amber-500/20 text-amber-200 border border-amber-400/45"
                              : hp.isMine
                                ? "bg-indigo-500/20 text-indigo-200 border-indigo-400/35"
                                : "bg-emerald-500/15 text-emerald-200 border-emerald-400/35"
                          )}>
                            {hp.isOfficial && <ShieldCheck className="w-3 h-3" />}
                            {hp.isOfficial ? "Oficial AlanMath" : hp.isMine ? "Mia" : "Biblioteca"}
                          </Badge>
                          {hp.hasImages && (
                            <Badge variant="outline" className="text-[10px] border-amber-400/35 text-amber-200 gap-0.5 px-1.5">
                              <ImageIcon className="w-2.5 h-2.5" /> Visual
                            </Badge>
                          )}
                        </div>
                        <span className="text-[11px] text-slate-500 shrink-0">
                          {hp.durationMinutes} min
                        </span>
                      </div>
                      <CardTitle className="text-base text-white mt-2 line-clamp-2">{hp.title}</CardTitle>
                      <CardDescription className="text-xs text-slate-400 line-clamp-2">
                        {hp.topic}
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="flex flex-wrap gap-1.5 text-[10px]">
                        {hp.categoryName && (
                          <Badge variant="outline" className="border-white/15 text-slate-300">
                            {hp.categoryName}
                          </Badge>
                        )}
                        {hp.gradeLevel && (
                          <Badge variant="outline" className="border-cyan-400/30 text-cyan-300">
                            Grado {hp.gradeLevel}
                          </Badge>
                        )}
                        {hp.selectedNodeIds.length > 0 && (
                          <Badge variant="outline" className="border-indigo-400/30 text-indigo-300">
                            {hp.selectedNodeIds.length} nodo(s)
                          </Badge>
                        )}
                        {hp.selectedQuizIds.length > 0 && (
                          <Badge variant="outline" className="border-emerald-400/30 text-emerald-300">
                            {hp.selectedQuizIds.length} quiz
                          </Badge>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        Autor: {hp.authorName} · {new Date(hp.createdAt).toLocaleDateString()}
                      </div>
                      <div className="flex items-center gap-2 pt-1">
                        <Button
                          size="sm"
                          onClick={() => handleOpenSavedPlan(hp.id)}
                          className="flex-1 bg-indigo-600 hover:bg-indigo-500 text-white text-xs h-8"
                        >
                          Abrir clase
                        </Button>
                        {(!hp.isMine || hp.isOfficial) && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleClonePlan(hp.id)}
                            className="border-cyan-500/35 text-cyan-300 hover:bg-cyan-500/15 h-8 px-2.5 text-xs"
                            title="Clonar a mis clases"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </Button>
                        )}
                        {hp.isMine && !hp.isOfficial && (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setDeleteTarget(hp)}
                            className="text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 h-8 px-2"
                            title="Eliminar clase"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>

      {/* ── MODAL: CLASES EXISTENTES DETECTADAS ────────────────────── */}
      <Dialog open={showExistingModal} onOpenChange={setShowExistingModal}>
        <DialogContent className="bg-slate-900 border-indigo-400/35 text-slate-100 max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-xl text-white flex items-center gap-2">
              <History className="w-5 h-5 text-indigo-400" />
              Ya encontramos clase(s) guardadas para este tema
            </DialogTitle>
            <DialogDescription className="text-slate-300">
              Puedes abrir cualquiera al instante (sin esperar ni consumir IA) o confirmar si prefieres generar una asistencia nueva.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2.5 py-2">
            {existingMatches.map((m) => (
              <div
                key={m.id}
                className={cn(
                  "p-3.5 rounded-xl bg-slate-950/80 border flex flex-col sm:flex-row sm:items-center justify-between gap-3",
                  m.isOfficial ? "border-amber-400/50 shadow-[0_0_20px_rgba(245,158,11,0.12)]" : "border-white/10"
                )}
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge className={cn(
                      "border-0 text-[10px] gap-1",
                      m.isOfficial
                        ? "bg-amber-500/25 text-amber-200"
                        : m.isMine
                          ? "bg-indigo-500/25 text-indigo-200"
                          : "bg-emerald-500/20 text-emerald-200"
                    )}>
                      {m.isOfficial && <ShieldCheck className="w-3 h-3" />}
                      {m.isOfficial ? "Oficial AlanMath" : m.isMine ? "Tuya" : "Biblioteca"}
                    </Badge>
                    {m.hasImages && (
                      <Badge variant="outline" className="text-[10px] border-amber-400/35 text-amber-200 gap-0.5 px-1.5 py-0">
                        <ImageIcon className="w-2.5 h-2.5" /> Con imágenes
                      </Badge>
                    )}
                    <span className="text-[11px] text-amber-300 font-semibold">{m.matchReason}</span>
                  </div>
                  <div className="font-bold text-white text-sm">{m.title}</div>
                  <div className="text-[11px] text-slate-400">
                    {m.categoryName ? `${m.categoryName} · ` : ""}
                    {m.gradeLevel ? `Grado ${m.gradeLevel} · ` : ""}
                    {m.durationMinutes} min · {m.isOfficial ? "Lista al instante (0 consumo IA)" : `Por ${m.authorName}`}
                  </div>
                </div>
                <Button
                  size="sm"
                  onClick={() => handleOpenSavedPlan(m.id)}
                  className="bg-emerald-600 hover:bg-emerald-500 text-white shrink-0"
                >
                  Usar esta clase
                </Button>
              </div>
            ))}
          </div>

          <DialogFooter className="gap-2 sm:justify-between">
            <Button variant="ghost" onClick={() => setShowExistingModal(false)} className="text-slate-400">
              Cancelar
            </Button>
            <Button
              onClick={executeGenerate}
              disabled={isGenerating}
              className="bg-indigo-600 hover:bg-indigo-500 text-white gap-1.5"
            >
              {isGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              Generar asistencia nueva con IA
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── MODAL: MODO PROYECCIÓN / TABLERO ───────────────────────── */}
      <Dialog open={showProjectionModal} onOpenChange={setShowProjectionModal}>
        <DialogContent className="bg-slate-950 border-white/15 text-slate-100 max-w-5xl w-[96vw] max-h-[92vh] flex flex-col">
          <DialogHeader className="pb-2 border-b border-white/10">
            <div className="flex items-center justify-between gap-3 flex-wrap pr-6">
              <DialogTitle className="text-xl text-white flex items-center gap-2">
                <Presentation className="w-5 h-5 text-amber-400" />
                Modo Tablero — {activePlan?.title}
              </DialogTitle>
              <div className="flex flex-wrap gap-1.5">
                {projectionSlides.map((s) => (
                  <Button
                    key={s.id}
                    size="sm"
                    variant={projectionSlide === s.id ? "default" : "outline"}
                    onClick={() => {
                      setProjectionSlide(s.id);
                      setProjectionReveal(false);
                    }}
                    className={cn(
                      "h-8 text-xs",
                      projectionSlide === s.id ? "bg-amber-500 text-slate-950 font-bold hover:bg-amber-400" : "border-white/15 text-slate-300"
                    )}
                  >
                    {s.label}
                  </Button>
                ))}
              </div>
            </div>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto py-6 px-2">
            {projectionSlide === "diagrams" && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {(plan.visualAids || []).map((va, i) => (
                  <div key={i} className="p-5 rounded-2xl bg-slate-900 border border-amber-400/35 space-y-3">
                    <div className="text-base font-extrabold text-amber-200">{va.title}</div>
                    <ZoomableImage
                      src={va.imageUrl}
                      alt={va.title}
                      className="max-h-[420px] w-full object-contain rounded-xl bg-slate-950"
                    />
                    {va.caption && (
                      <div className="text-sm text-slate-300">
                        <ContentRenderer content={va.caption} tight={true} />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {projectionSlide === "formulas" && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {(plan.formulas || []).map((f, i) => (
                  <div key={i} className="p-6 rounded-2xl bg-slate-900 border border-indigo-400/30 space-y-3 text-center">
                    <div className="text-sm font-extrabold uppercase tracking-wider text-indigo-300">{f.name}</div>
                    <div className="text-2xl md:text-3xl text-white py-3 overflow-x-auto">
                      <ContentRenderer content={f.expression} tight={true} />
                    </div>
                    {f.imageUrl && (
                      <ZoomableImage
                        src={f.imageUrl}
                        alt={f.name}
                        className="max-h-56 w-full object-contain rounded-xl bg-slate-950"
                      />
                    )}
                    <p className="text-sm text-slate-300">{f.meaning}</p>
                  </div>
                ))}
              </div>
            )}

            {projectionSlide.startsWith("ex-") && (() => {
              const idx = Number(projectionSlide.replace("ex-", ""));
              const ex = plan.exercises?.[idx];
              if (!ex) return null;
              return (
                <div className="max-w-3xl mx-auto space-y-6">
                  <div className="flex items-center gap-3">
                    <Badge className={cn("text-sm px-3 py-1 border", levelBadgeCls(ex.level))}>{ex.level}</Badge>
                    <h3 className="text-2xl font-black text-white">{ex.title}</h3>
                  </div>
                  <div className="p-7 rounded-2xl bg-slate-900 border border-white/15 text-xl md:text-2xl text-white leading-relaxed space-y-4">
                    <ContentRenderer content={ex.prompt} tight={true} />
                    {ex.imageUrl && (
                      <ZoomableImage
                        src={ex.imageUrl}
                        alt={ex.title}
                        className="max-h-80 w-full object-contain rounded-xl bg-slate-950"
                      />
                    )}
                  </div>
                  <div className="flex justify-center">
                    <Button
                      onClick={() => setProjectionReveal((p) => !p)}
                      className={projectionReveal ? "bg-slate-800 text-slate-200" : "bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-6"}
                    >
                      {projectionReveal ? "Ocultar solución" : "Revelar solución paso a paso"}
                    </Button>
                  </div>
                  {projectionReveal && (
                    <div className="p-6 rounded-2xl bg-emerald-950/30 border border-emerald-400/40 space-y-4">
                      <ol className="space-y-2.5 list-decimal list-inside text-lg text-slate-100">
                        {(ex.steps || []).map((st, sIdx) => (
                          <li key={sIdx}>
                            <ContentRenderer content={st} tight={true} />
                          </li>
                        ))}
                      </ol>
                      <div className="pt-3 border-t border-emerald-400/30 text-2xl font-black text-emerald-300 flex items-center gap-2 flex-wrap">
                        <span>Respuesta:</span>
                        <ContentRenderer content={ex.finalAnswer} tight={true} />
                      </div>
                    </div>
                  )}
                </div>
              );
            })()}

            {projectionSlide === "exit" && plan.closingActivity?.exitTicketQuestion && (
              <div className="max-w-3xl mx-auto space-y-6">
                <Badge className="bg-amber-500/20 text-amber-300 border-amber-400/40 text-sm px-3 py-1">
                  Ticket de Salida
                </Badge>
                <div className="p-7 rounded-2xl bg-slate-900 border border-amber-400/35 text-xl md:text-2xl text-white leading-relaxed">
                  <ContentRenderer content={plan.closingActivity.exitTicketQuestion} tight={true} />
                </div>
                <div className="flex justify-center">
                  <Button
                    onClick={() => setProjectionReveal((p) => !p)}
                    className={projectionReveal ? "bg-slate-800 text-slate-200" : "bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-6"}
                  >
                    {projectionReveal ? "Ocultar respuesta" : "Revelar respuesta"}
                  </Button>
                </div>
                {projectionReveal && plan.closingActivity.exitTicketAnswer && (
                  <div className="p-6 rounded-2xl bg-emerald-950/30 border border-emerald-400/40 text-lg text-emerald-100">
                    <ContentRenderer content={plan.closingActivity.exitTicketAnswer} tight={true} />
                  </div>
                )}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* ── MODAL: ASIGNAR CUESTIONARIO A GRUPO ────────────────────── */}
      <Dialog open={!!assignQuizTarget} onOpenChange={(o) => !o && setAssignQuizTarget(null)}>
        <DialogContent className="bg-slate-900 border-white/10 text-slate-100 max-w-md">
          <DialogHeader>
            <DialogTitle className="text-white flex items-center gap-2">
              <Users className="w-5 h-5 text-cyan-400" />
              Asignar a un grupo
            </DialogTitle>
            <DialogDescription className="text-slate-400">
              {assignQuizTarget?.title}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label className="text-xs text-slate-300">Grupo</Label>
              <Select value={assignClassroomId} onValueChange={setAssignClassroomId}>
                <SelectTrigger className="bg-slate-950/70 border-white/15 text-white">
                  <SelectValue placeholder="Selecciona un grupo..." />
                </SelectTrigger>
                <SelectContent className="bg-slate-900 border-white/15 text-white">
                  {classrooms.map((cls: any) => (
                    <SelectItem key={cls.id} value={String(cls.id)}>
                      {cls.name} {cls.grade ? `(Grado ${cls.grade})` : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-slate-300">Modalidad</Label>
              <Select value={assignResponseMode} onValueChange={(v) => setAssignResponseMode(v as any)}>
                <SelectTrigger className="bg-slate-950/70 border-white/15 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-slate-900 border-white/15 text-white">
                  <SelectItem value="multiple_choice">Opción múltiple</SelectItem>
                  <SelectItem value="direct_input">Respuesta directa</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setAssignQuizTarget(null)}>Cancelar</Button>
            <Button
              onClick={handleAssignQuiz}
              disabled={!assignClassroomId || isAssigningQuiz}
              className="bg-cyan-600 hover:bg-cyan-500 text-white"
            >
              {isAssigningQuiz && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Asignar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── MODAL: CONFIRMAR ELIMINACIÓN ───────────────────────────── */}
      <Dialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <DialogContent className="bg-slate-900 border-white/10 text-slate-100 max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-white">¿Eliminar esta clase guardada?</DialogTitle>
            <DialogDescription className="text-slate-400">
              Se eliminará "{deleteTarget?.title}" de tu historial.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setDeleteTarget(null)}>Cancelar</Button>
            <Button variant="destructive" onClick={handleDeletePlan} disabled={isDeleting}>
              {isDeleting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Eliminar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
