import { useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { FloatingWhatsApp } from "@/components/ui/FloatingWhatsApp";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Category, Quiz } from "@/types/types";
import { UserQuiz } from "@/types/types";
import {
  BookOpen,
  ListChecks,
  ChevronRight,
  CheckCircle2,
  ClipboardList,
  ClipboardCheck,
  AlertTriangle,
  Youtube,
  ExternalLink,
  Instagram,
  ShoppingBag,
  X,
  XCircle,
  PlayCircle,
  Trophy,
  Target,
  Globe,
  BarChart3,
  Lightbulb,
  HelpCircle,
  Search, Ban,
  Gamepad2,
  ArrowRight,
  Map as MapIcon,
  ArrowLeft,
  MessageSquare,
  Clock,
  Flame,
  Star,
  Sparkles,
  Zap,
  SlidersHorizontal,
  RotateCcw,
  Check,
  Brain,
  Loader2,
  Wand2,
  Users
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { FaWhatsapp } from "react-icons/fa";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";
import { startDashboardTour } from "@/lib/tour";
import { Link, useLocation } from "wouter";
import { useEffect, useRef, useState, useMemo } from "react";
import { RecommendedVideoCard } from "@/components/video/RecommendedVideoCard";
import { useVideoPlayer } from "@/components/video/FloatingVideoPlayer";
import { cleanYoutubeUrl } from "@/lib/youtube";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useToast } from "@/hooks/use-toast";
import AdminDashboard from "@/pages/admin/AdminDashboard";
import { ContentRenderer } from "@/components/ContentRenderer";
import { Input } from "@/components/ui/input";
import { QuizDetailsDialog } from "@/components/dialogs/QuizDetailsDialog";
import { RestZoneDialog } from "@/components/dialogs/RestZoneDialog";
import { WelcomeDialog } from "@/components/dialogs/WelcomeDialog";
import { getRandomQuote } from "@/lib/motivational-quotes";
import { OnboardingTour } from "@/components/dialogs/OnboardingTour";
import { MasteryInsignia } from "@/components/dashboard/MasteryInsignia";
import { AwardsDialog } from "@/components/dashboard/AwardsDialog";
import { ErrorNotebookDialog, type ErrorNotebookResponse } from "@/components/dashboard/ErrorNotebookDialog";
import { StreakBadge } from "@/components/dashboard/StreakBadge";
import { MathTipCard } from "@/components/dashboard/MathTipCard";
import { BonusCelebrationDialog } from "@/components/dialogs/BonusCelebrationDialog";
import { CategoryStarItem } from "@/components/dashboard/CategoryStarItem";
import { formatAppDate, formatAppShortDate } from "@/lib/date-utils";
import {
  resolveCategoryStarViews,
  formatStarDisplayName,
  hasFullMapAssigned,
  getNumericAssignedGrades,
} from "@shared/subject-grades";


interface QuizWithFeedback {
  id: number;
  title: string;
  categoryId?: number;
  difficulty?: string;
  status?: "not_started" | "in_progress" | "completed";
  reviewed?: boolean;
  completedQuestions?: number;
  progressId?: string;
  readByStudent?: boolean;
  completedAt?: string | Date;
  score?: number;
  timeSpent?: number;
  url?: string | null;
  feedback?: string;
  isChiqui?: boolean;
  responseMode?: 'multiple_choice' | 'direct_input';
  isAiGenerated?: boolean;
}

// Synthetic type for Repasito dialogs (no real DB id needed)
interface RepasistoQuiz {
  title: string;
  categoryId?: number;
  isChiqui: true;
  completedAt?: string | Date;
  score?: number;
}

async function fetchCurrentUser() {
  const response = await fetch("/api/user", { credentials: "include" });
  if (!response.ok) throw new Error("No se pudo obtener el usuario");
  return response.json();
}

async function fetchCategories() {
  const response = await fetch("/api/user/categories", {
    credentials: "include",
  });
  if (!response.ok) throw new Error("Error al obtener materias");
  return response.json();
}

async function fetchQuizzes() {
  try {
    const response = await fetch("/api/user/quizzes", {
      credentials: "include",
    });

    if (!response.ok) {
      throw new Error("Error al obtener cuestionarios");
    }

    const data = await response.json();
    return data;

  } catch (error) {
    console.error("Error en fetchQuizzes:", error);
    throw error;
  }
}

async function fetchAlerts() {
  const res = await fetch("/api/user/alerts", { credentials: "include" });
  if (!res.ok) throw new Error("Error al obtener alertas");
  return res.json();
}

async function fetchWonDuels() {
  const res = await fetch("/api/user/won-duels");
  if (!res.ok) return { count: 0 };
  return res.json();
}

async function fetchQuizFeedback(progressId: string) {
  if (!progressId) return null;
  const res = await fetch(`/api/quiz-feedback/${progressId}`);
  if (!res.ok) return null;
  return res.json();
}

async function fetchCategoryQuizzes(categoryId: number) {
  const res = await fetch(`/api/categories/${categoryId}/quizzes`);
  if (!res.ok) throw new Error("Error al obtener cuestionarios de la categoría");
  return res.json();
}

// --- Components ---

function PromoBanner({
  title,
  subtitle,
  icon: Icon,
  colorClass,
  bgImage,
  href,
  buttonText,
  compact = false
}: {
  title: string,
  subtitle: string,
  icon: any,
  colorClass: string,
  bgImage?: string,
  href: string,
  buttonText: string,
  compact?: boolean
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={`group relative overflow-hidden rounded-3xl p-6 flex flex-col justify-between w-full transition-all duration-300 hover:shadow-xl hover:scale-[1.02] ${colorClass} ${compact ? 'h-[140px] min-h-[140px]' : 'h-full min-h-[160px]'}`}
      style={bgImage ? { backgroundImage: `url(${bgImage})`, backgroundSize: 'cover', backgroundPosition: 'center' } : {}}
    >
      {bgImage && <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent group-hover:via-black/50 transition-colors z-0" />}

      <div className="relative z-10 flex justify-between items-start">
        <div className={`p-2 rounded-full ${bgImage ? 'bg-white/20 backdrop-blur-md text-white' : 'bg-white/20 backdrop-blur-sm text-white'}`}>
          <Icon className="w-5 h-5" />
        </div>
        <ExternalLink className={`w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity text-white`} />
      </div>

      <div className="relative z-10 mt-2">
        <h3 className={`text-lg font-bold mb-0.5 leading-tight text-white`}>{title}</h3>
        <p className={`text-xs font-medium mb-2 text-white/90`}>{subtitle}</p>
        <div className={`inline-flex items-center text-xs font-bold text-white`}>
          {buttonText} <ChevronRight className="w-3 h-3 ml-1" />
        </div>
      </div>
    </a>
  );
}

function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  colorClass,
  progress,
  total,
  completed,
  breakdown
}: {
  title: string,
  value: string,
  subtitle: string,
  icon: any,
  colorClass: string,
  progress?: number,
  total?: number,
  completed?: number,
  breakdown?: Record<string, number> | Array<[string, number]>
}) {
  return (
    <div className={`rounded-3xl p-5 flex flex-col h-full ${colorClass} relative overflow-hidden`}>
      {/* Background Pattern */}
      <div className="absolute right-[-20px] top-[-20px] opacity-10 pointer-events-none">
        <Icon className="w-32 h-32" />
      </div>

      <div className="flex justify-between items-start mb-4 relative z-10">
        <span className="font-semibold opacity-80 text-sm">{title}</span>
        <div className="p-2 bg-white/20 rounded-full backdrop-blur-sm">
          <Icon className="w-5 h-5" />
        </div>
      </div>

      <div className="relative z-10 mb-4">
        <div className="flex items-baseline gap-1 mb-1">
          <div className="text-4xl font-bold">{value}</div>
        </div>
        <div className="text-xs font-medium opacity-70 uppercase tracking-wide mb-3">{subtitle}</div>

        {progress !== undefined && (
          <div className="space-y-2">
            <div className="h-2 w-full bg-black/10 rounded-full overflow-hidden">
              <div className="h-full bg-current opacity-80 transition-all duration-1000 ease-out" style={{ width: `${progress}%` }} />
            </div>
            {total !== undefined && completed !== undefined && (
              <div className="flex justify-between text-xs font-medium opacity-80">
                <span>{completed} completadas</span>
                <span>{total} total</span>
              </div>
            )}
          </div>
        )}
      </div>

      {breakdown && (Array.isArray(breakdown) ? breakdown.length > 0 : Object.keys(breakdown).length > 0) && (
        <div className="relative z-10 mt-auto pt-4 border-t border-white/20">
          <p className="text-xs font-bold mb-2 opacity-90 flex items-center gap-1">
            <BarChart3 className="w-3 h-3" /> Por Área:
          </p>
          <div className="space-y-1.5">
            {(Array.isArray(breakdown) ? breakdown : Object.entries(breakdown)).slice(0, 4).map(([name, count]) => (
              <div key={name} className="flex justify-between items-center text-xs">
                <span className="opacity-80 truncate max-w-[120px]">{name}</span>
                <span className="font-bold bg-white/20 px-1.5 py-0.5 rounded text-[10px]">{count}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function ActivityItem({ quiz, onClick }: { quiz: QuizWithFeedback, onClick: (quiz: QuizWithFeedback) => void }) {
  const hasFeedback = quiz.feedback && quiz.feedback.length > 0;

  return (
    <div
      onClick={() => onClick(quiz)}
      className="group flex items-center gap-3 p-3 rounded-xl border border-white/5 bg-slate-800/40 cursor-pointer transition-all hover:bg-slate-800/60"
    >
      <div className="h-10 w-10 rounded-full bg-slate-900/50 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
        {hasFeedback ? <MessageSquare className="h-5 w-5 text-emerald-400" /> : <CheckCircle2 className="h-5 w-5 text-green-400" />}
      </div>
      <div className="flex-1 min-w-0">
        <h4 className="font-semibold text-sm text-slate-200 transition-colors line-clamp-3 group-hover:text-white">{quiz.title}</h4>
        <div className="flex items-center gap-2 text-xs text-slate-500 flex-wrap">
          <span className="truncate max-w-[120px]">{quiz.difficulty} • {formatAppShortDate(quiz.completedAt)}</span>
          {quiz.responseMode === 'direct_input' ? (
            <Badge variant="outline" className="text-[10px] bg-blue-500/10 text-blue-400 border-blue-500/20 px-1.5 h-4 flex items-center gap-1">
              <Brain className="w-2.5 h-2.5" /> IA
            </Badge>
          ) : (
            <Badge variant="outline" className="text-[10px] bg-slate-800 text-slate-400 border-slate-700 px-1.5 h-4 flex items-center gap-1">
              <ListChecks className="w-2.5 h-2.5" /> Normal
            </Badge>
          )}
          {hasFeedback && (
            <span className="flex items-center gap-1 text-emerald-400 font-bold animate-pulse shrink-0">
              <MessageSquare className="w-3 h-3" /> Comentario
            </span>
          )}
        </div>
      </div>
      <div className="text-right shrink-0 self-start mt-1">
        <span className={`block text-sm font-bold ${hasFeedback ? "text-emerald-400" : "text-green-400"}`}>{Number(quiz.score || 0).toFixed(1)}/10</span>
      </div>
      <ChevronRight className="h-4 w-4 text-slate-600 group-hover:text-slate-400 shrink-0" />
    </div>
  );
}

export default function UserDashboard() {
  const [showOnboarding, setShowOnboarding] = useState(false);
  const { openVideo } = useVideoPlayer();
  const [selectedQuiz, setSelectedQuiz] = useState<QuizWithFeedback | RepasistoQuiz | null>(null);
  const [selectedTraining, setSelectedTraining] = useState<any>(null);
  const [isTrainingDialogOpen, setIsTrainingDialogOpen] = useState(false);
  const [loadingTraining, setLoadingTraining] = useState(false);
  // Expose function for Header

  const handleSelectQuiz = (quiz: QuizWithFeedback) => {
    setSelectedQuiz(quiz);
    if (quiz.progressId && quiz.feedback && !quiz.readByStudent) {
      fetch(`/api/quiz-submissions/${quiz.progressId}/read`, {
        method: 'PATCH',
        credentials: 'include'
      }).then(() => {
        queryClient.invalidateQueries({ queryKey: ["user-quizzes"] });
        queryClient.invalidateQueries({ queryKey: ["user-alerts"] });
      }).catch(err => console.error('Error marking feedback as read:', err));
    }
  };

  const [showPendingDialog, setShowPendingDialog] = useState(false);
  const [showFeedbackDialog, setShowFeedbackDialog] = useState(false);
  const [showSocialDialog, setShowSocialDialog] = useState(false); // New state for social dialog
  const [showRestZone, setShowRestZone] = useState(false);
  const [miniQuizId, setMiniQuizId] = useState<number | null>(null);
  const [pendingSearchQuery, setPendingSearchQuery] = useState("");

  // New states for enhancements
  const [showCreditsInfo, setShowCreditsInfo] = useState(false);
  const [showErrorNotebook, setShowErrorNotebook] = useState(false);
  const [_, setLocation] = useLocation();
  const [selectedCategoryForDetails, setSelectedCategoryForDetails] = useState<Category | null>(null);
  const [categorySearchQuery, setCategorySearchQuery] = useState("");
  const [selectedAwardsCategory, setSelectedAwardsCategory] = useState<Category | null>(null);
  const [selectedAwardsGrade, setSelectedAwardsGrade] = useState<string | null>(null);
  const [isOrganizingStars, setIsOrganizingStars] = useState(false);
  const [isJoinClassOpen, setIsJoinClassOpen] = useState(false);
  const [joinClassCode, setJoinClassCode] = useState("");
  const [isJoiningClass, setIsJoiningClass] = useState(false);
  const { data: studentClassrooms = [], refetch: refetchStudentClassrooms } = useQuery<any[]>({
    queryKey: ["/api/student/classrooms"],
    enabled: isJoinClassOpen,
  });

  const handleJoinClass = async () => {
    const clean = joinClassCode.trim().toUpperCase();
    if (!clean) return;
    setIsJoiningClass(true);
    try {
      const res = await apiRequest("POST", "/api/student/join-classroom", { code: clean });
      const data = await res.json();
      setJoinClassCode("");
      await Promise.all([
        refetchStudentClassrooms(),
        queryClient.invalidateQueries({ queryKey: ["/api/user"] }),
        queryClient.invalidateQueries({ queryKey: ["/api/user/categories"] }),
        queryClient.invalidateQueries({ queryKey: ["/api/user/quizzes"] }),
      ]);
      toast({
        title: data?.status === "pending" ? "Solicitud enviada" : "¡Te uniste al grupo!",
        description: data?.status === "pending"
          ? "Tu profesor debe aprobar tu ingreso."
          : `Ahora perteneces a ${data?.classroomName || data?.classroom?.name || "la clase"}.`,
      });
    } catch (err: any) {
      toast({
        title: "No se pudo unir",
        description: err?.message || "Verifica el código ALM-XXXXXX.",
        variant: "destructive",
      });
    } finally {
      setIsJoiningClass(false);
    }
  };
  const [draggedStarKey, setDraggedStarKey] = useState<string | null>(null);
  const [dragOverStarKey, setDragOverStarKey] = useState<string | null>(null);

  // Welcome Dialog State
  const [showWelcomeDialog, setShowWelcomeDialog] = useState(false);
  const [showBonusDialog, setShowBonusDialog] = useState(false);
  const [recommendationDismissed, setRecommendationDismissed] = useState(false);
  const [lastActivity, setLastActivity] = useState<UserQuiz | null>(null);
  const [motivationalMessage, setMotivationalMessage] = useState("");

  useEffect(() => {
    setMotivationalMessage(getRandomQuote());
  }, []);

  const videoSectionRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const playVideo = (youtubeLink: string, title?: string, sourceLabel?: string) => {
    const cleaned = cleanYoutubeUrl(youtubeLink);
    if (!cleaned) return;
    openVideo({
      url: cleaned,
      title: title || "Videos de AlanMath",
      sourceLabel: sourceLabel || "Lista de reproducción",
    });
  };

  const queryOptions = {
    refetchOnWindowFocus: true,
    refetchOnMount: true,
    staleTime: 1000 * 60,
  };

  const { data: wonDuelsData } = useQuery({
    queryKey: ["/api/user/won-duels"],
    queryFn: fetchWonDuels,
    staleTime: 5 * 60 * 1000
  });


  const { data: currentUser, isLoading: loadingUser } = useQuery({
    queryKey: ["/api/user"],
    queryFn: fetchCurrentUser,
    ...queryOptions,
  });

  useEffect(() => {
    if (!currentUser) return;
    if (localStorage.getItem("pendingSchoolJoinCode") || localStorage.getItem("pendingJoinCode")) {
      setLocation("/welcome");
    }
  }, [currentUser, setLocation]);

  const { data: categories, isLoading: loadingCategories } = useQuery<Category[]>({
    queryKey: ["user-categories"],
    queryFn: fetchCategories,
    ...queryOptions,
  });

  const { data: quizzes, isLoading: loadingQuizzes } = useQuery<QuizWithFeedback[]>({
    queryKey: ["user-quizzes"],
    queryFn: fetchQuizzes,
    ...queryOptions,
  });

  const { data: chiquiResults } = useQuery<any[]>({
    queryKey: ["chiqui-results"],
    queryFn: async () => {
      const res = await fetch("/api/chiquitest/results");
      if (!res.ok) return [];
      return res.json();
    },
    ...queryOptions,
  });

  const { data: errorNotebookSummary } = useQuery<ErrorNotebookResponse>({
    queryKey: ["/api/user/error-notebook"],
    queryFn: async () => {
      const res = await fetch("/api/user/error-notebook", { credentials: "include" });
      if (!res.ok) return { totalActiveErrors: 0, byCategory: [], items: [] };
      return res.json();
    },
    enabled: Boolean(currentUser && currentUser.role !== "admin"),
    staleTime: 1000 * 60,
  });

  // Fetch quizzes for selected category
  const { data: categoryQuizzes, isLoading: loadingCategoryQuizzes } = useQuery<Quiz[]>({
    queryKey: ["category-quizzes", selectedCategoryForDetails?.id],
    queryFn: () => selectedCategoryForDetails ? fetchCategoryQuizzes(selectedCategoryForDetails.id) : Promise.resolve([]),
    enabled: !!selectedCategoryForDetails,
  });

  // Fetch Subcategories for selected category
  const { data: categorySubcategories, isLoading: loadingSubcategories } = useQuery<any[]>({
    queryKey: ["category-subcategories", selectedCategoryForDetails?.id],
    queryFn: async () => {
      if (!selectedCategoryForDetails) return [];
      const res = await fetch(`/api/admin/subcategories/by-category/${selectedCategoryForDetails.id}`);
      if (!res.ok) return [];
      const data = await res.json();
      return Array.isArray(data) ? data : [];
    },
    enabled: !!selectedCategoryForDetails,
  });

  // Sort categories: custom user order (tourStatus.categoryOrder) first, falling back to admin sortOrder (then id)
  const sortedCategories = useMemo(() => {
    if (!categories) return [];
    const customOrder: Array<string | number> = Array.isArray((currentUser as any)?.tourStatus?.categoryOrder)
      ? (currentUser as any).tourStatus.categoryOrder
      : [];
    const orderMap = new Map<number, number>();
    customOrder.forEach((raw, idx) => {
      const catId = Number(String(raw).split(":")[0]);
      if (Number.isInteger(catId) && catId > 0 && !orderMap.has(catId)) {
        orderMap.set(catId, idx);
      }
    });

    return [...categories]
      .filter(c => c && typeof c.id === 'number')
      .sort((a, b) => {
        const idxA = orderMap.get(a.id);
        const idxB = orderMap.get(b.id);
        if (idxA !== undefined && idxB !== undefined) return idxA - idxB;
        if (idxA !== undefined) return -1;
        if (idxB !== undefined) return 1;
        const soA = a.sortOrder ?? 9999;
        const soB = b.sortOrder ?? 9999;
        if (soA !== soB) return soA - soB;
        return a.id - b.id;
      });
  }, [categories, currentUser]);

  // Expand each category into its own independent star(s): Super Map (if enabled) + each assigned Grade Map
  const starEntries = useMemo(() => {
    if (!categories) return [];
    const defaultSorted = [...categories]
      .filter((c) => c && typeof c.id === "number")
      .sort((a, b) => {
        const soA = a.sortOrder ?? 9999;
        const soB = b.sortOrder ?? 9999;
        if (soA !== soB) return soA - soB;
        return a.id - b.id;
      });

    const expanded: Array<{
      key: string;
      category: Category;
      grade: string | null;
      displayName: string;
      defaultIndex: number;
    }> = [];

    let defaultIndex = 0;
    for (const cat of defaultSorted) {
      const views = resolveCategoryStarViews(cat.id, (cat as any).assignedGrades);
      for (const view of views) {
        expanded.push({
          key: view.key,
          category: cat,
          grade: view.grade,
          displayName: formatStarDisplayName(cat.name, view.grade),
          defaultIndex: defaultIndex++,
        });
      }
    }

    const customOrder: Array<string | number> = Array.isArray((currentUser as any)?.tourStatus?.categoryOrder)
      ? (currentUser as any).tourStatus.categoryOrder
      : [];
    if (customOrder.length === 0) return expanded;

    const orderMap = new Map<string, number>();
    customOrder.forEach((raw, idx) => {
      const key = String(raw ?? "").trim();
      if (key && !orderMap.has(key)) orderMap.set(key, idx);
    });

    return expanded.sort((a, b) => {
      const idxA = orderMap.get(a.key) ?? orderMap.get(String(a.category.id));
      const idxB = orderMap.get(b.key) ?? orderMap.get(String(b.category.id));
      if (idxA !== undefined && idxB !== undefined) {
        if (idxA !== idxB) return idxA - idxB;
        return a.defaultIndex - b.defaultIndex;
      }
      if (idxA !== undefined) return -1;
      if (idxB !== undefined) return 1;
      return a.defaultIndex - b.defaultIndex;
    });
  }, [categories, currentUser]);

  const saveCategoryOrder = async (newOrderKeys: string[] | null) => {
    queryClient.setQueryData(["/api/user"], (old: any) => {
      if (!old) return old;
      const nextTourStatus = { ...(old.tourStatus || {}) };
      if (newOrderKeys && newOrderKeys.length > 0) {
        nextTourStatus.categoryOrder = newOrderKeys;
      } else {
        delete nextTourStatus.categoryOrder;
      }
      return { ...old, tourStatus: nextTourStatus };
    });
    try {
      await fetch("/api/user/category-order", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ categoryOrder: newOrderKeys }),
      });
    } catch (err) {
      console.error("Error guardando orden de materias:", err);
    }
  };

  const moveStarByOffset = (index: number, delta: number) => {
    const target = index + delta;
    if (target < 0 || target >= starEntries.length) return;
    const keys = starEntries.map((entry) => entry.key);
    const [moved] = keys.splice(index, 1);
    keys.splice(target, 0, moved);
    saveCategoryOrder(keys);
  };

  const moveStarByKeys = (fromKey: string, toKey: string) => {
    if (fromKey === toKey) return;
    const keys = starEntries.map((entry) => entry.key);
    const fromIdx = keys.indexOf(fromKey);
    const toIdx = keys.indexOf(toKey);
    if (fromIdx === -1 || toIdx === -1) return;
    const [moved] = keys.splice(fromIdx, 1);
    keys.splice(toIdx, 0, moved);
    saveCategoryOrder(keys);
  };

  // --- Data Preparation (Derived State) ---
  const normalQuizzes = useMemo(() => {
    if (!quizzes) return [];
    return quizzes.filter(q => q && !q.title.toLowerCase().includes("maestría"));
  }, [quizzes]);

  const completedQuizzes = useMemo(() => {
    return normalQuizzes.filter((q) => q && q.id && q.status === "completed");
  }, [normalQuizzes]);

  const allPendingQuizzes = useMemo(() => {
    return normalQuizzes.filter((q) => q && q.id && q.status !== "completed");
  }, [normalQuizzes]);

  const pendingQuizzes = useMemo(() => {
    return allPendingQuizzes.reduce((acc, current) => {
      const x = acc.find(item => item.id === current.id);
      if (!x) return acc.concat([current]);
      return acc;
    }, [] as QuizWithFeedback[]);
  }, [allPendingQuizzes]);

  const filteredPendingQuizzes = useMemo(() => {
    return pendingQuizzes.filter(q =>
      q.title.toLowerCase().includes(pendingSearchQuery.toLowerCase())
    );
  }, [pendingQuizzes, pendingSearchQuery]);

  const progressPercentage = useMemo(() => {
    if (normalQuizzes.length === 0) return 0;
    return (completedQuizzes.length / normalQuizzes.length) * 100;
  }, [completedQuizzes, normalQuizzes]);

  const sortedCompletedQuizzes = useMemo(() => {
    return [...completedQuizzes].sort((a, b) => new Date(b.completedAt || 0).getTime() - new Date(a.completedAt || 0).getTime());
  }, [completedQuizzes]);

  const uniqueCompletedQuizzes = useMemo(() => {
    return sortedCompletedQuizzes.reduce((acc, current) => {
      const x = acc.find(item => item.id === current.id);
      if (!x) return acc.concat([current]);
      return acc;
    }, [] as QuizWithFeedback[]);
  }, [sortedCompletedQuizzes]);

  const feedbackQuizzes = useMemo(() => {
    return quizzes?.filter(q => q.feedback && q.feedback.length > 0 && !q.readByStudent) || [];
  }, [quizzes]);


  const stats = useMemo(() => {
    const avg = uniqueCompletedQuizzes.length > 0
      ? Math.round(uniqueCompletedQuizzes.reduce((acc, curr) => acc + (curr.score || 0), 0) / uniqueCompletedQuizzes.length * 10)
      : 0;
    const totalTime = uniqueCompletedQuizzes.reduce((acc, curr) => acc + (curr.timeSpent || 0), 0);
    return {
      completedQuizzes: uniqueCompletedQuizzes.length,
      averageScore: avg,
      totalTime: totalTime
    };
  }, [uniqueCompletedQuizzes]);

  const categoryBreakdown = useMemo(() => {
    if (!quizzes || !sortedCategories) return [];
    const breakdown: Record<string, number> = {};
    completedQuizzes.forEach(quiz => {
      const catName = sortedCategories.find(c => c.id === quiz.categoryId)?.name || 'Otros';
      breakdown[catName] = (breakdown[catName] || 0) + 1;
    });

    return sortedCategories
      .map(cat => [cat.name, breakdown[cat.name] || 0] as [string, number])
      .filter(([_, count]) => count > 0);
  }, [completedQuizzes, sortedCategories]);

  const filteredCategoryQuizzes = useMemo(() => {
    return categoryQuizzes?.filter(quiz =>
      quiz.title.toLowerCase().includes(categorySearchQuery.toLowerCase())
    ) || [];
  }, [categoryQuizzes, categorySearchQuery]);







  const [selectedSubcategory, setSelectedSubcategory] = useState<any | null>(null);
  const [quizSearchQuery, setQuizSearchQuery] = useState("");

  // Reset search queries when category changes
  useEffect(() => {
    setCategorySearchQuery("");
    setQuizSearchQuery("");
  }, [selectedCategoryForDetails]);

  // Reset quiz search when subcategory changes
  useEffect(() => {
    setQuizSearchQuery("");
  }, [selectedSubcategory]);

  // URL Synchronization for Dialog State
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const dialog = params.get('dialog');
    const catId = params.get('categoryId');
    const subId = params.get('subcategoryId');

    if (dialog === 'topics' && catId && categories) {
      const category = categories.find(c => c.id === parseInt(catId));
      if (category) {
        setSelectedCategoryForDetails(category);

        // If subcategory is present in URL, we need to wait for subcategories to load
        // But we can set a flag or just rely on the user clicking again if it fails initially.
        // Better: We can't easily sync subcategory here without fetching them first.
        // However, `categorySubcategories` query depends on `selectedCategoryForDetails`.
        // So once `selectedCategoryForDetails` is set, the query runs.
        // We need another effect to set subcategory once data is available.
      }
    }
  }, [categories, window.location.search]);

  // Effect to set selected subcategory from URL once data is loaded
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const subId = params.get('subcategoryId');

    if (subId && categorySubcategories && selectedCategoryForDetails) {
      const sub = categorySubcategories.find(s => s.id === parseInt(subId));
      if (sub) {
        setSelectedSubcategory(sub);
      }
    }
  }, [categorySubcategories, selectedCategoryForDetails, window.location.search]);

  // Update URL when state changes
  const updateUrlState = (category: Category | null, subcategory: any | null) => {
    const params = new URLSearchParams(window.location.search);

    if (category) {
      params.set('dialog', 'topics');
      params.set('categoryId', category.id.toString());
      if (subcategory) {
        params.set('subcategoryId', subcategory.id.toString());
      } else {
        params.delete('subcategoryId');
      }
    } else {
      params.delete('dialog');
      params.delete('categoryId');
      params.delete('subcategoryId');
    }

    const newUrl = `${window.location.pathname}?${params.toString()}`;
    window.history.pushState({}, '', newUrl);
  };

  const activeRecommendation = useMemo<{ diagnosis: any; categoryId: number | null; timestamp?: number } | null>(() => {
    if (recommendationDismissed) return null;
    const dbRec = currentUser?.tourStatus?.pendingRecommendations;
    if (dbRec && typeof dbRec === 'object' && dbRec.diagnosis) {
      return dbRec;
    }
    try {
      const localRec = localStorage.getItem('pendingRecommendations');
      if (localRec) {
        const parsed = JSON.parse(localRec);
        if (parsed && parsed.diagnosis) return parsed;
      }
    } catch { }
    return null;
  }, [currentUser?.tourStatus?.pendingRecommendations, recommendationDismissed]);

  const dismissRecommendation = async () => {
    setRecommendationDismissed(true);
    try { localStorage.removeItem('pendingRecommendations'); } catch { }
    try {
      await apiRequest('PATCH', '/api/user', {
        tourStatus: { pendingRecommendations: null }
      });
      queryClient.invalidateQueries({ queryKey: ['/api/user'] });
    } catch { }
  };

  // Wrap state setters to sync URL
  const handleCategorySelect = (category: Category | null, subcategoryToSelect?: any) => {
    setSelectedCategoryForDetails(category);
    if (subcategoryToSelect) {
      setSelectedSubcategory(subcategoryToSelect);
      updateUrlState(category, subcategoryToSelect);
    } else {
      setSelectedSubcategory(null);
      updateUrlState(category, null);
    }
  };

  const handleSubcategorySelect = (subcategory: any | null) => {
    setSelectedSubcategory(subcategory);
    updateUrlState(selectedCategoryForDetails, subcategory);
  };

  const { data: alerts } = useQuery({
    queryKey: ["user-alerts"],
    queryFn: fetchAlerts,
    ...queryOptions,
  });



  // Fetch Math Tip
  const { data: mathTipData } = useQuery({
    queryKey: ["math-tip"],
    queryFn: async () => {
      const res = await fetch("/api/user/math-tip");
      if (!res.ok) {
        return null;
      }
      const data = await res.json();
      return data;
    },
    staleTime: 1000 * 60 * 60, // Cache for 1 hour
    refetchOnWindowFocus: false
  });

  // Math Tip data is used in MathTipCard component

  const isLoading = (loadingUser && !currentUser) || (loadingCategories && !categories) || (loadingQuizzes && !quizzes);



  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        queryClient.invalidateQueries({ queryKey: ["user-quizzes"] });
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [queryClient]);

  useEffect(() => {
    // If not loading, and user has NO subjects, and is NOT viewing the onboarding tour:
    // Redirect to /welcome so they can pick a subject.
    const hasSubjects = categories && categories.length > 0;
    const isTourActive = showOnboarding;
    const isTourCompleted = currentUser?.tourStatus?.onboarding;

    console.log('Dashboard Redirect Debug:', {
      isLoading,
      hasSubjects,
      isTourActive,
      isTourCompleted,
      tourStatus: currentUser?.tourStatus,
      showOnboardingState: showOnboarding
    });

    // We only redirect if tour is NOT active. 
    // If they haven't seen the tour (isTourCompleted false), showOnboarding should become true via the other effect.
    // So we wait for showOnboarding to stabilize? 
    // Actually, if !isTourCompleted, the other effect sets showOnboarding(true).
    // So we just need to ensure we don't redirect if showOnboarding is true OR if we are about to show it.

    if (!isLoading && !hasSubjects && !isTourActive && isTourCompleted) {
      setLocation('/welcome');
    }
  }, [categories, showOnboarding, currentUser, isLoading, setLocation]);


  // Determine last activity and show welcome dialog
  useEffect(() => {
    if (!currentUser?.id || !quizzes || quizzes.length === 0) return;
    
    if (quizzes.length > 0) {
      // Sort by most recent interaction (completedAt or just updated if we had that, but completedAt is what we have for now)
      // For in-progress, we might need to rely on the fact that they are in the list. 
      // Ideally we'd have an 'updatedAt' field. For now, we'll use completedAt for completed ones.
      // For pending ones, we don't have a timestamp in the frontend Quiz interface easily accessible for sorting 
      // unless we look at 'progress' object if available.
      // Let's try to find the most relevant one.

      const allQuizzes = [...quizzes];
      // Sort by ID as a proxy for recency if no date? No, ID is quiz ID.
      // We need the user_quiz interaction time.
      // Assuming the API returns them in some order or we can use what we have.
      // Let's prioritize the most recently completed OR the first pending one?

      // Actually, let's look at the 'sortedCompletedQuizzes' for completed.
      // For pending, we just take the first one?

      // Let's try to find the absolute last interaction.
      // If we have mixed pending and completed, it's hard to know which was LAST without a unified date.
      // But the user said: "Si la última vez que ingresó no terminó el cuestionario..."

      // Let's prioritize IN PROGRESS (Pending) as the "last thing they might want to continue".
      // If there are pending quizzes, pick the first one (or random?).
      // If no pending, pick the last completed.

      let activity: QuizWithFeedback | null = null;

      const pending = quizzes.filter(q => q.status !== 'completed');
      const completed = quizzes.filter(q => q.status === 'completed').sort((a, b) => new Date(b.completedAt || 0).getTime() - new Date(a.completedAt || 0).getTime());

      if (pending.length > 0) {
        activity = pending[0];
      } else if (completed.length > 0) {
        activity = completed[0];
      }

      setLastActivity(activity as UserQuiz | null);

      // New Onboarding Tour Logic
      // If user hasn't seen the onboarding tour, show it first.

      // Use localStorage with userId to persist state across sessions/refresh
      // This prevents the dialog from showing again when navigating back to dashboard
      const welcomeKey = `welcomeShown_${currentUser.id}`;
      const hasSeenWelcome = localStorage.getItem(welcomeKey);

      const isNewUserForDialog = !currentUser?.tourStatus?.onboarding;

      // Calculate account age to prevent "Welcome Back" for users who just registered
      // Even if they finished the tour and have activity (diagnostic), they are not "returning" yet.
      const accountAge = currentUser.createdAt ? new Date().getTime() - new Date(currentUser.createdAt).getTime() : 0;
      const isRecentAccount = accountAge < 24 * 60 * 60 * 1000; // 24 hours

      // Show ONLY if not seen AND has activity AND is NOT a new user AND account is not recent
      if (!hasSeenWelcome && activity && !isNewUserForDialog && !isRecentAccount) {
        setShowWelcomeDialog(true);
        localStorage.setItem(welcomeKey, 'true');
      }

    }
  }, [quizzes, currentUser]);

  // Separate effect for Onboarding Tour to ensure it runs even if user has no quizzes
  useEffect(() => {
    if (currentUser?.id) {
      const userTourKey = `onboardingTour_${currentUser.id}`;
      const localTourCompleted = localStorage.getItem(userTourKey);

      // Only show if NOT completed in DB AND NOT completed in local storage
      if (!currentUser.tourStatus?.onboarding && !localTourCompleted) {
        setShowOnboarding(true);
      }
    }
  }, [currentUser]);

  // Trigger pending bonus celebration dialog
  useEffect(() => {
    if (currentUser?.tourStatus?.pendingBonus) {
      setShowBonusDialog(true);
    }
  }, [currentUser?.tourStatus?.pendingBonus]);

  // Trigger AwardsDialog or training dialog from query params
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const openAwardsCatId = params.get('openAwardsCategory');
    const openAwardsGrade = params.get('openAwardsGrade');
    const reopenTrainingCatId = params.get('reopenTraining');

    if (openAwardsCatId && categories && sortedCategories) {
      const cat = sortedCategories.find(c => c.id === parseInt(openAwardsCatId));
      if (cat) {
        setSelectedAwardsCategory(cat);
        if (openAwardsGrade) {
          setSelectedAwardsGrade(openAwardsGrade);
          params.delete('openAwardsGrade');
        } else {
          setSelectedAwardsGrade(null);
        }
        // Clear query parameters
        params.delete('openAwardsCategory');
        const newUrl = `${window.location.pathname}${params.toString() ? '?' + params.toString() : ''}`;
        window.history.replaceState({}, '', newUrl);
      }
    }

    if (reopenTrainingCatId && categories && sortedCategories) {
      const cat = sortedCategories.find(c => c.id === parseInt(reopenTrainingCatId));
      if (cat) {
        handleTrainingClick(cat.id, cat.name);
        // Clear query parameters
        params.delete('reopenTraining');
        const newUrl = `${window.location.pathname}${params.toString() ? '?' + params.toString() : ''}`;
        window.history.replaceState({}, '', newUrl);
      }
    }
  }, [categories, sortedCategories, window.location.search]);





  const handleMiniStart = (e: React.MouseEvent, quizId: number) => {
    e.preventDefault();
    e.stopPropagation();
    setMiniQuizId(quizId);
  };

  const confirmMiniStart = () => {
    if (miniQuizId) {
      setLocation(`/quiz/${miniQuizId}?mode=mini`);
      setMiniQuizId(null);
      setShowPendingDialog(false); // Close pending dialog if open
      setSelectedCategoryForDetails(null); // Close category details if open
    }
  };

  const handleTrainingClick = async (categoryId: number, categoryName: string) => {
    setLoadingTraining(true);
    try {
      const resp = await fetch(`/api/training/last-result/${categoryId}?t=${Date.now()}`);
      if (resp.ok) {
        const data = await resp.json();
        if (data) {
          setSelectedTraining({
            categoryId,
            categoryName,
            lastResult: data
          });
          setIsTrainingDialogOpen(true);
        } else {
          setLocation(`/training/${categoryId}`);
        }
      } else {
        setLocation(`/training/${categoryId}`);
      }
    } catch (err) {
      console.error("Error fetching training result:", err);
      setLocation(`/training/${categoryId}`);
    } finally {
      setLoadingTraining(false);
    }
  };

  const handleCategoryClick = (category: Category) => {
    setSelectedCategoryForDetails(category);
    setCategorySearchQuery("");
  };

  // Reopen training dialog if coming back from a review
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const reopenId = params.get('reopenTraining');
    if (reopenId && categories && categories.length > 0) {
      const catId = parseInt(reopenId);
      const category = categories.find(c => c.id === catId);
      if (category) {
        // Clean up URL parameter
        const newParams = new URLSearchParams(window.location.search);
        newParams.delete('reopenTraining');
        const newSearch = newParams.toString();
        window.history.replaceState({}, '', `${window.location.pathname}${newSearch ? '?' + newSearch : ''}`);
        
        handleTrainingClick(catId, category.name);
      }
    }
  }, [categories, window.location.search]);

  if (currentUser?.role === 'admin') {
    return <AdminDashboard />;
  }

  if (loadingUser || !currentUser || loadingCategories || !categories || loadingQuizzes || !quizzes) {
    return <div className="flex justify-center items-center min-h-screen bg-slate-950"><Spinner className="h-12 w-12 text-purple-500" /></div>;
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-50 relative overflow-hidden">
      {/* Background Elements */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-full max-w-7xl pointer-events-none">
        {/* Orbes exactos del original de producción */}
        <div className="theme-original-orb absolute top-20 left-10 w-72 h-72 bg-purple-500/10 rounded-full blur-[100px]" />
        <div className="theme-original-orb absolute bottom-20 right-10 w-96 h-96 bg-blue-500/10 rounded-full blur-[100px]" />

        {/* Orbes celestiales para temas vibrantes */}
        <div
          className="theme-dynamic-orb absolute top-10 left-4 w-[500px] h-[500px] rounded-full blur-[120px] transition-all duration-700 pointer-events-none"
          style={{ background: 'var(--theme-ambient-1)' }}
        />
        <div
          className="theme-dynamic-orb absolute bottom-10 right-4 w-[600px] h-[600px] rounded-full blur-[140px] transition-all duration-700 pointer-events-none"
          style={{ background: 'var(--theme-ambient-2)' }}
        />
      </div>

      <div className="container mx-auto p-4 max-w-7xl space-y-8 relative z-10">
        {/* Header Section */}
        <div id="tour-welcome" className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-3xl font-bold text-white tracking-tight">
                Hola <span className="theme-text-gradient">{(currentUser?.username || 'Estudiante').charAt(0).toUpperCase() + (currentUser?.username || 'Estudiante').slice(1)}</span> 👋
              </h1>
            </div>
            <p className="text-slate-400 mt-1 italic">"{motivationalMessage}"</p>
            <div
              className="mt-2 inline-flex items-center bg-yellow-500/10 text-yellow-400 px-3 py-1 rounded-full text-sm font-medium border border-yellow-500/20 cursor-pointer hover:bg-yellow-500/20 transition-colors"
              onClick={() => setShowCreditsInfo(true)}
            >
              <Lightbulb className="w-4 h-4 mr-2" />
              {currentUser?.hintCredits ?? 0} Créditos de Pistas
            </div>

            {currentUser && (
              <StreakBadge
                credits={currentUser?.hintCredits ?? 0}
                className="ml-3 mt-2"
              />
            )}

            {/* BOTÓN MÁGICO (IA) */}
            {currentUser && (
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => (window as any).openMagicQuiz && (window as any).openMagicQuiz()}
                className="ml-3 mt-2 inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-gradient-to-r from-amber-600 to-amber-500 text-white font-bold text-sm shadow-lg shadow-amber-500/20 group relative overflow-hidden"
              >
                <div className="absolute inset-0 bg-white/20 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700" />
                <Wand2 className="w-4 h-4 group-hover:rotate-12 transition-transform" />
                <span>Cuestionario Mágico</span>
                <Sparkles className="w-3 h-3 text-amber-200 animate-pulse" />
              </motion.button>
            )}

            {/* BOTÓN CUADERNO DE ERRORES ("ZONA DE REVANCHA") */}
            {currentUser && (
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setShowErrorNotebook(true)}
                className={cn(
                  "ml-3 mt-2 inline-flex items-center gap-2 px-4 py-1.5 rounded-full font-bold text-sm border transition-all shadow-lg",
                  (errorNotebookSummary?.totalActiveErrors || 0) > 0
                    ? "bg-gradient-to-r from-rose-600/90 to-orange-500/90 border-rose-400/50 text-white shadow-rose-500/20"
                    : "bg-slate-900/80 border-emerald-500/35 text-emerald-300 hover:bg-emerald-500/10 shadow-none"
                )}
              >
                <RotateCcw className="w-4 h-4" />
                <span>Mis Errores</span>
                {(errorNotebookSummary?.totalActiveErrors || 0) > 0 ? (
                  <span className="ml-0.5 px-1.5 py-0.5 rounded-full bg-white/20 text-[11px] font-black leading-none">
                    {errorNotebookSummary?.totalActiveErrors}
                  </span>
                ) : (
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                )}
              </motion.button>
            )}
          </div>



          {/* Alert Section */}
          <div className="flex flex-col gap-3 items-start">
            {/* New User Banner */}
            {quizzes && quizzes.length === 0 && (
              <div
                id="tour-get-started-alert"
                onClick={() => {
                  const element = document.getElementById('tour-quiz-list');
                  if (element) element.scrollIntoView({ behavior: 'smooth' });
                }}
                className="animate-pulse flex items-center gap-2 bg-gradient-to-r from-blue-600/20 to-purple-600/20 text-blue-200 px-4 py-2 rounded-full border border-blue-500/30 shadow-sm cursor-pointer hover:bg-blue-600/30 transition-colors"
              >
                <Target className="w-4 h-4 text-purple-400" />
                <span className="text-sm font-bold">
                  ¡Comienza tu primera lección!
                </span>
              </div>
            )}

            {pendingQuizzes.length > 0 && (
              <div
                id="tour-pending-alert"
                onClick={() => setShowPendingDialog(true)}
                className="animate-pulse flex items-center gap-2 bg-yellow-500/10 text-yellow-400 px-4 py-2 rounded-full border border-yellow-500/20 shadow-sm cursor-pointer hover:bg-yellow-500/20 transition-colors"
              >
                <AlertTriangle className="w-4 h-4" />
                <span className="text-sm font-bold">
                  {pendingQuizzes.length > 5
                    ? "Tienes varias actividades pendientes"
                    : `Tienes ${pendingQuizzes.length} actividades pendientes`}
                </span>
              </div>
            )}
            {feedbackQuizzes.length > 0 && (
              <div
                onClick={() => {
                  if (feedbackQuizzes.length === 1) {
                    // Open summary dialog instead of direct navigation
                    handleSelectQuiz(feedbackQuizzes[0]);
                  } else {
                    // Show dialog if multiple
                    setShowFeedbackDialog(true);
                  }
                }}
                className="animate-pulse flex items-center gap-2 bg-emerald-500/10 text-emerald-400 px-4 py-2 rounded-full border border-emerald-500/20 shadow-sm cursor-pointer hover:bg-emerald-500/20 transition-colors"
              >
                <MessageSquare className="w-4 h-4" />
                <span className="text-sm font-bold">
                  {feedbackQuizzes.length === 1
                    ? "Tienes 1 nuevo comentario"
                    : `Tienes ${feedbackQuizzes.length} nuevos comentarios`}
                </span>
              </div>
            )}

            {/* Math Tip Indicator */}
            {mathTipData && !mathTipData.claimed && (
              <motion.div
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                whileHover={{ scale: 1.05 }}
                className="flex items-center gap-2 bg-amber-500/10 text-amber-400 px-4 py-2 rounded-full border border-amber-500/20 shadow-[0_0_15px_rgba(245,158,11,0.2)] cursor-pointer hover:bg-amber-500/20 transition-all group"
                onClick={() => {
                   const element = document.getElementById('math-tip-card');
                   if (element) element.scrollIntoView({ behavior: 'smooth', block: 'center' });
                }}
              >
                <div className="relative">
                  <Lightbulb className="w-4 h-4 text-amber-400" />
                  <span className="absolute -top-1 -right-1 w-2 h-2 bg-amber-400 rounded-full animate-ping" />
                </div>
                <span className="text-sm font-bold">
                  ¡Chispazo disponible!
                </span>
                <Sparkles className="w-3 h-3 text-amber-300 group-hover:rotate-12 transition-transform" />
              </motion.div>
            )}
          </div>
        </div>

        {/* Stars Navigation & Roadmap */}
        <div className="mb-8 space-y-4">
          {/* Stars Navigation */}
          {/* Mobile Motivational Hint */}
          <div className="flex md:hidden justify-center pointer-events-none">
            <motion.div
              animate={{ scale: [1, 1.05, 1], opacity: [0.8, 1, 0.8] }}
              transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
              className="bg-gradient-to-r from-blue-600/20 to-yellow-600/20 border border-white/10 px-4 py-1.5 rounded-full flex items-center gap-2 backdrop-blur-sm"
            >
              <Sparkles className="w-3.5 h-3.5 text-yellow-400" />
              <span className="text-[10px] font-bold text-slate-300 uppercase tracking-wider">¡Usa el mapa y el repasito diario!</span>
            </motion.div>
          </div>

          <div className="flex items-center justify-center gap-x-3 gap-y-6 md:gap-x-4 md:gap-y-6 py-4 flex-wrap relative">
            {starEntries.map((entry, index) => {
              const isLast = index === starEntries.length - 1;

              return (
                <CategoryStarItem
                  key={entry.key}
                  category={entry.category}
                  grade={entry.grade}
                  displayName={entry.displayName}
                  quizzes={quizzes || []}
                  completedQuizzes={completedQuizzes}
                  currentUser={currentUser}
                  onSelectAwards={(cat, gradeKey) => {
                    setSelectedAwardsCategory(cat);
                    setSelectedAwardsGrade(gradeKey);
                  }}
                  isLast={isLast}
                  isOrganizing={isOrganizingStars}
                  canMoveLeft={index > 0}
                  canMoveRight={index < starEntries.length - 1}
                  onMoveLeft={() => moveStarByOffset(index, -1)}
                  onMoveRight={() => moveStarByOffset(index, 1)}
                  onDragStartItem={() => setDraggedStarKey(entry.key)}
                  onDragOverItem={(e) => {
                    e.preventDefault();
                    if (dragOverStarKey !== entry.key) setDragOverStarKey(entry.key);
                  }}
                  onDropItem={() => {
                    if (draggedStarKey !== null) {
                      moveStarByKeys(draggedStarKey, entry.key);
                    }
                    setDraggedStarKey(null);
                    setDragOverStarKey(null);
                  }}
                  isDragTarget={isOrganizingStars && dragOverStarKey === entry.key && draggedStarKey !== entry.key}
                />
              );
            })}
          </div>

          {(starEntries.length > 1 || (currentUser?.role === "student" || currentUser?.role === "user")) && (
            <div className="flex flex-wrap items-center justify-center gap-2">
              {starEntries.length > 1 && (!isOrganizingStars ? (
                <button
                  type="button"
                  onClick={() => setIsOrganizingStars(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold bg-slate-900/60 hover:bg-slate-800 text-slate-400 hover:text-slate-200 border border-white/10 transition-colors"
                >
                  <SlidersHorizontal className="w-3 h-3" />
                  Organizar materias
                </button>
              ) : (
                <div className="flex flex-wrap items-center justify-center gap-2 bg-slate-900/80 border border-blue-500/30 px-3 py-1.5 rounded-2xl sm:rounded-full">
                  <span className="text-[11px] text-slate-300 font-medium px-1">
                    Usa ← → o arrastra para ordenar
                  </span>
                  {Array.isArray((currentUser as any)?.tourStatus?.categoryOrder) && (
                    <button
                      type="button"
                      onClick={() => saveCategoryOrder(null)}
                      className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-800 hover:bg-slate-700 text-slate-300 border border-white/10 transition-colors"
                    >
                      <RotateCcw className="w-3 h-3" />
                      Por defecto
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setIsOrganizingStars(false);
                      setDraggedStarKey(null);
                      setDragOverStarKey(null);
                    }}
                    className="inline-flex items-center gap-1 px-3 py-0.5 rounded-full text-[11px] font-bold bg-emerald-600 hover:bg-emerald-500 text-white transition-colors"
                  >
                    <Check className="w-3 h-3" />
                    Listo
                  </button>
                </div>
              ))}

              {!isOrganizingStars && (currentUser?.role === "student" || currentUser?.role === "user") && (
                <button
                  type="button"
                  onClick={() => setIsJoinClassOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold bg-cyan-950/50 hover:bg-cyan-900/60 text-cyan-300 hover:text-cyan-200 border border-cyan-500/30 transition-colors"
                >
                  <Users className="w-3 h-3" />
                  Unirme a una clase
                </button>
              )}
            </div>
          )}
        </div>




        {/* Main Layout: 2 Columns (Content | Sidebar) */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
          {/* Left Column */}
          <div className="lg:col-span-2 space-y-6">
            {/* 1. Pending Activities (Top) */}
            <div id="tour-pending" className={cn("rounded-3xl bg-slate-900/50 backdrop-blur-sm p-5 flex flex-col relative overflow-hidden transition-all", pendingQuizzes.length > 0 ? "border border-yellow-500/25 h-[280px]" : "border border-emerald-500/15")}>
              <div className="absolute top-0 right-0 w-32 h-32 bg-yellow-500/5 rounded-full blur-3xl -z-10" />
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold text-lg text-yellow-500 flex items-center gap-2">
                  <PlayCircle className="w-5 h-5" /> Actividades Pendientes ({pendingQuizzes.length})
                </h3>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-emerald-400 hover:text-emerald-300 hover:bg-emerald-500/10 text-xs"
                  onClick={() => setShowPendingDialog(true)}
                >
                  Ver todo
                </Button>
              </div>
              <ScrollArea className="flex-1 min-h-0 -mr-3 pr-3">
                <div className="space-y-2">
                  {pendingQuizzes.length > 0 ? (
                    pendingQuizzes.map((quiz) => (
                      <div key={quiz.id} className="group flex flex-col sm:flex-row sm:items-center gap-3 p-3 rounded-xl bg-slate-800/40 border border-white/5 transition-all hover:bg-slate-800/60 hover:border-yellow-500/30 hover:shadow-[0_0_15px_-3px_rgba(234,179,8,0.15)]">
                        <div className="flex items-center gap-3 w-full sm:w-auto">
                          <div className="h-10 w-10 rounded-full bg-yellow-500/20 flex items-center justify-center shrink-0">
                            <PlayCircle className="h-5 w-5 text-yellow-500" />
                          </div>
                          <div className="flex-1 min-w-0 sm:hidden">
                            <h4 className="font-semibold text-sm text-slate-200 line-clamp-2">{quiz.title}</h4>
                            <div className="flex items-center gap-2">
                              <p className="text-xs text-slate-500 truncate">{quiz.difficulty}</p>
                              {quiz.responseMode === 'direct_input' ? (
                                <Badge variant="outline" className="text-[10px] bg-blue-500/10 text-blue-400 border-blue-500/20 px-1.5 h-4 flex items-center gap-1">
                                  <Brain className="w-2.5 h-2.5" /> IA
                                </Badge>
                              ) : (
                                <Badge variant="outline" className="text-[10px] bg-slate-800 text-slate-400 border-slate-700 px-1.5 h-4 flex items-center gap-1">
                                  <ListChecks className="w-2.5 h-2.5" /> Normal
                                </Badge>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex-1 min-w-0 hidden sm:block">
                          <h4 className="font-semibold text-sm text-slate-200">{quiz.title}</h4>
                          <div className="flex items-center gap-2">
                            <p className="text-xs text-slate-500 truncate">{quiz.difficulty}</p>
                            {quiz.responseMode === 'direct_input' ? (
                              <Badge variant="outline" className="text-[10px] bg-blue-500/10 text-blue-400 border-blue-500/20 px-1.5 h-4 flex items-center gap-1">
                                <Brain className="w-2.5 h-2.5" /> IA
                              </Badge>
                            ) : (
                              <Badge variant="outline" className="text-[10px] bg-slate-800 text-slate-400 border-slate-700 px-1.5 h-4 flex items-center gap-1">
                                <ListChecks className="w-2.5 h-2.5" /> Normal
                              </Badge>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center justify-between w-full sm:w-auto gap-2 mt-2 sm:mt-0 pl-12 sm:pl-0">
                          {(quiz.completedQuestions || 0) > 0 && (
                            <span className="text-xs font-medium text-yellow-500/80 mr-auto sm:mr-2">
                              Progreso: {quiz.completedQuestions}
                            </span>
                          )}
                          <div className="flex gap-2 ml-auto">
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 px-2 text-xs bg-transparent border-slate-700 text-slate-400 hover:text-white hover:bg-white/10"
                              onClick={(e) => handleMiniStart(e, quiz.id!)}
                            >
                              Mini
                            </Button>
                            <Button
                              size="sm"
                              className="h-7 px-3 text-xs bg-yellow-600 hover:bg-yellow-700 text-white border-none shadow-sm"
                              onClick={() => setLocation(`/quiz/${quiz.id}`)}
                            >
                              Normal
                            </Button>
                          </div>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="flex items-center gap-3 py-1 px-1 text-slate-400">
                      <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                      <p className="text-sm">¡Todo al día! No tienes actividades pendientes.</p>
                    </div>
                  )}
                </div>
              </ScrollArea>
            </div>

            {/* 2. Recent Activity */}
            <div className="rounded-3xl bg-slate-900/60 border border-white/5 shadow-2xl p-5 max-h-[300px] flex flex-col relative overflow-hidden group">
              <div className="absolute top-0 right-0 w-40 h-40 bg-white/5 rounded-full blur-3xl -z-10 transition-all duration-700" />

              <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold text-lg text-emerald-100 flex items-center gap-2">
                  <ListChecks className="w-5 h-5 text-emerald-400" /> <span className="text-slate-100">Actividad Reciente</span>
                </h3>
                <Link href="/history">
                  <Button variant="ghost" size="sm" className="text-emerald-400 hover:text-emerald-300 hover:bg-emerald-500/10">
                    Ver todo
                  </Button>
                </Link>
              </div>

              <ScrollArea className="flex-1 min-h-0 -mr-3 pr-3">
                <div className="space-y-2">
                  {uniqueCompletedQuizzes.length > 0 ? (
                    uniqueCompletedQuizzes.slice(0, 5).map((quiz) => (
                      <ActivityItem key={quiz.id} quiz={quiz} onClick={handleSelectQuiz} />
                    ))
                  ) : (
                    <div className="h-full flex flex-col items-center justify-center text-center p-4 text-slate-500">
                      <ClipboardList className="w-12 h-12 mb-2 opacity-20" />
                      <p className="text-sm">Aún no has completado cuestionarios</p>
                      <Link href="/training">
                        <Button variant="link" className="text-emerald-400 mt-2">Comenzar ahora</Button>
                      </Link>
                    </div>
                  )}
                </div>
              </ScrollArea>
            </div>

            {/* 3. Materias Disponibles (Original compact height + scroll) */}
            <div id="tour-quiz-list" className="relative rounded-3xl bg-slate-900/50 border border-rose-500/20 backdrop-blur-sm shadow-lg shadow-rose-900/20 p-5 h-[320px] flex flex-col overflow-hidden">
              {/* Light from behind effect */}
              <div className="absolute -top-10 -right-10 w-60 h-60 bg-rose-600/20 rounded-full blur-[80px] -z-10 opacity-60" />
              <div className="absolute bottom-0 left-0 w-40 h-40 bg-orange-500/10 rounded-full blur-[60px] -z-10" />

              <div className="flex items-center justify-between mb-4 relative z-10">
                <h3 className="font-bold text-lg text-transparent bg-clip-text bg-gradient-to-r from-rose-400 to-orange-400 flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-rose-400" /> Tus Materias
                </h3>
              </div>

              {activeRecommendation && (() => {
                const recCat = sortedCategories.find(c => c.id === activeRecommendation.categoryId);
                return (
                  <div className="mb-3 p-3 rounded-xl bg-gradient-to-r from-purple-900/40 to-blue-900/30 border border-purple-500/30 flex items-start justify-between gap-2 relative z-10">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-purple-200 flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                        Recomendación de tu diagnóstico
                      </p>
                      <p className="text-[11px] text-slate-300 mt-0.5 leading-snug">
                        {recCat
                          ? <>Preparamos tu ruta sugerida en <strong>{recCat.name}</strong> según tus resultados.</>
                          : "Guardamos el análisis de tu diagnóstico para guiar tu estudio."}
                      </p>
                      {recCat && (
                        <button
                          type="button"
                          onClick={() => handleCategorySelect(recCat)}
                          className="text-[11px] font-semibold text-purple-300 hover:text-white underline mt-1"
                        >
                          Ver temas recomendados →
                        </button>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={dismissRecommendation}
                      aria-label="Cerrar recomendación"
                      className="text-slate-400 hover:text-white p-0.5 shrink-0"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })()}

              <ScrollArea className="flex-1 min-h-0 -mr-3 pr-3">
                <div className="space-y-3">
                  {sortedCategories.map((category) => {
                    const isRecommended = !!(activeRecommendation && activeRecommendation.categoryId === category.id);
                    const recommendationData: any = isRecommended ? activeRecommendation : {};

                    return (
                      <div
                        key={category.id}
                        id={`category-card-${category.id}`}
                        onClick={() => handleCategorySelect(category)}
                        className={`group relative overflow-hidden rounded-xl border transition-all duration-300 cursor-pointer max-w-full ${isRecommended
                          ? "bg-purple-900/10 border-purple-500/30 hover:border-purple-500/50"
                          : "bg-slate-800/40 border-white/5 hover:bg-slate-800/60 hover:border-rose-500/30 hover:shadow-[0_0_15px_-3px_rgba(244,63,94,0.15)]"
                          }`}
                      >
                        <div className="flex flex-col md:flex-row md:items-center p-3 gap-3">
                          {/* Top row for Mobile (Icon, Title, Mapa Button) / Left for Desktop */}
                          <div className="flex items-center justify-between md:justify-start gap-2 md:gap-4 flex-1 min-w-0">
                            <div className="flex items-center gap-2 md:gap-4 min-w-0 flex-1">
                              <div className={`h-10 w-10 md:h-12 md:w-12 rounded-xl flex items-center justify-center shadow-lg shrink-0 transition-transform group-hover:scale-105 ${isRecommended ? "bg-purple-500/20 text-purple-400" : "bg-rose-500/10 text-rose-400"}`}>
                                <BookOpen className="h-6 w-6" />
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <h4 className={`font-bold text-sm sm:text-base truncate ${isRecommended ? "text-purple-200" : "text-slate-200 group-hover:text-rose-200"}`}>
                                    {category.name}
                                  </h4>
                                  {(() => {
                                    const numericGrades = getNumericAssignedGrades(category.id, (category as any).assignedGrades);
                                    if (numericGrades.length === 0) return null;
                                    return (
                                      <div className="flex items-center gap-1 flex-wrap" onClick={(e) => e.stopPropagation()}>
                                        {numericGrades.map((g: string) => (
                                          <Link key={g} href={`/category/${category.id}?view=roadmap&grade=${g}`}>
                                            <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-cyan-500/15 text-cyan-300 border border-cyan-500/35 hover:bg-cyan-500/30 hover:text-white transition-colors cursor-pointer">
                                              {g}°
                                            </span>
                                          </Link>
                                        ))}
                                      </div>
                                    );
                                  })()}
                                </div>
                                {isRecommended && (
                                  <p className="text-xs text-purple-400 font-medium flex items-center gap-1 animate-pulse">
                                    <Sparkles className="w-3 h-3" /> Recomendado para ti
                                  </p>
                                )}
                              </div>
                            </div>

                            {/* Map Button moved to Top Right on Mobile only as it's smaller */}
                            {(() => {
                              const hasFull = hasFullMapAssigned(category.id, (category as any).assignedGrades);
                              const numericGrades = getNumericAssignedGrades(category.id, (category as any).assignedGrades);
                              const href = hasFull || numericGrades.length === 0
                                ? `/category/${category.id}?view=roadmap`
                                : `/category/${category.id}?view=roadmap&grade=${numericGrades[0]}`;
                              const btnLabel = hasFull || numericGrades.length === 0 ? "Mapa" : `Mapa ${numericGrades[0]}°`;
                              return (
                                <div className="md:hidden shrink-0" onClick={(e) => e.stopPropagation()}>
                                  <Link href={href}>
                                    <motion.div
                                      animate={{ scale: [1, 1.05, 1] }}
                                      transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}
                                    >
                                      <Button
                                        size="sm"
                                        variant="ghost"
                                        className="h-8 px-3 text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/40 hover:bg-emerald-500 hover:text-slate-900 hover:shadow-[0_0_20px_rgba(16,185,129,0.5)] transition-all duration-300 whitespace-nowrap"
                                      >
                                        <MapIcon className="w-3.5 h-3.5 mr-1" />
                                        {btnLabel}
                                      </Button>
                                    </motion.div>
                                  </Link>
                                </div>
                              );
                            })()}
                          </div>

                          {/* Action Buttons row (Entrenar, Videos, Temas) */}
                          <div className="flex flex-wrap md:flex-nowrap items-center gap-2 mt-1 md:mt-0 max-w-full" onClick={(e) => e.stopPropagation()}>
                            {(() => {
                              const categoryResult = chiquiResults?.find(r => r.categoryId === category.id);
                              const lastScore = categoryResult?.lastScore;
                              const lastDate = categoryResult?.lastDate;
                              const isDoneToday = lastDate ? new Date(lastDate).toDateString() === new Date().toDateString() : false;

                              return (
                                <div className="flex items-center group/repasito relative">
                                  {/* Motivational Nudge for Repasito (Integrated) */}
                                  {!isDoneToday && (
                                    <div className="absolute -top-10 left-1/2 -translate-x-1/2 flex flex-col items-center pointer-events-none z-20 w-max">
                                      <motion.div
                                        initial={{ opacity: 0, scale: 0.8, y: 5 }}
                                        animate={{
                                          opacity: 1,
                                          scale: 1,
                                          y: [0, -5, 0]
                                        }}
                                        transition={{
                                          opacity: { duration: 0.3 },
                                          y: { repeat: Infinity, duration: 2, ease: "easeInOut" }
                                        }}
                                        className="bg-yellow-500 text-slate-900 text-[10px] font-black px-2.5 py-1 rounded-lg shadow-[0_0_15px_rgba(234,179,8,0.4)] border border-yellow-400 whitespace-nowrap uppercase tracking-tight flex items-center gap-1"
                                      >
                                        <Zap className="w-3 h-3 fill-current" /> ¡Mejora cada día!
                                      </motion.div>
                                      <svg width="12" height="8" viewBox="0 0 12 8" className="text-yellow-500 fill-current -mt-0.5 filter drop-shadow-sm">
                                        <path d="M 0 0 L 6 8 L 12 0 Z" />
                                      </svg>
                                    </div>
                                  )}
                                  <TooltipProvider>
                                    <Tooltip>
                                      <TooltipTrigger asChild>
                                        <motion.button
                                          initial={false}
                                          animate={!isDoneToday ? {
                                            scale: [1, 1.1, 1],
                                            filter: ["drop-shadow(0 0 0px rgba(234,179,8,0))", "drop-shadow(0 0 8px rgba(234,179,8,0.5))", "drop-shadow(0 0 0px rgba(234,179,8,0))"]
                                          } : {}}
                                          transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            const scoreNum = lastScore !== undefined ? lastScore : 0;
                                            setSelectedQuiz({
                                              title: `Repasito de ${category.name}`,
                                              completedAt: isDoneToday ? lastDate : undefined,
                                              score: isDoneToday ? scoreNum : undefined,
                                              isChiqui: true,
                                              categoryId: category.id
                                            });
                                          }}
                                          className={cn(
                                            "flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all border text-xs font-bold whitespace-nowrap",
                                            isDoneToday
                                              ? "bg-slate-800/80 text-emerald-400 border-emerald-500/20 hover:bg-slate-700"
                                              : "bg-yellow-500/10 text-yellow-500 border-yellow-500/40 hover:bg-yellow-500 hover:text-slate-900"
                                          )}
                                        >
                                          <Zap className={cn("w-3.5 h-3.5", !isDoneToday && "fill-current animate-pulse")} />
                                          <span>Repasito</span>
                                          {isDoneToday && lastScore !== undefined && (
                                            <span className="ml-1 text-[10px] opacity-70">({lastScore}/5)</span>
                                          )}
                                        </motion.button>
                                      </TooltipTrigger>
                                      <TooltipContent className="bg-slate-900 border-slate-800 text-white font-medium p-3 rounded-xl shadow-2xl z-50">
                                        <div className="space-y-1">
                                          <p className="font-bold text-yellow-400 flex items-center gap-1">
                                            <Zap className="w-3 h-3 fill-current" /> Repasito Diario
                                          </p>
                                          <p className="text-xs text-slate-300 font-normal">5 preguntas de tus temas completados</p>
                                          <p className="text-[10px] text-yellow-400/80 font-medium italic mt-1 underline">Haz clic para ver tu calendario y racha</p>
                                        </div>
                                      </TooltipContent>
                                    </Tooltip>
                                  </TooltipProvider>
                                </div>
                              );
                            })()}

                            {/* Entrenamiento (CTA) - Mobile Visible ONLY */}
                            <div className="md:hidden">
                              <Button
                                size="sm"
                                disabled={loadingTraining}
                                onClick={() => handleTrainingClick(category.id, category.name)}
                                className="h-8 px-4 text-xs font-bold bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white shadow-lg shadow-blue-500/20 border-0 transition-all whitespace-nowrap"
                              >
                                {loadingTraining ? <Loader2 className="w-3.5 h-3.5 animate-spin mr-1.5" /> : <Gamepad2 className="w-3.5 h-3.5 mr-1.5" />}
                                Entrenar
                              </Button>
                            </div>

                            {/* Video */}
                            {cleanYoutubeUrl(category.youtubeLink) && (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  playVideo(category.youtubeLink!, `Videos de ${category.name}`, "Lista de la materia");
                                }}
                                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20 border border-red-500/20 transition-all text-xs font-medium whitespace-nowrap"
                                title={`Ver videos de ${category.name}`}
                              >
                                <Youtube className="w-3.5 h-3.5" />
                                <span className="">Videos</span>
                              </button>
                            )}



                            {/* Mapa - Desktop only in this row */}
                            {(() => {
                              const hasFull = hasFullMapAssigned(category.id, (category as any).assignedGrades);
                              const numericGrades = getNumericAssignedGrades(category.id, (category as any).assignedGrades);
                              const href = hasFull || numericGrades.length === 0
                                ? `/category/${category.id}?view=roadmap`
                                : `/category/${category.id}?view=roadmap&grade=${numericGrades[0]}`;
                              const btnLabel = hasFull || numericGrades.length === 0 ? "Mapa" : `Mapa ${numericGrades[0]}°`;
                              return (
                                <div className="hidden md:block">
                                  <Link href={href}>
                                    <motion.div
                                      animate={{ scale: [1, 1.05, 1] }}
                                      transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}
                                    >
                                      <Button
                                        size="sm"
                                        variant="ghost"
                                        className="h-8 px-3 text-xs font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/40 hover:bg-emerald-500 hover:text-slate-900 hover:shadow-[0_0_20px_rgba(16,185,129,0.5)] transition-all duration-300 whitespace-nowrap"
                                      >
                                        <MapIcon className="w-3.5 h-3.5 mr-1.5" />
                                        {btnLabel}
                                      </Button>
                                    </motion.div>
                                  </Link>
                                </div>
                              );
                            })()}

                            {/* Entrenamiento (CTA) - Desktop only in this row */}
                            <div className="hidden md:block">
                              <Button
                                size="sm"
                                disabled={loadingTraining}
                                onClick={() => handleTrainingClick(category.id, category.name)}
                                className="h-8 px-4 text-xs font-bold bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white shadow-lg shadow-blue-500/20 border-0 transition-all whitespace-nowrap"
                              >
                                {loadingTraining ? <Loader2 className="w-4 h-4 animate-spin mr-1.5" /> : <Gamepad2 className="w-4 h-4 mr-1.5" />}
                                Entrenar
                              </Button>
                            </div>
                          </div>
                        </div>

                        {/* Recommendation Detail Overlay (Optional: only if space permits or kept minimal) 
                            User said "deja el resto intacto", so I should try to preserve the diagnosis info if possible. 
                            In the previous grid, it was a side panel. Here, it could be an expanded row.
                        */}
                        {isRecommended && recommendationData?.diagnosis && (
                          <div className="px-4 pb-4 pt-1 flex flex-wrap gap-2 animate-in fade-in slide-in-from-top-2">
                            <div className="text-xs text-purple-300/70 font-medium mr-2">Foco:</div>
                            {Array.isArray(recommendationData.diagnosis) && recommendationData.diagnosis.slice(0, 3).map((item: any, idx: number) => (
                              item.status === 'danger' && (
                                <span key={idx} className="inline-flex items-center gap-1 bg-red-500/10 border border-red-500/20 px-2 py-0.5 rounded text-[10px] text-red-200">
                                  <XCircle className="w-2.5 h-2.5" /> {item.topic}
                                </span>
                              )
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </ScrollArea>
            </div>
          </div>

          {/* Right Column: Sidebar */}
          <div className="flex flex-col gap-4 h-full">
            {/* Recommended Video Card (4-tier smart priority, lazy thumbnail facade) */}
            <div className="shrink-0">
              <RecommendedVideoCard userId={currentUser?.id} />
            </div>

            {/* Math Tip Card */}
            <div id="math-tip-card" className="shrink-0">
              <MathTipCard userId={currentUser?.id || 0} />
            </div>

            {/* Progress Card - stretches flush with bottom of Tus Materias */}
            <div id="tour-stats" className="flex-1 min-h-[260px] flex flex-col">
              <StatCard
                title="Progreso General"
                value={`${progressPercentage.toFixed(0)}%`}
                subtitle="Completado"
                icon={Trophy}
                colorClass="bg-gradient-to-br from-indigo-600 to-purple-700 text-white shadow-lg shadow-purple-900/40"
                progress={progressPercentage}
                total={normalQuizzes.length}
                completed={completedQuizzes.length}
                breakdown={categoryBreakdown}
              />
            </div>
          </div>
        </div>

        {/* Bottom Ecosystem Shelf: 4 balanced equal-height cards */}
        <div id="tour-sidebar-extras" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
          <div id="tour-promo-social" onClick={(e) => { e.preventDefault(); setShowSocialDialog(true); }} className="cursor-pointer h-full [&>a]:h-full [&>div]:h-full">
            <PromoBanner
              title="Síguenos en redes"
              subtitle="@alanmath.ias"
              icon={Instagram}
              colorClass="bg-gradient-to-br from-purple-600 to-pink-500 text-white h-full"
              href="#"
              buttonText="Ver redes"
              compact={true}
            />
          </div>

          <div id="tour-promo-ebook" className="h-full [&>a]:h-full [&>div]:h-full">
            <PromoBanner
              title="eBook Exclusivo"
              subtitle="Movimiento Parabólico"
              icon={ShoppingBag}
              colorClass="bg-gradient-to-br from-[#8B4513] to-[#A0522D] text-white shadow-lg shadow-orange-900/40 h-full"
              href="https://alanmatiasvilla1000.hotmart.host/el-fascinante-movimiento-parabolico-guia-practica-de-alanmath-f1416e10-f1d2-49ac-aa29-2e8318b2fea4"
              buttonText="Ver eBook"
              compact={true}
            />
          </div>

          <div id="tour-promo-website" className="h-full [&>a]:h-full [&>div]:h-full">
            <PromoBanner
              title="Sitio Web"
              subtitle="alanmath.com"
              icon={Globe}
              colorClass="bg-gradient-to-br from-blue-600 to-cyan-600 text-white h-full"
              href="https://alanmath.com/"
              buttonText="Visitar"
              compact={true}
            />
          </div>

          <div id="tour-rest-zone" className="rounded-3xl bg-gradient-to-br from-teal-500 to-emerald-600 p-5 text-white shadow-lg shadow-teal-900/40 cursor-pointer hover:scale-[1.02] transition-transform flex flex-col justify-between h-full" onClick={() => setShowRestZone(true)}>
            <div className="flex items-start justify-between mb-2">
              <div className="p-2.5 bg-white/15 rounded-xl backdrop-blur-sm">
                <Gamepad2 className="w-5 h-5 text-white" />
              </div>
              <span className="text-[10px] font-bold uppercase tracking-wider bg-white/15 px-2 py-0.5 rounded-full">Pausa</span>
            </div>
            <div>
              <h3 className="text-base font-bold mb-0.5">Zona de Descanso</h3>
              <p className="text-teal-50/90 text-xs mb-3 leading-snug">
                Juegos y puzzles para recargar energía.
              </p>
              <span className="inline-flex items-center text-xs font-bold group">
                Entrar <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
              </span>
            </div>
          </div>
        </div>

        {/* Quiz Details Dialog */}
        < QuizDetailsDialog
          open={!!selectedQuiz
          }
          onOpenChange={(open) => !open && setSelectedQuiz(null)}
          quiz={selectedQuiz}
        />

        {/* Credits Info Dialog */}
        < Dialog open={showCreditsInfo} onOpenChange={setShowCreditsInfo} >
          <DialogContent className="sm:max-w-md bg-slate-900 border-white/10 text-slate-200">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-yellow-400">
                <Lightbulb className="w-5 h-5" />
                Créditos de Pistas
              </DialogTitle>
              <DialogDescription className="text-slate-400">
                Usa tus créditos para obtener ayuda durante los cuestionarios.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="p-4 rounded-xl bg-white/5 border border-white/10">
                <h4 className="font-semibold text-slate-200 mb-2 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-green-400" /> ¿Cómo obtener más?
                </h4>
                <ul className="space-y-2 text-sm text-slate-400 ml-6 list-disc">
                  <li>Completa un cuestionario: <span className="text-yellow-400 font-bold">+1 crédito</span></li>
                  <li>Mira un video explicativo: <span className="text-yellow-400 font-bold">+2 créditos</span></li>
                </ul>
              </div>
              <div className="p-4 rounded-xl bg-white/5 border border-white/10">
                <h4 className="font-semibold text-slate-200 mb-2 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-yellow-400" /> Costo de pistas
                </h4>
                <p className="text-sm text-slate-400">
                  Cada pista que solicites durante un cuestionario consumirá <span className="text-yellow-400 font-bold">1 crédito</span>.
                </p>
              </div>
            </div>
            <DialogFooter>
              <Button onClick={() => setShowCreditsInfo(false)} className="bg-slate-800 hover:bg-slate-700 text-white">
                Entendido
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog >

        {/* Pending Activities Dialog */}
        < Dialog open={showPendingDialog} onOpenChange={setShowPendingDialog} >
          <DialogContent className="sm:max-w-lg bg-slate-900 border-white/10 text-slate-200" onOpenAutoFocus={(e) => e.preventDefault()} tabIndex={-1}>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-yellow-500">
                <PlayCircle className="w-6 h-6" />
                Actividades Pendientes ({pendingQuizzes.length})
              </DialogTitle>
              <DialogDescription className="text-slate-400">
                Aquí tienes la lista completa de cuestionarios que aún no has completado.
              </DialogDescription>
            </DialogHeader>

            <div className="relative px-4 pb-2">
              <Search className="absolute left-7 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
              <Input
                placeholder="Buscar cuestionario..."
                value={pendingSearchQuery}
                onChange={(e) => setPendingSearchQuery(e.target.value)}
                className="pl-9 bg-slate-950/50 border-slate-800 text-slate-200 placeholder:text-slate-600 focus:ring-yellow-500/50"
              />
            </div>

            <ScrollArea className="max-h-[60vh] pr-4">
              <div className="space-y-3 py-2">
                {filteredPendingQuizzes.length > 0 ? (
                  filteredPendingQuizzes.map((quiz) => (
                    <div key={quiz.id} className="group flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-xl bg-slate-800/40 border border-white/5 transition-all hover:bg-slate-800/60 hover:border-yellow-500/30 hover:shadow-[0_0_15px_-3px_rgba(234,179,8,0.15)]">
                      <div className="flex items-center gap-3 w-full sm:w-auto">
                        <div className="h-10 w-10 rounded-full bg-yellow-500/20 flex items-center justify-center shrink-0 shadow-sm">
                          <PlayCircle className="h-5 w-5 text-yellow-500" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h4 className="font-semibold text-sm text-slate-200">{quiz.title}</h4>
                          <div className="flex items-center gap-2">
                            <p className="text-xs text-slate-500">{quiz.difficulty}</p>
                            {quiz.responseMode === 'direct_input' ? (
                              <Badge variant="outline" className="text-[10px] bg-blue-500/10 text-blue-400 border-blue-500/20 px-1.5 h-4 flex items-center gap-1">
                                <Brain className="w-2.5 h-2.5" /> IA
                              </Badge>
                            ) : (
                              <Badge variant="outline" className="text-[10px] bg-slate-800 text-slate-400 border-slate-700 px-1.5 h-4 flex items-center gap-1">
                                <ListChecks className="w-2.5 h-2.5" /> Normal
                              </Badge>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center justify-between sm:justify-end w-full sm:w-auto gap-2 border-t border-white/5 pt-2 sm:pt-0 sm:border-none">
                        {(quiz.completedQuestions || 0) > 0 && (
                          <span className="text-xs font-medium text-yellow-500/80 mr-auto sm:mr-2">
                            Progreso: {quiz.completedQuestions}
                          </span>
                        )}
                        <div className="flex gap-2 ml-auto">
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-7 px-2 text-xs bg-transparent border-slate-700 text-slate-400 hover:text-white hover:bg-white/10"
                            onClick={(e) => handleMiniStart(e, quiz.id!)}
                          >
                            Mini
                          </Button>
                          <Button
                            size="sm"
                            className="h-7 px-3 text-xs bg-yellow-600 hover:bg-yellow-700 text-white border-none shadow-sm"
                            onClick={() => setLocation(`/quiz/${quiz.id}`)}
                          >
                            Normal
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="flex flex-col items-center justify-center text-center p-8 text-slate-500">
                    <CheckCircle2 className="w-16 h-16 mb-4 opacity-20 text-green-500" />
                    <p className="text-lg font-medium text-slate-400">¡Todo al día!</p>
                    <p className="text-sm">No tienes actividades pendientes por ahora.</p>
                  </div>
                )}
              </div>
            </ScrollArea>

            <div className="flex justify-end">
              <Button variant="outline" onClick={() => setShowPendingDialog(false)} className="bg-slate-800 hover:bg-slate-700 text-white border-slate-600 hover:border-slate-500">Cerrar</Button>
            </div>
          </DialogContent>
        </Dialog >

        {/* Mini Quiz Confirmation Dialog */}
        < Dialog open={!!miniQuizId} onOpenChange={(open) => !open && setMiniQuizId(null)}>
          <DialogContent className="bg-slate-900 border-white/10 text-slate-200">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-yellow-500">
                <AlertTriangle className="h-5 w-5" />
                Confirmar Modo Mini
              </DialogTitle>
              <DialogDescription className="space-y-4 pt-4 text-slate-300">
                <p>
                  Esta versión tiene <strong>menos preguntas</strong> y es útil si ya conoces el tema y solo quieres repasar, o si no tienes tiempo para realizar el cuestionario completo.
                </p>
                <div className="bg-yellow-500/10 p-4 rounded-xl border border-yellow-500/20 text-yellow-200 text-sm">
                  <p className="font-semibold mb-2">⚠️ Ten en cuenta:</p>
                  <ul className="list-disc list-inside space-y-1 text-yellow-200/80">
                    <li>Es una versión reducida (50% de preguntas).</li>
                    <li>Otorga un máximo de <strong>2 créditos</strong>.</li>
                  </ul>
                </div>
                <p className="text-sm text-slate-400">
                  Te aconsejamos realizar la versión completa siempre que sea posible para asegurar un mejor aprendizaje.
                </p>
                <p className="font-medium text-white pt-2">¿Deseas continuar con la versión mini?</p>
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button onClick={() => setMiniQuizId(null)} className="bg-slate-800 text-slate-200 hover:bg-slate-700 hover:text-white border border-slate-700">Cancelar</Button>
              <Button onClick={confirmMiniStart} className="bg-yellow-600 hover:bg-yellow-700 text-white">Comenzar Mini Quiz</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog >




        {/* Credits Info Dialog */}
        < Dialog open={showCreditsInfo} onOpenChange={setShowCreditsInfo} >
          <DialogContent className="sm:max-w-lg bg-slate-900 border-white/10 text-slate-200">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-blue-400 text-xl">
                <Lightbulb className="h-6 w-6" />
                Créditos de Pistas
              </DialogTitle>
              <DialogDescription className="text-slate-400">
                Descubre cómo funcionan los créditos en AlanMath.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-6 py-2">
              {/* Section 1: Utility */}
              <div className="p-4 rounded-xl bg-blue-500/10 border border-blue-500/20">
                <h4 className="font-bold text-blue-300 mb-2 flex items-center gap-2">
                  <HelpCircle className="w-4 h-4" /> ¿Para qué sirven?
                </h4>
                <p className="text-sm text-slate-300 mb-2">
                  Los créditos te permiten solicitar pistas cuando estés atascado en una pregunta difícil.
                </p>
                <p className="text-xs text-blue-200/80 italic">
                  *Hay dos tipos de pistas, la Pista Regular te cuesta 1 Crédito, la Súper Pista te cuesta 2 Créditos.
                </p>
              </div>

              {/* Section 2: How to earn */}
              <div>
                <h4 className="font-bold text-slate-200 mb-3">¿Cómo conseguir Créditos?</h4>
                <ul className="space-y-3 text-sm text-slate-300">
                  <li className="flex gap-3">
                    <CheckCircle2 className="w-5 h-5 text-green-400 shrink-0 mt-0.5" />
                    <span>
                      <strong className="text-white">Cuestionarios Largos:</strong> ¡Tu esfuerzo tiene recompensa! Obtén 1 crédito si sacas entre 7 y 8, 2 créditos entre 8 y 9, ¡y 3 créditos si logras más de 9!
                    </span>
                  </li>
                  <li className="flex gap-3">
                    <CheckCircle2 className="w-5 h-5 text-green-400 shrink-0 mt-0.5" />
                    <span>
                      <strong className="text-white">Mini Cuestionarios:</strong> Si obtienes más de 8 puntos, te llevas 2 créditos.
                    </span>
                  </li>
                  <li className="flex gap-3">
                    <CheckCircle2 className="w-5 h-5 text-green-400 shrink-0 mt-0.5" />
                    <span>
                      <strong className="text-white">Tareas Completas:</strong> Terminar todas tus actividades pendientes te da 5 créditos.
                    </span>
                  </li>
                  <li className="flex gap-3">
                    <CheckCircle2 className="w-5 h-5 text-green-400 shrink-0 mt-0.5" />
                    <span>
                      <strong className="text-white">Ver Videos:</strong> ¡Aprende y gana! Obtén 3 créditos por ver un video explicativo completo.
                    </span>
                  </li>
                </ul>
              </div>

              {/* Footer Note */}
              <div className="pt-4 border-t border-white/10">
                <p className="text-xs text-slate-400 text-center">
                  Contacta al equipo AlanMath para que además puedas intercambiar Créditos por clases en vivo.
                </p>
              </div>
            </div>

            <DialogFooter>
              <Button onClick={() => setShowCreditsInfo(false)} className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold">
                ¡Entendido!
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog >

        {/* Category Details Dialog (TEMAS) */}
        < Dialog open={!!selectedCategoryForDetails} onOpenChange={(open) => {
          if (!open) {
            handleCategorySelect(null);
          }
        }}>
          <DialogContent className="sm:max-w-3xl max-h-[85vh] flex flex-col bg-slate-900 border-white/10 text-slate-200 overflow-hidden" onOpenAutoFocus={(e) => e.preventDefault()} tabIndex={-1}>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-xl text-blue-400">
                {selectedSubcategory ? (
                  <Button variant="ghost" size="sm" className="p-0 h-auto hover:bg-transparent text-blue-400 hover:text-blue-300 mr-2" onClick={() => handleSubcategorySelect(null)}>
                    <ArrowLeft className="h-5 w-5" />
                  </Button>
                ) : (
                  <ListChecks className="h-6 w-6" />
                )}
                {selectedSubcategory ? selectedSubcategory.name : `Temas de ${selectedCategoryForDetails?.name}`}
              </DialogTitle>
              <DialogDescription className="text-slate-400">
                {selectedSubcategory
                  ? "Selecciona un cuestionario para comenzar."
                  : "Selecciona un tema para ver los cuestionarios disponibles."}
              </DialogDescription>
            </DialogHeader>

            {!selectedSubcategory && (
              <div className="space-y-4">


                <div className="relative my-2">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                  <Input
                    placeholder="Buscar tema o cuestionario..."
                    value={categorySearchQuery}
                    onChange={(e) => setCategorySearchQuery(e.target.value)}
                    className="pl-9 bg-slate-950/50 border-slate-800 text-slate-200 placeholder:text-slate-600 focus:ring-blue-500/50"
                  />
                </div>
              </div>
            )}

            <div className="flex-1 overflow-y-auto min-h-0 pr-2 -mr-2">
              {loadingCategoryQuizzes || loadingSubcategories ? (
                <div className="flex justify-center py-8">
                  <Spinner className="h-8 w-8 text-blue-500" />
                </div>
              ) : selectedSubcategory ? (
                // VIEW: Quizzes for selected subcategory
                <div className="space-y-4 pb-4">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                    <Input
                      placeholder={`Buscar en ${selectedSubcategory.name}...`}
                      value={quizSearchQuery}
                      onChange={(e) => setQuizSearchQuery(e.target.value)}
                      className="pl-9 bg-slate-950/50 border-slate-800 text-slate-200 placeholder:text-slate-600 focus:ring-blue-500/50 h-9 text-sm"
                    />
                  </div>

                  {(() => {
                    const quizzesForSub = categoryQuizzes?.filter(q =>
                      Number(q.subcategoryId) === Number(selectedSubcategory.id) &&
                      q.title.toLowerCase().includes(quizSearchQuery.toLowerCase())
                    ) || [];
                    if (quizzesForSub.length === 0) {
                      return (
                        <div className="text-center py-12 text-slate-500">
                          <Ban className="h-12 w-12 mx-auto mb-3 opacity-20" />
                          <p>No hay cuestionarios en este tema.</p>
                        </div>
                      );
                    }
                    return (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {quizzesForSub.map((quiz) => {
                          const assignedQuiz = quizzes?.find(q => q.id === quiz.id);
                          const isCompleted = assignedQuiz?.status === "completed";
                          return (
                            <div key={quiz.id} className="group flex flex-col gap-3 p-4 rounded-xl bg-slate-800/40 border border-white/5 transition-all hover:bg-slate-800/60 hover:border-blue-500/30 hover:shadow-[0_0_15px_-3px_rgba(59,130,246,0.15)]">
                              <div className="flex items-center justify-between gap-2 md:gap-4">
                                <div className="flex items-center gap-3 md:gap-4 flex-1 min-w-0">
                                  <div className={`h-10 w-10 md:h-12 md:w-12 rounded-full flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform ${isCompleted ? 'bg-green-500/20 text-green-400' : 'bg-blue-500/20 text-blue-400'}`}>
                                    {isCompleted ? <CheckCircle2 className="h-5 w-5" /> : <BookOpen className="h-5 w-5" />}
                                  </div>
                                  <div className="flex flex-col">
                                    <h4 className="font-semibold text-sm text-slate-200 line-clamp-2">{quiz.title}</h4>
                                    <div className="flex items-center gap-2 mt-0.5">
                                      <p className="text-xs text-slate-500 line-clamp-none">{quiz.description}</p>
                                      {assignedQuiz?.responseMode === 'direct_input' ? (
                                        <Badge variant="outline" className="text-[9px] bg-blue-500/10 text-blue-400 border-blue-500/20 px-1 h-3.5 flex items-center gap-1">
                                          <Brain className="w-2 h-2" /> IA
                                        </Badge>
                                      ) : (
                                        <Badge variant="outline" className="text-[9px] bg-slate-800 text-slate-400 border-slate-700 px-1 h-3.5 flex items-center gap-1">
                                          <ListChecks className="w-2 h-2" /> Normal
                                        </Badge>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              </div>

                              <div className="flex flex-wrap items-center justify-between gap-y-2 gap-x-1.5 mt-auto pt-2 border-t border-white/5">
                                <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium uppercase tracking-wider shrink-0 max-w-[100px] sm:max-w-none truncate ${
                                  quiz.difficulty === 'Fácil' || quiz.difficulty?.toUpperCase() === 'BEGINNER' || quiz.difficulty?.toUpperCase() === 'EASY'
                                    ? 'bg-green-500/10 text-green-400 border border-green-500/20'
                                    : quiz.difficulty === 'Medio' || quiz.difficulty?.toUpperCase() === 'INTERMEDIATE' || quiz.difficulty?.toUpperCase() === 'MEDIUM' || quiz.difficulty?.toUpperCase() === 'INTERMEDIATE_LOW'
                                      ? 'bg-yellow-500/10 text-yellow-400 border border-yellow-500/20'
                                      : 'bg-red-500/10 text-red-400 border border-red-500/20'
                                }`}
                                title={quiz.difficulty}
                                >
                                  {quiz.difficulty === 'INTERMEDIATE_HIGH' ? 'Int. Alto' :
                                   quiz.difficulty === 'INTERMEDIATE_LOW' ? 'Int. Bajo' :
                                   quiz.difficulty === 'INTERMEDIATE' ? 'Medio' :
                                   quiz.difficulty === 'BEGINNER' ? 'Fácil' :
                                   quiz.difficulty === 'ADVANCED' ? 'Avanzado' :
                                   quiz.difficulty}
                                </span>

                                <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 ml-auto">
                                  {!isCompleted && (
                                    <Button
                                      size="sm"
                                      className="h-7 px-2 text-xs bg-slate-700 hover:bg-slate-600 text-white border border-slate-600 shrink-0"
                                      onClick={(e) => handleMiniStart(e, quiz.id)}
                                    >
                                      Mini
                                    </Button>
                                  )}
                                  <Button
                                    size="sm"
                                    className={`h-7 px-2.5 sm:px-3 text-xs font-medium shrink-0 ${isCompleted ? 'bg-green-600 hover:bg-green-700 text-white' : 'bg-blue-600 hover:bg-blue-700 text-white'}`}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      if (isCompleted) {
                                        // Navigate to results
                                        const completedQuiz = completedQuizzes.find(q => q.id === quiz.id);
                                        if (completedQuiz?.progressId) {
                                          setLocation(`/results/${completedQuiz.progressId}`);
                                        }
                                      } else {
                                        // Start quiz
                                        setLocation(`/quiz/${quiz.id}`);
                                      }
                                    }}
                                  >
                                    {isCompleted ? 'Ver Resultados' : 'Comenzar'}
                                  </Button>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    );
                  })()}
                </div>
              ) : (
                // VIEW: List of Subcategories
                <div className="space-y-3 pb-4">
                  {/* Recommendation Alert inside Dialog */}
                  {(() => {
                    if (activeRecommendation) {
                      const parsed = activeRecommendation;
                      {
                        // Verify matches category
                        if (parsed.categoryId === selectedCategoryForDetails?.id && parsed.diagnosis) {
                          return (
                            <div className="bg-gradient-to-r from-purple-900/50 to-blue-900/50 border border-purple-500/30 rounded-xl p-4 mb-4 relative overflow-hidden">
                              <div className="absolute top-0 right-0 p-3 opacity-10">
                                <Sparkles className="w-16 h-16 text-purple-400" />
                              </div>
                              <div className="relative z-10">
                                <h4 className="flex items-center gap-2 text-purple-300 font-bold text-lg mb-2">
                                  <Sparkles className="w-5 h-5" /> Recomendación Personalizada
                                </h4>
                                <p className="text-slate-300 text-sm mb-3">
                                  Basado en tu diagnóstico, te sugerimos enfocar tu estudio en estos temas:
                                </p>

                                {Array.isArray(parsed.diagnosis) && (
                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-4">
                                    {parsed.diagnosis.map((item: any, idx: number) => (
                                      item.status === 'danger' && (
                                        <div key={idx} className="flex items-center gap-2 bg-red-500/10 border border-red-500/20 px-3 py-2 rounded-lg">
                                          <XCircle className="w-4 h-4 text-red-400" />
                                          <span className="text-red-200 text-xs font-semibold">{item.topic}</span>
                                        </div>
                                      )
                                    ))}
                                  </div>
                                )}

                                <div className="flex flex-col sm:flex-row gap-3 items-center mt-2">
                                  <p className="text-xs text-slate-400 italic flex-1">
                                    ¿No sabes por dónde empezar? Pide ayuda a un profe.
                                  </p>
                                  <Button
                                    size="sm"
                                    className="bg-green-600 hover:bg-green-700 text-white border-0 shadow-lg shadow-green-900/20 w-full sm:w-auto"
                                    onClick={() => window.open(`https://wa.me/573208056799?text=${encodeURIComponent('Hola, vi mis recomendaciones de estudio y quisiera ayuda para empezar con mi plan personalizado.')}`, '_blank')}
                                  >
                                    <FaWhatsapp className="mr-2 h-4 w-4" /> Solicitar Guía
                                  </Button>
                                </div>
                              </div>
                            </div>
                          );
                        }
                      }
                    }
                    return null;
                  })()}

                  {(() => {
                    const filteredSubs = categorySubcategories?.filter(sub => {
                      const matchesSub = sub.name.toLowerCase().includes(categorySearchQuery.toLowerCase());
                      const subQuizzes = categoryQuizzes?.filter(q => q.subcategoryId === sub.id) || [];
                      const matchesQuiz = subQuizzes.some(q => q.title.toLowerCase().includes(categorySearchQuery.toLowerCase()));
                      return matchesSub || matchesQuiz;
                    }) || [];

                    if (filteredSubs.length === 0) {
                      return (
                        <div className="text-center py-12 text-slate-500">
                          <Ban className="h-12 w-12 mx-auto mb-3 opacity-20" />
                          <p>No se encontraron temas ni cuestionarios.</p>
                        </div>
                      );
                    }

                    return filteredSubs.map((sub) => {
                      const subQuizzes = categoryQuizzes?.filter(q => q.subcategoryId === sub.id) || [];
                      const completedCount = subQuizzes.filter(q => completedQuizzes.some(cq => cq.id === q.id)).length;
                      const progress = subQuizzes.length > 0 ? (completedCount / subQuizzes.length) * 100 : 0;

                      return (
                        <div
                          key={sub.id}
                          onClick={() => handleSubcategorySelect(sub)}
                          className="group flex items-center justify-between p-4 rounded-xl bg-slate-800/40 border border-white/5 cursor-pointer transition-all hover:bg-slate-800/60 hover:border-blue-500/30 hover:shadow-[0_0_15px_-3px_rgba(59,130,246,0.15)]"
                        >
                          <div className="flex items-center gap-4">
                            <div className="h-12 w-12 rounded-lg bg-blue-500/10 flex items-center justify-center text-blue-400 group-hover:scale-110 transition-transform">
                              <ListChecks className="h-6 w-6" />
                            </div>
                            <div>
                              <h4 className="font-bold text-slate-200 group-hover:text-blue-400 transition-colors">{sub.name}</h4>
                              <p className="text-sm text-slate-500">{subQuizzes.length} cuestionarios</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-4">
                            <div className="text-right hidden sm:block">
                              <span className="text-xs font-medium text-slate-400 block mb-1">Progreso</span>
                              <div className="w-24 h-1.5 bg-slate-700 rounded-full overflow-hidden">
                                <div className="h-full bg-blue-500" style={{ width: `${progress}%` }} />
                              </div>
                            </div>
                            <ChevronRight className="h-5 w-5 text-slate-600 group-hover:text-slate-400" />
                          </div>
                        </div>
                      );
                    });
                  })()}
                </div>
              )}
            </div>
          </DialogContent>
        </Dialog >

        {/* Social Media Dialog */}
        < Dialog open={showSocialDialog} onOpenChange={setShowSocialDialog} >
          <DialogContent className="sm:max-w-md bg-slate-900 border-white/10 text-slate-200">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-pink-500">
                <Instagram className="w-6 h-6" />
                Síguenos en Redes
              </DialogTitle>
              <DialogDescription className="text-slate-400">
                Únete a nuestra comunidad en todas las plataformas.
              </DialogDescription>
            </DialogHeader>
            <div className="grid grid-cols-1 gap-3 py-4">
              <a href="https://www.youtube.com/@AlanMath" target="_blank" rel="noopener noreferrer" className="flex items-center gap-4 p-4 rounded-xl bg-red-500/10 border border-red-500/20 hover:bg-red-500/20 transition-colors group">
                <div className="p-2 bg-red-500/20 rounded-full text-red-500 group-hover:scale-110 transition-transform">
                  <Youtube className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-200">YouTube</h4>
                  <p className="text-xs text-slate-400">Tutoriales y clases completas</p>
                </div>
                <ExternalLink className="w-4 h-4 ml-auto text-slate-500 group-hover:text-white" />
              </a>

              <a href="https://www.instagram.com/alanmath.ias/" target="_blank" rel="noopener noreferrer" className="flex items-center gap-4 p-4 rounded-xl bg-pink-500/10 border border-pink-500/20 hover:bg-pink-500/20 transition-colors group">
                <div className="p-2 bg-pink-500/20 rounded-full text-pink-500 group-hover:scale-110 transition-transform">
                  <Instagram className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-200">Instagram</h4>
                  <p className="text-xs text-slate-400">Tips rápidos y novedades</p>
                </div>
                <ExternalLink className="w-4 h-4 ml-auto text-slate-500 group-hover:text-white" />
              </a>

              <a href="https://www.tiktok.com/@alanmath.ias" target="_blank" rel="noopener noreferrer" className="flex items-center gap-4 p-4 rounded-xl bg-slate-800 border border-white/10 hover:bg-slate-700 transition-colors group">
                <div className="p-2 bg-black/40 rounded-full text-white group-hover:scale-110 transition-transform">
                  <span className="font-bold text-lg">Tk</span>
                </div>
                <div>
                  <h4 className="font-bold text-slate-200">TikTok</h4>
                  <p className="text-xs text-slate-400">Hacks matemáticos virales</p>
                </div>
                <ExternalLink className="w-4 h-4 ml-auto text-slate-500 group-hover:text-white" />
              </a>

              <a href="https://www.facebook.com/people/AlanMathias/61572215860800/?name=xhp_nt_" target="_blank" rel="noopener noreferrer" className="flex items-center gap-4 p-4 rounded-xl bg-blue-600/10 border border-blue-600/20 hover:bg-blue-600/20 transition-colors group">
                <div className="p-2 bg-blue-600/20 rounded-full text-blue-500 group-hover:scale-110 transition-transform">
                  <Globe className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-200">Facebook</h4>
                  <p className="text-xs text-slate-400">Comunidad y eventos</p>
                </div>
                <ExternalLink className="w-4 h-4 ml-auto text-slate-500 group-hover:text-white" />
              </a>

              <a href="https://alanmath.com" target="_blank" rel="noopener noreferrer" className="flex items-center gap-4 p-4 rounded-xl bg-cyan-600/10 border border-cyan-600/20 hover:bg-cyan-600/20 transition-colors group">
                <div className="p-2 bg-cyan-600/20 rounded-full text-cyan-500 group-hover:scale-110 transition-transform">
                  <Globe className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-200">Sitio Web</h4>
                  <p className="text-xs text-slate-400">Visita nuestra página oficial</p>
                </div>
                <ExternalLink className="w-4 h-4 ml-auto text-slate-500 group-hover:text-white" />
              </a>
            </div>
            <DialogFooter>
              <Button onClick={() => setShowSocialDialog(false)} className="w-full bg-slate-800 hover:bg-slate-700 text-white">
                Cerrar
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog >

        {/* Feedback Selection Dialog */}
        < Dialog open={showFeedbackDialog} onOpenChange={setShowFeedbackDialog} >
          <DialogContent className="bg-slate-900 border-white/10 text-slate-200 max-w-lg">
            <DialogHeader>
              <DialogTitle className="text-xl font-bold flex items-center gap-2">
                <MessageSquare className="w-6 h-6 text-blue-400" />
                Nuevos Comentarios Recibidos
              </DialogTitle>
              <DialogDescription className="text-slate-400">
                Has recibido comentarios en los siguientes cuestionarios. Selecciona uno para ver los detalles.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-3 mt-4 max-h-[60vh] overflow-y-auto pr-2 custom-scrollbar">
              {feedbackQuizzes.map((quiz) => (
                <div
                  key={quiz.id}
                  onClick={() => {
                    handleSelectQuiz(quiz);
                    setShowFeedbackDialog(false);
                  }}
                  className="flex items-center justify-between p-4 rounded-xl bg-slate-800/50 border border-white/5 cursor-pointer hover:bg-slate-800 hover:border-blue-500/30 transition-all group"
                >
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-blue-500/20 flex items-center justify-center text-blue-400 group-hover:scale-110 transition-transform">
                      <MessageSquare className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="font-semibold text-slate-200 group-hover:text-blue-400 transition-colors">{quiz.title}</h4>
                      <p className="text-xs text-slate-500">{formatAppShortDate(quiz.completedAt)}</p>
                    </div>
                  </div>
                  <ChevronRight className="w-5 h-5 text-slate-600 group-hover:text-slate-400" />
                </div>
              ))}
            </div>
            <DialogFooter>
              <Button variant="ghost" onClick={() => setShowFeedbackDialog(false)}>Cerrar</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog >

        <RestZoneDialog open={showRestZone} onOpenChange={setShowRestZone} />

        <WelcomeDialog
          open={showWelcomeDialog && !showOnboarding}
          onOpenChange={setShowWelcomeDialog}
          username={currentUser?.username || 'Estudiante'}
          lastActivity={lastActivity}
        />
        {
          currentUser && (
            <OnboardingTour
              isOpen={showOnboarding}
              user={currentUser}
              onComplete={() => setShowOnboarding(false)}
            />
          )
        }

        <BonusCelebrationDialog
          open={showBonusDialog}
          onOpenChange={setShowBonusDialog}
          pendingBonus={currentUser?.tourStatus?.pendingBonus || null}
          username={currentUser?.username || currentUser?.name || 'Estudiante'}
        />



        <ErrorNotebookDialog
          isOpen={showErrorNotebook}
          onClose={() => setShowErrorNotebook(false)}
        />

        <AwardsDialog
          isOpen={!!selectedAwardsCategory}
          onClose={() => {
            setSelectedAwardsCategory(null);
            setSelectedAwardsGrade(null);
          }}
          category={selectedAwardsCategory}
          initialGrade={selectedAwardsGrade}
          quizzes={quizzes || []}
          username={currentUser?.username || "Estudiante"}
          wonDuels={wonDuelsData?.count || 0}
          hintCredits={currentUser?.hintCredits || 0}
          tourStatus={currentUser?.tourStatus}
        />

        {/* Magic Quiz IA Dialog */}

        {/* Training Summary Dialog */}
        <Dialog open={isTrainingDialogOpen} onOpenChange={setIsTrainingDialogOpen}>
          <DialogContent className="bg-slate-900 border-white/10 text-slate-100 max-w-md rounded-[2rem] overflow-hidden shadow-2xl p-0">
            <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-blue-500 to-cyan-500" />
            
            <div className="p-8">
              <DialogHeader className="mb-6">
                <div className="flex justify-center mb-4">
                  <div className="w-16 h-16 bg-blue-500/20 rounded-2xl flex items-center justify-center border border-blue-500/30">
                    <Gamepad2 className="w-8 h-8 text-blue-400" />
                  </div>
                </div>
                <DialogTitle className="text-2xl font-black text-center text-white">
                  Entrenamiento: {selectedTraining?.categoryName}
                </DialogTitle>
                <DialogDescription className="text-center text-slate-400 pt-2">
                  Ya tienes un resultado guardado en esta materia. ¿Qué te gustaría hacer?
                </DialogDescription>
              </DialogHeader>

              {selectedTraining?.lastResult && (
                <div className="bg-slate-800/50 rounded-2xl p-6 border border-white/5 mb-8 space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-bold text-slate-500 uppercase tracking-widest">Último Puntaje</span>
                    <Badge className={cn(
                      "font-black text-lg px-3 py-0.5 border-none",
                      selectedTraining.lastResult.score >= 7 ? "bg-green-500/20 text-green-400" : "bg-blue-500/20 text-blue-400"
                    )}>
                      {selectedTraining.lastResult.score.toFixed(1)}/10
                    </Badge>
                  </div>
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-slate-500">Fecha</span>
                    <span className="text-slate-300 font-medium">
                      {formatAppDate(selectedTraining.lastResult.completedAt, { 
                        day: 'numeric', month: 'short', year: 'numeric'
                      })}
                    </span>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 gap-3">
                <Button 
                  onClick={() => {
                    setIsTrainingDialogOpen(false);
                    setLocation(`/results/training/${selectedTraining.categoryId}`);
                  }}
                  className="h-14 rounded-2xl bg-slate-800 hover:bg-slate-700 text-white font-bold border border-white/10 gap-2"
                >
                  <ClipboardCheck className="w-5 h-5 text-blue-400" /> Revisar Último Entrenamiento
                </Button>
                <Button 
                  onClick={() => {
                    setIsTrainingDialogOpen(false);
                    setLocation(`/training/${selectedTraining.categoryId}`);
                  }}
                  className="h-14 rounded-2xl bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white font-black shadow-xl shadow-blue-500/20 border-none gap-2"
                >
                  <PlayCircle className="w-5 h-5" /> Comenzar Nuevo Entrenamiento
                </Button>
                <Button 
                  variant="ghost" 
                  onClick={() => setIsTrainingDialogOpen(false)}
                  className="text-slate-500 hover:text-white hover:bg-slate-800/50 mt-2"
                >
                  Ahora no
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        <Dialog open={isJoinClassOpen} onOpenChange={setIsJoinClassOpen}>
          <DialogContent className="bg-slate-900 border-white/10 text-white max-w-md">
            <DialogHeader className="pr-10">
              <DialogTitle className="flex items-center gap-2">
                <Users className="w-5 h-5 text-cyan-400" />
                Unirme a una clase
              </DialogTitle>
              <DialogDescription className="text-slate-400">
                Ingresa el código que te dio tu profesor (ej. ALM-123456) para vincular tus materias y actividades.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-2">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={joinClassCode}
                  onChange={(e) => setJoinClassCode(e.target.value.toUpperCase())}
                  placeholder="ALM-XXXXXX"
                  className="flex-1 bg-slate-950 border border-white/15 rounded-lg px-3 py-2 text-sm font-mono uppercase text-white placeholder:text-slate-600 focus:outline-none focus:border-cyan-500"
                />
                <Button
                  onClick={handleJoinClass}
                  disabled={isJoiningClass || !joinClassCode.trim()}
                  className="bg-cyan-600 hover:bg-cyan-500 text-white"
                >
                  {isJoiningClass ? <Loader2 className="w-4 h-4 animate-spin" /> : "Unirme"}
                </Button>
              </div>

              <div className="space-y-2 pt-2 border-t border-white/10">
                <p className="text-xs font-bold uppercase text-slate-400">Mis clases inscritas</p>
                {studentClassrooms.length === 0 ? (
                  <p className="text-xs text-slate-500 py-2">Aún no perteneces a ningún grupo.</p>
                ) : (
                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {studentClassrooms.map((sc: any) => (
                      <div key={sc.classroomId || sc.id} className="p-2.5 rounded-lg bg-slate-950/70 border border-white/10 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-white truncate">{sc.classroomName || sc.name}</div>
                          <div className="text-xs text-slate-400 truncate">
                            Profe: {sc.teacherName}{sc.schoolName ? ` · ${sc.schoolName}` : ""}
                          </div>
                        </div>
                        <Badge className={sc.status === "pending" ? "bg-amber-500/20 text-amber-300 text-[10px]" : "bg-emerald-500/20 text-emerald-300 text-[10px]"}>
                          {sc.status === "pending" ? "Pendiente" : "Activo"}
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </DialogContent>
        </Dialog>

      </div>
    </div >
  );
}
