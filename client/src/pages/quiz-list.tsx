import { motion, AnimatePresence } from 'framer-motion';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { QuizCard } from '@/components/dashboard/quiz-card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Dumbbell, BookOpen, ListChecks, Youtube, AlertTriangle, PlayCircle, Map as MapIcon, LayoutGrid, Search, CheckCircle2, Ban, Crown, Sparkles, Trophy, Gamepad2, Eye, EyeOff, Link2, Power, Check, Clock, Loader2, ChevronDown, GraduationCap, RotateCcw, Rocket, Compass, Landmark, Zap, Flame, Shield, Layers, Flower2, BarChart2, Award, Plus, UserPlus, Lock, Users, SlidersHorizontal } from 'lucide-react';
import { useParams, useLocation } from 'wouter';
import { calculatePercentage } from '@/lib/mathUtils';
import { cn } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Progress } from '@/components/ui/progress';
import { Input } from '@/components/ui/input';
import VideoEmbed from './VideoEmbed';
import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { AIMarkdown } from "@/components/ui/ai-markdown";
import { PremiumUpgradeModal } from "@/components/dialogs/PremiumUpgradeModal";
import { RoadmapView } from '@/components/roadmap/RoadmapView';
import { SkillTreeView } from '@/components/roadmap/SkillTreeView';
import { compactMapNodesForView, getDescendantNodeIds, getAncestorContainerIds } from '@/lib/map-compaction';
import {
  TeacherQuickAssignDialog,
  type TeacherClassroomSummary,
  type QuickAssignQuizItem,
} from '@/components/teacher/TeacherQuickAssignDialog';
import { TooltipProvider } from '@/components/ui/tooltip';
import { TeacherHint } from '@/components/teacher/TeacherHint';
import {
  getAllowedGradesForCategory,
  classroomHasMapScope,
  parseTeacherCategoryGradeRestriction,
  formatTeacherGradeRestrictionLabel,
} from '@shared/subject-grades';
import { useSmartBack, replaceCurrentAppRoute } from '@/lib/smart-back';
import {
  MapGradeAreaToolbar,
  GradeRoutePreviewDialog,
  detectMapArea,
  type MapNavigationTarget,
} from '@/components/roadmap/MapGradeAreaToolbar';
import { arithmeticMapNodes, ArithmeticNode } from '@/data/arithmetic-map-data';
import { grade1MapNodes } from '@/data/grade-1-map-data';
import { grade2MapNodes } from '@/data/grade-2-map-data';
import { grade3MapNodes } from '@/data/grade-3-map-data';
import { grade4MapNodes } from '@/data/grade-4-map-data';
import { grade5MapNodes } from '@/data/grade-5-map-data';
import { grade6MapNodes } from '@/data/grade-6-map-data';
import { grade7MapNodes } from '@/data/grade-7-map-data';
import { grade8MapNodes } from '@/data/grade-8-map-data';
import { grade9MapNodes } from '@/data/grade-9-map-data';
import { algebraMapNodes } from '@/data/algebra-map-data';
import { trigonometryMapNodes } from '@/data/trigonometry-map-data';
import { calculusMapNodes } from '@/data/calculus-map-data';
import { integralCalculusMapNodes } from '@/data/integral-calculus-map-data';
import { differentialEquationsMapNodes } from '@/data/differential-equations-map-data';
import { linearAlgebraMapNodes } from '@/data/linear-algebra-map-data';
import { analyticGeometryMapNodes } from '@/data/analytic-geometry-map-data';
import { physicsMechanicsMapNodes } from '@/data/physics-mechanics-map-data';
import { multivariableCalculusMapNodes } from '@/data/multivariable-calculus-map-data';
import { circuits1MapNodes } from '@/data/circuits-1-map-data';
import { circuits2MapNodes } from '@/data/circuits-2-map-data';
import { fourierAnalysisMapNodes } from '@/data/fourier-analysis-map-data';
import { statisticsMapNodes } from '@/data/statistics-map-data';
import { geometryMapNodes } from '@/data/geometry-map-data';
import { grade1GeometryNodes } from '@/data/grade-1-geometry-map-data';
import { grade2GeometryNodes } from '@/data/grade-2-geometry-map-data';
import { grade3GeometryNodes } from '@/data/grade-3-geometry-map-data';
import { grade4GeometryNodes } from '@/data/grade-4-geometry-map-data';
import { grade5GeometryNodes } from '@/data/grade-5-geometry-map-data';
import { grade6GeometryNodes } from '@/data/grade-6-geometry-map-data';
import { grade7GeometryNodes } from '@/data/grade-7-geometry-map-data';
import { grade8GeometryNodes } from '@/data/grade-8-geometry-map-data';
import { grade9GeometryNodes } from '@/data/grade-9-geometry-map-data';
import { grade1StatisticsNodes } from '@/data/grade-1-statistics-map-data';
import { grade2StatisticsNodes } from '@/data/grade-2-statistics-map-data';
import { grade3StatisticsNodes } from '@/data/grade-3-statistics-map-data';
import { grade4StatisticsNodes } from '@/data/grade-4-statistics-map-data';
import { grade5StatisticsNodes } from '@/data/grade-5-statistics-map-data';
import { grade6StatisticsNodes } from '@/data/grade-6-statistics-map-data';
import { grade7StatisticsNodes } from '@/data/grade-7-statistics-map-data';
import { grade8StatisticsNodes } from '@/data/grade-8-statistics-map-data';
import { grade9StatisticsNodes } from '@/data/grade-9-statistics-map-data';
import { grade10StatisticsNodes } from '@/data/grade-10-statistics-map-data';
import { grade11StatisticsNodes } from '@/data/grade-11-statistics-map-data';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useToast } from "@/hooks/use-toast";
import { useSession } from "@/hooks/useSession";
import { MapCompletionCelebration } from '@/components/dashboard/MapCompletionCelebration';
import { SmartVideoButton } from '@/components/video/SmartVideoButton';
import { useVideoPlayer } from '@/components/video/FloatingVideoPlayer';
import { getCreditConfig } from '@shared/credit-config';
import { calculateMasteryStats, getGradeNodes } from '@/lib/mastery-utils';
import { useTheme } from '@/lib/theme';
import { getGradeThemeMeta, getGeometryThemeMeta, getStatisticsThemeMeta, isFeminineTheme } from '@/lib/gradeThemeContent';

interface Category {
  id: number;
  name: string;
  description: string;
  youtubeLink?: string | null;
}

interface Subcategory {
  id: number;
  name: string;
  description: string;
  categoryId: number;
  youtube_sublink?: string | null;
}

interface Quiz {
  id: number;
  title: string;
  description: string;
  categoryId: number;
  subcategoryId: number | null;
  timeLimit: number;
  difficulty: string;
  totalQuestions: number;
  isPublic?: boolean;
  theoryNotes?: string | null;
  youtubeLink?: string | null;
}

interface QuizProgress {
  id: number;
  userId: number;
  quizId: number;
  status: 'not_started' | 'in_progress' | 'completed';
  score?: number;
  completedQuestions: number;
  timeSpent?: number;
  completedAt?: Date | string;
}

// Helper para copiar al portapapeles con fallback seguro
const copyToClipboard = async (text: string): Promise<boolean> => {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {}
  }
  try {
    const textArea = document.createElement('textarea');
    textArea.value = text;
    textArea.style.position = 'fixed';
    textArea.style.left = '-9999px';
    textArea.style.top = '-9999px';
    textArea.style.opacity = '0';
    textArea.setAttribute('readonly', '');
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();
    const success = document.execCommand('copy');
    document.body.removeChild(textArea);
    return success;
  } catch {
    return false;
  }
};

// ── Componente: Botón toggle Vista Previa (solo admin) ──────────────────────
function PreviewToggleButton({ quiz }: { quiz: Quiz }) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [isPublic, setIsPublic] = useState(!!quiz.isPublic);
  const [copied, setCopied] = useState(false);
  const [isPending, setIsPending] = useState(false);

  useEffect(() => {
    setIsPublic(!!quiz.isPublic);
  }, [quiz.isPublic]);

  const handleToggle = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isPending) return;

    const nextState = !isPublic;
    const previewUrl = `${window.location.origin}/preview/${quiz.id}`;

    // Actualización optimista inmediata
    setIsPublic(nextState);

    // Si se activa, copiar de inmediato al portapapeles
    if (nextState) {
      copyToClipboard(previewUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      toast({
        title: '👁 Vista previa activada',
        description: `Enlace copiado al portapapeles: /preview/${quiz.id}`,
      });
    } else {
      toast({
        title: 'Vista previa desactivada',
        description: 'El cuestionario ya no es accesible públicamente.',
      });
    }

    setIsPending(true);
    try {
      const res = await apiRequest('PATCH', `/api/admin/quizzes/${quiz.id}/toggle-preview`);
      if (!res.ok) throw new Error('Error al cambiar modo vista previa');
      const data = await res.json();
      if (data.isPublic !== nextState) {
        setIsPublic(data.isPublic);
      }
      queryClient.invalidateQueries({ queryKey: ['/api/quizzes'] });
      queryClient.invalidateQueries({ queryKey: [`/api/node-mappings`] });
    } catch {
      setIsPublic(!nextState);
      toast({ title: 'Error', description: 'No se pudo cambiar el modo vista previa.', variant: 'destructive' });
    } finally {
      setIsPending(false);
    }
  };

  const handleCopyLink = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const previewUrl = `${window.location.origin}/preview/${quiz.id}`;
    await copyToClipboard(previewUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast({ title: 'Enlace copiado', description: previewUrl });
  };

  return (
    <div className="flex items-center gap-1.5 mt-1" onClick={(e) => e.stopPropagation()}>
      <button
        type="button"
        onClick={handleToggle}
        title={isPublic ? 'Desactivar vista previa pública' : 'Activar vista previa pública (copia enlace automáticamente)'}
        className={cn(
          'flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-semibold transition-all border',
          isPublic
            ? 'bg-amber-500/15 border-amber-500/35 text-amber-300 hover:bg-amber-500/25 shadow-sm'
            : 'bg-slate-700/50 border-slate-600/40 text-slate-400 hover:bg-slate-700 hover:text-slate-200'
        )}
      >
        <Power className={`h-3 w-3 ${isPublic ? 'text-amber-400' : 'text-slate-400'}`} />
        <span>{isPublic ? 'Preview ON' : 'Preview OFF'}</span>
      </button>
      {isPublic && (
        <button
          type="button"
          onClick={handleCopyLink}
          title="Copiar enlace de vista previa"
          className="p-1 rounded text-amber-400 hover:text-amber-200 hover:bg-amber-500/10 transition-colors"
        >
          {copied ? <Check className="h-3 w-3 text-emerald-400" /> : <Link2 className="h-3 w-3" />}
        </button>
      )}
    </div>
  );
}
// ────────────────────────────────────────────────────────────────────────────

function QuizList() {
  const queryClient = useQueryClient();
  const { theme } = useTheme();
  const { categoryId } = useParams<{ categoryId: string }>();

  const { data: category, isLoading: loadingCategory } = useQuery<Category>({
    queryKey: [`/api/categories/${categoryId}`],
    queryFn: async () => {
      const res = await fetch('/api/categories');
      if (!res.ok) return undefined;
      const categories = await res.json();
      if (!Array.isArray(categories)) return undefined;
      return categories.find((c: Category) => c.id === parseInt(categoryId));
    },
  });

  const [location, setLocation] = useLocation();
  const searchParams = new URLSearchParams(window.location.search);
  const rawInitialGrade = searchParams.get('grade');
  const normalizedInitialGrade = rawInitialGrade ? rawInitialGrade.replace('grade-', '') : null;
  const [selectedGrade, setSelectedGrade] = useState<string | null>(normalizedInitialGrade);

  useEffect(() => {
    const syncGradeFromUrl = () => {
      const params = new URLSearchParams(window.location.search);
      const rawGrade = params.get('grade');
      const gradeFromUrl = rawGrade ? rawGrade.replace('grade-', '') : null;
      setSelectedGrade((prev) => (prev === gradeFromUrl ? prev : gradeFromUrl));
    };
    syncGradeFromUrl();
    window.addEventListener('popstate', syncGradeFromUrl);
  return () => window.removeEventListener('popstate', syncGradeFromUrl);
  }, [location]);

  const teacherGradeRestrictionRef = useRef<{
    isRestricted: boolean;
    canUseFull: boolean;
    allowedGrades: string[];
    label: string | null;
  } | null>(null);

  const handleSelectGrade = (grade: string | null) => {
    const cleanGrade = grade ? grade.replace(/^grade-/i, '').trim() : null;
    const r = teacherGradeRestrictionRef.current;
    if (isTeacher && r?.isRestricted) {
      const isFull = !cleanGrade || cleanGrade.toLowerCase() === 'full';
      const isAllowed = isFull ? r.canUseFull : r.allowedGrades.includes(cleanGrade);
      if (!isAllowed) {
        toast({
          title: "Grado no incluido en tu plan",
          description: `Tu plan actual incluye únicamente ${r.label || 'los grados asignados'} en esta materia. Mejora tu plan para ver todos los grados y el Súper Mapa.`,
          variant: "destructive",
        });
        return;
      }
    }
    setSelectedGrade(cleanGrade);
    const params = new URLSearchParams(window.location.search);
    if (cleanGrade) {
      params.set('grade', cleanGrade);
    } else {
      params.delete('grade');
    }
    const newRelativePathQuery = window.location.pathname + (params.toString() ? `?${params.toString()}` : '');
    window.history.replaceState(null, '', newRelativePathQuery);
    replaceCurrentAppRoute(newRelativePathQuery);
  };

  // Determine which map nodes to use
  const isGeometry = categoryId === '22';
  const isStatistics = categoryId === '19';
  const isArithOrAlgebra = categoryId === '1' || categoryId === '2';

  const currentMapNodes = isGeometry ? (selectedGrade === '1' ? grade1GeometryNodes : selectedGrade === '2' ? grade2GeometryNodes : selectedGrade === '3' ? grade3GeometryNodes : selectedGrade === '4' ? grade4GeometryNodes : selectedGrade === '5' ? grade5GeometryNodes : selectedGrade === '6' ? grade6GeometryNodes : selectedGrade === '7' ? grade7GeometryNodes : selectedGrade === '8' ? grade8GeometryNodes : selectedGrade === '9' ? grade9GeometryNodes : geometryMapNodes) :
    isStatistics ? (
      selectedGrade === '1' ? grade1StatisticsNodes :
      selectedGrade === '2' ? grade2StatisticsNodes :
      selectedGrade === '3' ? grade3StatisticsNodes :
      selectedGrade === '4' ? grade4StatisticsNodes :
      selectedGrade === '5' ? grade5StatisticsNodes :
      selectedGrade === '6' ? grade6StatisticsNodes :
      selectedGrade === '7' ? grade7StatisticsNodes :
      selectedGrade === '8' ? grade8StatisticsNodes :
      selectedGrade === '9' ? grade9StatisticsNodes :
      selectedGrade === '10' ? grade10StatisticsNodes :
      selectedGrade === '11' ? grade11StatisticsNodes :
      statisticsMapNodes
    ) :
    isArithOrAlgebra && selectedGrade === '1' ? grade1MapNodes :
    isArithOrAlgebra && selectedGrade === '2' ? grade2MapNodes :
    isArithOrAlgebra && selectedGrade === '3' ? grade3MapNodes :
    isArithOrAlgebra && selectedGrade === '4' ? grade4MapNodes :
    isArithOrAlgebra && selectedGrade === '5' ? grade5MapNodes :
    isArithOrAlgebra && selectedGrade === '6' ? grade6MapNodes :
    isArithOrAlgebra && selectedGrade === '7' ? grade7MapNodes :
    isArithOrAlgebra && selectedGrade === '8' ? grade8MapNodes :
    isArithOrAlgebra && selectedGrade === '9' ? grade9MapNodes :
    categoryId === '2' ? algebraMapNodes :
      categoryId === '3' ? trigonometryMapNodes :
        categoryId === '4' ? calculusMapNodes :
          categoryId === '5' ? integralCalculusMapNodes :
            categoryId === '6' ? differentialEquationsMapNodes :
              categoryId === '10' ? physicsMechanicsMapNodes :
                categoryId === '16' ? analyticGeometryMapNodes :
                  categoryId === '17' ? linearAlgebraMapNodes :
                  categoryId === '18' ? fourierAnalysisMapNodes :
                    categoryId === '23' ? multivariableCalculusMapNodes :
                    categoryId === '24' ? circuits1MapNodes :
                      categoryId === '25' ? circuits2MapNodes :
                        arithmeticMapNodes;
  const initialViewMode = searchParams.get('view') as 'roadmap' | 'grid' | null;
  const { toast } = useToast();
  const { openVideo } = useVideoPlayer();
  const { session } = useSession();
  const isAdmin = session?.role === 'admin' && !session?.isImpersonating;
  const isTeacher = session?.role === 'teacher';
  const canExploreAllNodes = isAdmin || isTeacher;
  const isStudentForOverlay = session?.role === 'student' || session?.role === 'user';

  // Class Assistant Selection State (Teacher / Admin)
  const [isClassBuilderMode, setIsClassBuilderMode] = useState(false);
  const [selectedClassNodes, setSelectedClassNodes] = useState<{ nodeId: string; label: string }[]>([]);
  const [selectedClassQuizzes, setSelectedClassQuizzes] = useState<{ id: number; title: string; nodeId?: string; nodeLabel?: string }[]>([]);

  // Visual Map Assign Mode State (Teacher / Admin)
  const [isAssignMode, setIsAssignMode] = useState(false);
  const [assignTargetClassroom, setAssignTargetClassroom] = useState<TeacherClassroomSummary | null>(null);
  const [queuedAssignQuizzes, setQueuedAssignQuizzes] = useState<{ id: number; title: string; nodeLabel?: string }[]>([]);
  const [isGroupPickerOpen, setIsGroupPickerOpen] = useState(false);
  const [groupPickerIntent, setGroupPickerIntent] = useState<'assign' | 'customize' | 'exam'>('assign');
  const [quickAssignQuizzes, setQuickAssignQuizzes] = useState<QuickAssignQuizItem[] | null>(null);
  const [quickAssignFromBatch, setQuickAssignFromBatch] = useState(false);

  // Visual Map Exam Mode (Teacher Classroom + Student personal granular selection)
  const [isExamModeForGroup, setIsExamModeForGroup] = useState(false);
  const [examTargetClassroom, setExamTargetClassroom] = useState<TeacherClassroomSummary | null>(null);
  const [selectedExamNodeIds, setSelectedExamNodeIds] = useState<string[]>([]);
  const [selectedExamQuizzes, setSelectedExamQuizzes] = useState<
    Array<{ id: number; title: string; nodeId: string; nodeLabel: string }>
  >([]);
  const appliedExamParamRef = useRef<string | null>(null);
  const examHiddenNodeIdsRef = useRef<string[]>([]);
  const skillTreeProgressMapRef = useRef<Record<string, string>>({});
  const studentCustomNodeQuizzesRef = useRef<Record<string, number[]>>({});
  const MAX_EXAM_SELECTIONS = 20;

  const getCoveringExamContainerId = useCallback(
    (nodeId: string): string | null => {
      if (selectedExamNodeIds.length === 0) return null;
      const ancestors = getAncestorContainerIds(currentMapNodes, nodeId);
      return ancestors.find((aid) => selectedExamNodeIds.includes(aid)) || null;
    },
    [currentMapNodes, selectedExamNodeIds]
  );

  const handleToggleExamWholeNode = useCallback(
    (nodeId: string, nodeQuizzes?: Array<{ id: number }>) => {
      if (selectedExamNodeIds.includes(nodeId)) {
        setSelectedExamNodeIds((prev) => prev.filter((id) => id !== nodeId));
        return;
      }
      // If covered by a selected ancestor container, expand the container into its remaining populated/visible leaf siblings (excluding nodeId)
      const coveringContainerId = getCoveringExamContainerId(nodeId);
      if (coveringContainerId) {
        const hiddenSet = new Set(examHiddenNodeIdsRef.current);
        const siblingLeaves = getDescendantNodeIds(currentMapNodes, coveringContainerId).filter((did) => {
          if (did === nodeId || did.endsWith('mastery') || hiddenSet.has(did)) return false;
          const n = currentMapNodes.find((x) => x.id === did);
          if (!n || n.behavior === 'container') return false;
          const hasCustom = (studentCustomNodeQuizzesRef.current[did]?.length ?? 0) > 0;
          return skillTreeProgressMapRef.current[did] !== 'locked' || hasCustom;
        });
        const remainingNodeIds = selectedExamNodeIds.filter((id) => id !== coveringContainerId);
        const mergedNodeIds = Array.from(new Set([...remainingNodeIds, ...siblingLeaves]));
        if (mergedNodeIds.length + selectedExamQuizzes.length > MAX_EXAM_SELECTIONS) {
          toast({
            title: 'Unidad completa seleccionada',
            description: `Desglosar esta unidad excede el límite de ${MAX_EXAM_SELECTIONS} elementos. Desmarca la unidad en el mapa para elegir temas individuales.`,
            variant: 'destructive',
          });
          return;
        }
        setSelectedExamNodeIds(mergedNodeIds);
        return;
      }
      const targetNode = currentMapNodes.find((n) => n.id === nodeId);
      const descendantIds =
        targetNode?.behavior === 'container'
          ? new Set(getDescendantNodeIds(currentMapNodes, nodeId))
          : new Set<string>();
      const quizIdsInNode = new Set((nodeQuizzes || []).map((q) => Number(q.id)));
      const nextNodeIds = selectedExamNodeIds.filter((id) => id !== nodeId && !descendantIds.has(id));
      const nextQuizzes = selectedExamQuizzes.filter(
        (q) => q.nodeId !== nodeId && !descendantIds.has(q.nodeId) && !quizIdsInNode.has(q.id)
      );
      if (nextNodeIds.length + 1 + nextQuizzes.length > MAX_EXAM_SELECTIONS) {
        toast({
          title: 'Límite alcanzado',
          description: `Puedes seleccionar máximo ${MAX_EXAM_SELECTIONS} temas o cuestionarios por parcial.`,
          variant: 'destructive',
        });
        return;
      }
      setSelectedExamQuizzes(nextQuizzes);
      setSelectedExamNodeIds([...nextNodeIds, nodeId]);
    },
    [currentMapNodes, selectedExamNodeIds, selectedExamQuizzes, getCoveringExamContainerId, isExamModeForGroup, isTeacher, isAdmin, toast]
  );

  const handleToggleExamQuiz = useCallback(
    (
      quiz: { id: number; title: string },
      nodeId: string,
      nodeLabel: string,
      allQuizzesInNode: Array<{ id: number; title: string }>
    ) => {
      const qid = Number(quiz.id);
      // Prevent duplicating a quiz already included via a selected ancestor container
      const coveringContainerId = getCoveringExamContainerId(nodeId);
      if (coveringContainerId) {
        toast({
          title: 'Ya incluido en la unidad completa',
          description: 'Desmarca primero la unidad en el mapa si deseas elegir solo algunos cuestionarios de este tema.',
        });
        return;
      }
      // If whole node was selected, expand into all other quizzes in the node (respecting MAX_EXAM_SELECTIONS)
      if (selectedExamNodeIds.includes(nodeId)) {
        const others = allQuizzesInNode
          .filter((q) => Number(q.id) !== qid)
          .map((q) => ({ id: Number(q.id), title: q.title, nodeId, nodeLabel }));
        const remainingNodeIds = selectedExamNodeIds.filter((id) => id !== nodeId);
        const remainingQuizzes = selectedExamQuizzes.filter((q) => q.nodeId !== nodeId);
        if (remainingNodeIds.length + remainingQuizzes.length + others.length > MAX_EXAM_SELECTIONS) {
          toast({
            title: 'Límite alcanzado',
            description: `Desglosar este tema excede el máximo de ${MAX_EXAM_SELECTIONS} elementos. Quita algunos primero o deselecciona el tema completo.`,
            variant: 'destructive',
          });
          return;
        }
        setSelectedExamNodeIds(remainingNodeIds);
        setSelectedExamQuizzes([...remainingQuizzes, ...others]);
        return;
      }

      const exists = selectedExamQuizzes.some((q) => q.id === qid);
      if (exists) {
        setSelectedExamQuizzes((prev) => prev.filter((q) => q.id !== qid));
        return;
      }

      const nextList = [...selectedExamQuizzes, { id: qid, title: quiz.title, nodeId, nodeLabel }];
      // Check auto-consolidation BEFORE enforcing MAX_EXAM_SELECTIONS so consolidating at 20 items succeeds
      const willConsolidate =
        allQuizzesInNode.length > 0 &&
        (() => {
          const selectedIdsForNode = new Set(
            nextList.filter((q) => q.nodeId === nodeId).map((q) => q.id)
          );
          return allQuizzesInNode.every((q) => selectedIdsForNode.has(Number(q.id)));
        })();

      if (willConsolidate) {
        const remainingQuizzes = nextList.filter((q) => q.nodeId !== nodeId);
        const nextNodeCount = selectedExamNodeIds.includes(nodeId)
          ? selectedExamNodeIds.length
          : selectedExamNodeIds.length + 1;
        if (nextNodeCount + remainingQuizzes.length > MAX_EXAM_SELECTIONS) {
          toast({
            title: 'Límite alcanzado',
            description: `Puedes seleccionar máximo ${MAX_EXAM_SELECTIONS} temas o cuestionarios por parcial.`,
            variant: 'destructive',
          });
          return;
        }
        setSelectedExamQuizzes(remainingQuizzes);
        setSelectedExamNodeIds((prev) => (prev.includes(nodeId) ? prev : [...prev, nodeId]));
        return;
      }

      if (selectedExamNodeIds.length + nextList.length > MAX_EXAM_SELECTIONS) {
        toast({
          title: 'Límite alcanzado',
          description: `Puedes seleccionar máximo ${MAX_EXAM_SELECTIONS} temas o cuestionarios por parcial.`,
          variant: 'destructive',
        });
        return;
      }
      setSelectedExamQuizzes(nextList);
    },
    [selectedExamNodeIds, selectedExamQuizzes, getCoveringExamContainerId, toast]
  );

  const handleRemoveExamTopic = useCallback((topicKey: string) => {
    if (topicKey.startsWith('quiz-')) {
      const qid = Number(topicKey.replace('quiz-', ''));
      setSelectedExamQuizzes((prev) => prev.filter((q) => q.id !== qid));
      return;
    }
    setSelectedExamNodeIds((prev) => prev.filter((id) => id !== topicKey));
  }, []);

  const handleClearExamSelection = useCallback(() => {
    setSelectedExamNodeIds([]);
    setSelectedExamQuizzes([]);
  }, []);

  // Reset exam selection when leaving exam mode or switching map
  useEffect(() => {
    if (!isExamModeForGroup) {
      setSelectedExamNodeIds([]);
      setSelectedExamQuizzes([]);
    }
  }, [isExamModeForGroup]);

  useEffect(() => {
    setSelectedExamNodeIds([]);
    setSelectedExamQuizzes([]);
  }, [categoryId, selectedGrade]);

  // Graphical Map Customize Mode State (Teacher / Admin)
  const [isCustomizeMode, setIsCustomizeMode] = useState(false);
  const [customizeClassroom, setCustomizeClassroom] = useState<TeacherClassroomSummary | null>(null);
  const [customizePreviewAsStudent, setCustomizePreviewAsStudent] = useState(false);
  const [customizeTool, setCustomizeTool] = useState<'visibility' | 'required'>('visibility');
  const [customizeHiddenIds, setCustomizeHiddenIds] = useState<string[]>([]);
  const [customizeRequiredIds, setCustomizeRequiredIds] = useState<string[]>([]);
  const [customizeCustomQuizzes, setCustomizeCustomQuizzes] = useState<Record<string, number[]>>({});
  const [customizeHasChanges, setCustomizeHasChanges] = useState(false);
  const [pendingCustomizeExitCallback, setPendingCustomizeExitCallback] = useState<(() => void) | null>(null);
  const skipPreviewAfterSaveRef = useRef(false);

  // Top bar "Grupos con este mapa" dropdown state
  const [isMapGroupsMenuOpen, setIsMapGroupsMenuOpen] = useState(false);
  const mapGroupsMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isMapGroupsMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (mapGroupsMenuRef.current && !mapGroupsMenuRef.current.contains(e.target as Node)) {
        setIsMapGroupsMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
  return () => document.removeEventListener('mousedown', handleOutside);
  }, [isMapGroupsMenuOpen]);

  const { data: teacherClassroomsData } = useQuery<any>({
    queryKey: ['/api/teacher/classrooms'],
    enabled: isTeacher || isAdmin,
    staleTime: 60 * 1000,
  });

  const { data: teacherDashData, isLoading: loadingTeacherProfile } = useQuery<any>({
    queryKey: ['/api/teacher/dashboard'],
    enabled: isTeacher,
    staleTime: 60 * 1000,
  });

  const teacherProfile = teacherDashData?.profile;

  const assignedClassroomsForMap = useMemo(() => {
    const raw: TeacherClassroomSummary[] = Array.isArray(teacherClassroomsData?.classrooms)
      ? teacherClassroomsData.classrooms
      : [];
    const targetCatNum = Number(categoryId);
    const cleanGrade = selectedGrade ? selectedGrade.replace(/^grade-/i, '') : null;
    const restrictedMap =
      isTeacher && teacherProfile && !teacherProfile.isUnlimitedCategories && teacherProfile.effectiveAllowedCategoryGrades
        ? teacherProfile.effectiveAllowedCategoryGrades
        : null;

    return raw
      .filter((c) => classroomHasMapScope(c, targetCatNum, cleanGrade, restrictedMap))
      .map((c) => ({
        ...c,
        matchesGrade: true,
      }));
  }, [teacherClassroomsData, categoryId, selectedGrade, isTeacher, teacherProfile]);

  const isTeacherCategoryUnlocked = useCallback(
    (targetCatId: number) => {
      if (!isTeacher) return true;
      if (!teacherProfile) return true; // wait until profile resolves
      if (!teacherProfile.licenseActive) return false;
      if (teacherProfile.isUnlimitedCategories) return true;
      const allowed: number[] | null = teacherProfile.effectiveAllowedCategoryIds || null;
      if (allowed && allowed.length > 0) return allowed.includes(Number(targetCatId));
      const maxCats: number | null = teacherProfile.effectiveMaxCategories ?? null;
      const usedIds: number[] = teacherProfile.usedCategoryIds || [];
      if (maxCats !== null) {
        return (!teacherProfile.needsCategoryOnboarding && usedIds.length < maxCats) || usedIds.includes(Number(targetCatId));
      }
      return true;
    },
    [isTeacher, teacherProfile]
  );

  // Enforce allowed grade on grade-restricted trial teacher maps (anti-direct-URL bypass, honoring FULL_MAP_TOKEN)
  if (isTeacher && teacherProfile && !teacherProfile.isUnlimitedCategories) {
    const r = parseTeacherCategoryGradeRestriction(Number(categoryId), teacherProfile.effectiveAllowedCategoryGrades);
    teacherGradeRestrictionRef.current = {
      isRestricted: r.isRestricted,
      canUseFull: r.canUseFull,
      allowedGrades: r.allowedGrades,
      label: formatTeacherGradeRestrictionLabel(Number(categoryId), teacherProfile.effectiveAllowedCategoryGrades),
    };
  } else {
    teacherGradeRestrictionRef.current = null;
  }

  useEffect(() => {
    if (!isTeacher || !teacherProfile || teacherProfile.isUnlimitedCategories) return;
    const r = parseTeacherCategoryGradeRestriction(Number(categoryId), teacherProfile.effectiveAllowedCategoryGrades);
    if (!r.isRestricted) return;
    const cleanCur = selectedGrade ? selectedGrade.replace(/^grade-/i, '') : null;
    const isFull = !cleanCur || cleanCur.toLowerCase() === 'full';
    const isAllowed = isFull ? r.canUseFull : r.allowedGrades.includes(cleanCur);
    if (!isAllowed) {
      if (r.canUseFull) {
        setSelectedGrade(null);
        const params = new URLSearchParams(window.location.search);
        params.delete('grade');
        const nextUrl = window.location.pathname + (params.toString() ? `?${params.toString()}` : '');
        window.history.replaceState({}, '', nextUrl);
        replaceCurrentAppRoute(nextUrl);
      } else if (r.allowedGrades.length > 0) {
        const enforced = r.allowedGrades[0];
        setSelectedGrade(enforced);
        const params = new URLSearchParams(window.location.search);
        params.set('grade', enforced);
        const nextUrl = `${window.location.pathname}?${params.toString()}`;
        window.history.replaceState({}, '', nextUrl);
        replaceCurrentAppRoute(nextUrl);
      }
    }
  }, [isTeacher, teacherProfile, categoryId, selectedGrade]);

  // Track applied classroom URL params once so state changes (Guardar, Vista Estudiante, Salir) never snap back
  const appliedAssignParamRef = useRef<string | null>(null);
  const appliedCustomizeParamRef = useRef<string | null>(null);
  const urlQueryString = typeof window !== 'undefined' ? window.location.search : '';

  // Activate assign mode automatically when coming from a classroom (?assignClassroomId=X)
  useEffect(() => {
    if (!isTeacher && !isAdmin) return;
    const params = new URLSearchParams(urlQueryString);
    const rawId = params.get('assignClassroomId');
    if (!rawId) {
      appliedAssignParamRef.current = null;
      return;
    }
    const targetId = Number(rawId);
    if (!Number.isFinite(targetId) || targetId <= 0) return;
    const paramKey = `${location}|${targetId}`;
    if (appliedAssignParamRef.current === paramKey) return;
    const list: TeacherClassroomSummary[] = Array.isArray(teacherClassroomsData?.classrooms)
      ? teacherClassroomsData.classrooms
      : [];
    const found = list.find((c) => c.id === targetId);
    if (found) {
      appliedAssignParamRef.current = paramKey;
      setAssignTargetClassroom(found);
      setIsAssignMode(true);
      setIsCustomizeMode(false);
      setIsExamModeForGroup(false);
      setExamTargetClassroom(null);
      setIsClassBuilderMode(false);
      params.delete('assignClassroomId');
      const nextUrl = window.location.pathname + (params.toString() ? `?${params.toString()}` : '');
      window.history.replaceState({}, '', nextUrl);
      replaceCurrentAppRoute(nextUrl);
    }
  }, [isTeacher, isAdmin, location, urlQueryString, teacherClassroomsData]);

  // Activate graphical customize mode automatically when coming from classroom (?customizeClassroomId=X)
  useEffect(() => {
    if (!isTeacher && !isAdmin) return;
    const params = new URLSearchParams(urlQueryString);
    const rawId = params.get('customizeClassroomId');
    if (!rawId) {
      appliedCustomizeParamRef.current = null;
      return;
    }
    const targetId = Number(rawId);
    if (!Number.isFinite(targetId) || targetId <= 0) return;
    const previewStudent = params.get('previewStudent') === '1';
    const paramKey = `${location}|${targetId}|${previewStudent ? '1' : '0'}`;
    if (appliedCustomizeParamRef.current === paramKey) return;
    const list: TeacherClassroomSummary[] = Array.isArray(teacherClassroomsData?.classrooms)
      ? teacherClassroomsData.classrooms
      : [];
    const found = list.find((c) => c.id === targetId);
    if (found) {
      appliedCustomizeParamRef.current = paramKey;
      setCustomizeClassroom(found);
      setIsCustomizeMode(true);
      setCustomizePreviewAsStudent(previewStudent);
      setIsAssignMode(false);
      setIsExamModeForGroup(false);
      setExamTargetClassroom(null);
      setIsClassBuilderMode(false);
      params.delete('customizeClassroomId');
      params.delete('previewStudent');
      const nextUrl = window.location.pathname + (params.toString() ? `?${params.toString()}` : '');
      window.history.replaceState({}, '', nextUrl);
      replaceCurrentAppRoute(nextUrl);
    }
  }, [isTeacher, isAdmin, location, urlQueryString, teacherClassroomsData]);

  // Activate exam builder mode automatically when coming from classroom (?examClassroomId=X)
  useEffect(() => {
    if (!isTeacher && !isAdmin) return;
    const params = new URLSearchParams(urlQueryString);
    const rawId = params.get('examClassroomId');
    if (!rawId) {
      appliedExamParamRef.current = null;
      return;
    }
    const targetId = Number(rawId);
    if (!Number.isFinite(targetId) || targetId <= 0) return;
    const paramKey = `${location}|${targetId}`;
    if (appliedExamParamRef.current === paramKey) return;
    const list: TeacherClassroomSummary[] = Array.isArray(teacherClassroomsData?.classrooms)
      ? teacherClassroomsData.classrooms
      : [];
    const found = list.find((c) => c.id === targetId);
    if (found) {
      appliedExamParamRef.current = paramKey;
      setExamTargetClassroom(found);
      setIsExamModeForGroup(true);
      setIsAssignMode(false);
      setIsCustomizeMode(false);
      setIsClassBuilderMode(false);
      params.delete('examClassroomId');
      const nextUrl = window.location.pathname + (params.toString() ? `?${params.toString()}` : '');
      window.history.replaceState({}, '', nextUrl);
      replaceCurrentAppRoute(nextUrl);
    }
  }, [isTeacher, isAdmin, location, urlQueryString, teacherClassroomsData]);

  const { data: examClassroomMapConfig } = useQuery<any>({
    queryKey: [
      `/api/teacher/classrooms/${examTargetClassroom?.id}/map-config/${categoryId}`,
      'exam-overlay',
      selectedGrade || '',
    ],
    queryFn: async () => {
      const cleanG = (selectedGrade || '').replace(/^grade-/i, '');
      const res = await fetch(
        `/api/teacher/classrooms/${examTargetClassroom!.id}/map-config/${categoryId}?grade=${encodeURIComponent(cleanG)}`,
        { credentials: 'include' }
      );
      if (!res.ok) return null;
      return res.json();
    },
    enabled: (isTeacher || isAdmin) && isExamModeForGroup && !!examTargetClassroom?.id && !!categoryId,
    staleTime: 0,
  });

  const { data: customizeMapConfig } = useQuery<any>({
    queryKey: [
      `/api/teacher/classrooms/${customizeClassroom?.id}/map-config/${categoryId}`,
      selectedGrade || '',
    ],
    queryFn: async () => {
      const cleanG = (selectedGrade || '').replace(/^grade-/i, '');
      const res = await fetch(
        `/api/teacher/classrooms/${customizeClassroom!.id}/map-config/${categoryId}?grade=${encodeURIComponent(cleanG)}`,
        { credentials: 'include' }
      );
      if (!res.ok) return null;
      return res.json();
    },
    enabled: (isTeacher || isAdmin) && isCustomizeMode && !!customizeClassroom?.id && !!categoryId,
    staleTime: 0,
  });

  const restoreCustomizeFromConfig = useCallback(() => {
    setCustomizeHiddenIds(
      Array.isArray(customizeMapConfig?.hiddenNodeIds) ? customizeMapConfig.hiddenNodeIds.map(String) : []
    );
    setCustomizeRequiredIds(
      Array.isArray(customizeMapConfig?.requiredNodeIds) ? customizeMapConfig.requiredNodeIds.map(String) : []
    );
    setCustomizeCustomQuizzes(
      customizeMapConfig?.customNodeQuizzes && typeof customizeMapConfig.customNodeQuizzes === 'object'
        ? customizeMapConfig.customNodeQuizzes
        : {}
    );
    setCustomizeHasChanges(false);
  }, [customizeMapConfig]);

  useEffect(() => {
    if (!isCustomizeMode || !customizeMapConfig) return;
    restoreCustomizeFromConfig();
  }, [isCustomizeMode, customizeMapConfig, restoreCustomizeFromConfig]);

  const handleToggleCustomizeNode = useCallback(
    (nodeId: string) => {
      if (nodeId.endsWith('mastery')) return;
      const nodeObj = currentMapNodes.find((n) => n.id === nodeId);
      if (!nodeObj) return;

      if (customizeTool === 'required') {
        setCustomizeRequiredIds((prev) => {
          const isAlready = prev.includes(nodeId);
          if (isAlready) return prev.filter((id) => id !== nodeId);
          // Also ensure node + parent container are visible when marked as required
          const ancestors = getAncestorContainerIds(currentMapNodes, nodeId);
          setCustomizeHiddenIds((hPrev) => hPrev.filter((id) => id !== nodeId && !ancestors.includes(id)));
          return [...prev, nodeId];
        });
        setCustomizeHasChanges(true);
        return;
      }

      // Visibility tool
      const isCurrentlyHidden = customizeHiddenIds.includes(nodeId);
      if (nodeObj.behavior === 'container') {
        const descendants = getDescendantNodeIds(currentMapNodes, nodeId);
        const groupIds = [nodeId, ...descendants];
        if (isCurrentlyHidden) {
          setCustomizeHiddenIds((prev) => prev.filter((id) => !groupIds.includes(id)));
        } else {
          setCustomizeHiddenIds((prev) => Array.from(new Set([...prev, ...groupIds])));
          setCustomizeRequiredIds((prev) => prev.filter((id) => !groupIds.includes(id)));
        }
      } else {
        if (isCurrentlyHidden) {
          const ancestors = getAncestorContainerIds(currentMapNodes, nodeId);
          setCustomizeHiddenIds((prev) => prev.filter((id) => id !== nodeId && !ancestors.includes(id)));
        } else {
          setCustomizeHiddenIds((prev) => (prev.includes(nodeId) ? prev : [...prev, nodeId]));
          setCustomizeRequiredIds((prev) => prev.filter((id) => id !== nodeId));
        }
      }
      setCustomizeHasChanges(true);
    },
    [currentMapNodes, customizeTool, customizeHiddenIds]
  );

  const saveCustomizeMapMutation = useMutation({
    mutationFn: async () => {
      if (!customizeClassroom?.id || !categoryId) throw new Error('Grupo no seleccionado.');
      const cleanG = (selectedGrade || '').replace(/^grade-/i, '');
      const res = await apiRequest(
        'PUT',
        `/api/teacher/classrooms/${customizeClassroom.id}/map-config/${categoryId}`,
        {
          grade: cleanG,
          hiddenNodeIds: customizeHiddenIds,
          requiredNodeIds: customizeRequiredIds,
          customNodeQuizzes: customizeCustomQuizzes,
        }
      );
      return res.json();
    },
    onSuccess: () => {
      if (customizeClassroom?.id) {
        const prefix = `/api/teacher/classrooms/${customizeClassroom.id}/map-config/`;
        queryClient.invalidateQueries({
          predicate: (q) => String(q.queryKey[0] || '').startsWith(prefix),
        });
      }
      queryClient.invalidateQueries({ queryKey: ['/api/teacher/classrooms'] });
      queryClient.invalidateQueries({ queryKey: ['/api/teacher/dashboard'] });
      if (customizeClassroom?.id) {
        queryClient.invalidateQueries({
          queryKey: [`/api/teacher/classrooms/${customizeClassroom.id}/detail`],
        });
      }
      setCustomizeHasChanges(false);
      if (!skipPreviewAfterSaveRef.current) {
        setCustomizePreviewAsStudent(true);
      }
      skipPreviewAfterSaveRef.current = false;
      toast({
        title: '¡Mapa guardado!',
        description: `Mostrando la versión adaptada de ${customizeClassroom?.name || 'tu grupo'}. El Mapa Oficial no se modificó.`,
      });
    },
    onError: (err: any) => {
      toast({
        title: 'Error al guardar mapa',
        description: err?.message || 'No se pudo guardar la personalización.',
        variant: 'destructive',
      });
    },
  });

  const handleToggleQueuedAssignQuiz = useCallback(
    (quiz: { id: number; title: string; nodeLabel?: string }) => {
      setQueuedAssignQuizzes((prev) =>
        prev.some((q) => q.id === quiz.id)
          ? prev.filter((q) => q.id !== quiz.id)
          : [...prev, quiz]
      );
    },
    []
  );

  const handleToggleClassNode = useCallback((nodeId: string, label: string) => {
    setSelectedClassNodes((prev) => {
      if (prev.some((n) => n.nodeId === nodeId)) {
        return prev.filter((n) => n.nodeId !== nodeId);
      }
      if (prev.length >= 8) {
        toast({
          title: "Límite alcanzado",
          description: "Puedes seleccionar máximo 8 nodos por clase.",
          variant: "destructive",
        });
        return prev;
      }
      return [...prev, { nodeId, label }];
    });
  }, [toast]);

  const handleToggleClassQuiz = useCallback((quiz: { id: number; title: string; nodeId?: string; nodeLabel?: string }) => {
    setSelectedClassQuizzes((prev) => {
      if (prev.some((q) => q.id === quiz.id)) {
        return prev.filter((q) => q.id !== quiz.id);
      }
      if (prev.length >= 12) {
        toast({
          title: "Límite alcanzado",
          description: "Puedes añadir máximo 12 temas específicos por clase.",
          variant: "destructive",
        });
        return prev;
      }
      return [...prev, quiz];
    });
  }, [toast]);

  const handleClearClassSelection = useCallback(() => {
    setSelectedClassNodes([]);
    setSelectedClassQuizzes([]);
  }, []);

  useEffect(() => {
    setSelectedClassNodes([]);
    setSelectedClassQuizzes([]);
    setIsClassBuilderMode(false);
  }, [categoryId, selectedGrade]);

  const { data: mapOverlay } = useQuery<any>({
    queryKey: [`/api/student/map-overlay/${categoryId}`, selectedGrade || ""],
    queryFn: async () => {
      const res = await fetch(`/api/student/map-overlay/${categoryId}?grade=${encodeURIComponent(selectedGrade || "")}`, {
        credentials: "include",
      });
      if (!res.ok) return null;
      return res.json();
    },
    enabled: !!categoryId && !isNaN(Number(categoryId)) && isStudentForOverlay,
  });

  const { data: nodeMappingsData = [] } = useQuery<any[]>({
    queryKey: [`/api/node-mappings/${categoryId}`],
    queryFn: async () => {
      const res = await fetch(`/api/node-mappings/${categoryId}`);
      if (!res.ok) return [];
      return res.json();
    },
    enabled: !!categoryId && !isNaN(Number(categoryId)),
  });

  // Fetch ALL quizzes (all categories) so guest quizzes from other categories can be shown
  const { data: allQuizzesForAdmin } = useQuery<Quiz[]>({
    queryKey: ['/api/quizzes'],
    queryFn: async () => {
      const res = await fetch('/api/quizzes');
      if (!res.ok) throw new Error('Error fetching all quizzes');
      return res.json();
    },
    // Always enabled: needed to display guest quizzes from other categories for all users
    enabled: true,
    staleTime: 5 * 60 * 1000, // 5 minutes — ensures map counts update after new quizzes are added
  });

  const [selectedVideo, setSelectedVideo] = useState<string | null>(null);
  const [miniQuizId, setMiniQuizId] = useState<number | null>(null);
  const [viewMode, setViewMode] = useState<'roadmap' | 'grid'>(initialViewMode || 'roadmap');
  const [selectedSubcategory, setSelectedSubcategory] = useState<any | null>(null);
  const [selectedNode, setSelectedNode] = useState<ArithmeticNode | null>(null);
  const cachedSubcategoryRef = useRef<any>(null);
  const cachedNodeRef = useRef<ArithmeticNode | null>(null);

  if (selectedSubcategory) {
    cachedSubcategoryRef.current = selectedSubcategory;
  }
  if (selectedNode) {
    cachedNodeRef.current = selectedNode;
  }

  const activeDialogSubcategory = selectedSubcategory || cachedSubcategoryRef.current;
  const activeDialogNode = selectedNode || cachedNodeRef.current;
  const [highlightedQuizId, setHighlightedQuizId] = useState<number | null>(null);
  const [quizSearchQuery, setQuizSearchQuery] = useState("");
  const [showMasteryDialog, setShowMasteryDialog] = useState(false);
  const [selectedTheoryQuiz, setSelectedTheoryQuiz] = useState<Quiz | null>(null);
  const [isTheoryOpen, setIsTheoryOpen] = useState(false);
  const [showPremiumModal, setShowPremiumModal] = useState(false);
  const [lockedRoutePreview, setLockedRoutePreview] = useState<MapNavigationTarget | null>(null);
  const [premiumModalData, setPremiumModalData] = useState({
    title: "Desbloquea Fórmulas y Conceptos Clave",
    description: "Accede a las fórmulas, resúmenes teóricos y propiedades del tema para estudiar y prepararte antes de cada cuestionario con AlanMath Premium."
  });

  // Fetch enrolled categories for non-premium users to govern cross-subject map navigation
  const { data: enrolledCategories = [] } = useQuery<Category[]>({
    queryKey: ["user-categories"],
    queryFn: async () => {
      const res = await fetch("/api/user/categories", { credentials: "include" });
      if (!res.ok) return [];
      const data = await res.json();
      return Array.isArray(data) ? data : [];
    },
    enabled: !!session && !session.isPremium && !isAdmin && !isTeacher,
    staleTime: 5 * 60 * 1000,
  });

  const enrolledCategoryIds = useMemo(
    () => new Set(enrolledCategories.map((c) => Number(c.id))),
    [enrolledCategories]
  );

  const canAccessCategory = (targetCatId: number) => {
    if (isAdmin) return true;
    if (isTeacher) return isTeacherCategoryUnlocked(targetCatId);
    if (session?.isPremium) return true;
    if (Number(targetCatId) === Number(categoryId)) return true;
    return enrolledCategoryIds.has(Number(targetCatId));
  };

  const handleNavigateMapTarget = (target: MapNavigationTarget) => {
    if (!canAccessCategory(target.categoryId)) {
      setLockedRoutePreview(target);
      return;
    }
    if (isTeacher && teacherProfile && !teacherProfile.isUnlimitedCategories) {
      const r = parseTeacherCategoryGradeRestriction(Number(target.categoryId), teacherProfile.effectiveAllowedCategoryGrades);
      if (r.isRestricted) {
        const reqGrade = target.grade ? String(target.grade).replace(/^grade-/i, '').trim() : null;
        const isFull = !reqGrade || reqGrade.toLowerCase() === 'full';
        const isAllowed = isFull ? r.canUseFull : r.allowedGrades.includes(reqGrade);
        if (!isAllowed) {
          const scopeLabel = formatTeacherGradeRestrictionLabel(Number(target.categoryId), teacherProfile.effectiveAllowedCategoryGrades);
          toast({
            title: "Grado no incluido en tu plan",
            description: `Tu plan actual incluye únicamente ${scopeLabel || 'los grados asignados'} en esta materia. Mejora tu plan para ver todos los grados y el Súper Mapa.`,
            variant: "destructive",
          });
          return;
        }
      }
    }
    if (Number(target.categoryId) === Number(categoryId)) {
      requestCustomizeAction(() => handleSelectGrade(target.grade));
      return;
    }
    requestCustomizeAction(() => {
      setIsExamModeForGroup(false);
      setExamTargetClassroom(null);
      setSelectedGrade(target.grade);
      const params = new URLSearchParams();
      if (target.grade) params.set('grade', target.grade);
      if (isAssignMode && assignTargetClassroom) {
        params.set('view', 'roadmap');
        params.set('assignClassroomId', String(assignTargetClassroom.id));
      }
      if (isCustomizeMode && customizeClassroom) {
        params.set('view', 'roadmap');
        params.set('customizeClassroomId', String(customizeClassroom.id));
      }
      const qs = params.toString();
      setLocation(`/category/${target.categoryId}${qs ? `?${qs}` : ''}`);
    });
  };

  const { data: fullTheoryQuiz, isLoading: loadingTheoryQuiz } = useQuery<Quiz>({
    queryKey: [`/api/quizzes/${selectedTheoryQuiz?.id}`],
    queryFn: async () => {
      const res = await fetch(`/api/quizzes/${selectedTheoryQuiz?.id}`);
      if (!res.ok) throw new Error('Error fetching quiz');
      return res.json();
    },
    enabled: !!selectedTheoryQuiz?.id && isTheoryOpen,
    staleTime: 5 * 60 * 1000,
  });

  const activeTheoryQuiz = fullTheoryQuiz || selectedTheoryQuiz;
  const theoryContent = activeTheoryQuiz?.theoryNotes;

  const handleOpenTheory = (quiz: Quiz) => {
    if (!session?.isPremium && !isTeacher && !isAdmin) {
      setPremiumModalData({
        title: "Desbloquea Fórmulas y Conceptos Clave",
        description: "Accede a las fórmulas, resúmenes teóricos y propiedades del tema para estudiar y prepararte antes de cada cuestionario con AlanMath Premium."
      });
      setShowPremiumModal(true);
      return;
    }
    setSelectedTheoryQuiz(quiz);
    setIsTheoryOpen(true);
  };

  const videoSectionRef = useRef<HTMLDivElement>(null);
  const isFirstMount = useRef(true);
  const prevViewModeRef = useRef<'roadmap' | 'grid'>(viewMode);

  // Update view mode if URL changes (e.g. back button)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const mode = params.get('view') as 'roadmap' | 'grid' | null;
    
    if (mode && mode !== viewMode) {
      setViewMode(mode);
    }

    // Scroll to top when view changes OR on first mount (unless we have a focusNode/subId to go to)
    const hasFocusNode = params.has('focusNode');
    const hasSubId = params.has('subId');
    
    if (isFirstMount.current) {
      // If it's a fresh entry (no focus/subId), scroll to top
      if (!hasFocusNode && !hasSubId) {
        window.scrollTo(0, 0);
      }
      isFirstMount.current = false;
    } else if (prevViewModeRef.current !== viewMode) {
      // If user explicitly switched view mode, scroll to top
      window.scrollTo(0, 0);
    }
    
    prevViewModeRef.current = viewMode;
  }, [window.location.search, viewMode]);

  // Reset quiz search when subcategory changes
  useEffect(() => {
    setQuizSearchQuery("");
  }, [selectedSubcategory]);

  useEffect(() => {
    if (category?.youtubeLink) {
      setSelectedVideo(prev => prev ?? category.youtubeLink ?? null);
    }
  }, [category]);

  const playVideo = (youtubeLink: string, title?: string, sourceLabel?: string) => {
    if (!youtubeLink) return;
    openVideo({
      url: youtubeLink,
      title: title || category?.name || "Video de la clase",
      sourceLabel: sourceLabel || "Video del tema",
    });
  };

  const { data: subcategories, isLoading: loadingSubcategories } = useQuery<Subcategory[]>({
    queryKey: [`/api/categories/${categoryId}/subcategories`],
    queryFn: async () => {
      const res = await fetch(`/api/admin/subcategories/by-category/${categoryId}`);
      if (!res.ok) {
        return [];
      }
      const data = await res.json();
      if (!Array.isArray(data)) {
        return [];
      }

      return data.map((sub: Subcategory) => ({
        ...sub,
        youtube_sublink: sub.youtube_sublink?.toUpperCase() === "NULL"
          ? null
          : sub.youtube_sublink?.trim() || null
      }));
    },
    enabled: !!categoryId && !isNaN(Number(categoryId)),
  });

  const { data: quizzes, isLoading: loadingQuizzes } = useQuery<Quiz[]>({
    queryKey: [`/api/categories/${categoryId}/quizzes`],
    staleTime: 5 * 60 * 1000, // 5 minutes — ensures map counts update after new quizzes are added
  });

  const friendIdParam = searchParams.get('friendId');
  const isSpectatorMode = !!friendIdParam;

  const { data: friendProfile, isLoading: loadingFriend } = useQuery<any>({
    queryKey: [`/api/social/profile/${friendIdParam}`],
    queryFn: async () => {
      const res = await fetch(`/api/social/profile/${friendIdParam}`);
      if (!res.ok) throw new Error("Error fetching friend profile");
      return res.json();
    },
    enabled: !!friendIdParam,
  });

  const { data: progress, isLoading: loadingProgress } = useQuery<QuizProgress[]>({
    queryKey: ['/api/progress', searchParams.get('user_id'), friendIdParam],
    queryFn: async () => {
      if (friendIdParam) {
        const res = await fetch(`/api/social/profile/${friendIdParam}`);
        if (!res.ok) throw new Error('Error fetching friend progress');
        const data = await res.json();
  return (data.allProgress || []).map((p: any) => ({
          id: p.id,
          quizId: p.id,
          status: p.status || 'not_started',
          score: p.score,
          completedQuestions: p.status === 'completed' ? (p.totalQuestions || 10) : 0,
          completedAt: p.completedAt
        }));
      }
      const parentUserId = searchParams.get('user_id');
      const url = parentUserId ? `/api/progress?user_id=${parentUserId}` : '/api/progress';
      const res = await fetch(url);
      if (!res.ok) throw new Error('Error fetching progress');
      return res.json();
    }
  });

  const quizzesBySubcategory = useMemo(() => {
    return Array.isArray(subcategories)
      ? subcategories.map(subcategory => ({
        ...subcategory,
        quizzes: (quizzes?.filter(quiz => quiz.subcategoryId === subcategory.id) || [])
          .sort((a: any, b: any) => (a.sortOrder || 0) - (b.sortOrder || 0)),
      }))
      : [];
  }, [subcategories, quizzes]);

  const skillTreeAllQuizzes = useMemo(() => {
    const rawQuizzes = allQuizzesForAdmin || quizzes || [];
    if (!rawQuizzes.length) return [];
    return rawQuizzes.map(q => {
      const p = progress?.find(prog => prog.quizId === q.id);
      return {
        ...q,
        status: p?.status || (q as any).userStatus || 'not_started',
        score: p?.score || (q as any).score || 0,
        completedAt: p?.completedAt || null,
        progressId: p?.id || 0
      };
    });
  }, [allQuizzesForAdmin, quizzes, progress]);

  const skillTreeProgressMap = useMemo(() => {
    const map: Record<string, 'locked' | 'available' | 'completed' | 'in_progress'> = {};
    const quizSource = allQuizzesForAdmin || quizzes || [];

    const getDynamicQuizzesForNode = (node: ArithmeticNode) => {
      const mapping = nodeMappingsData?.find(m => m.nodeId === node.id);
      const subId = mapping?.subcategoryId || node.subcategoryId;
      const additionalSubs = mapping?.additionalSubcategories || node.additionalSubcategories || [];
      const guestQuizzes = (mapping?.additionalQuizzes && mapping.additionalQuizzes.length > 0)
        ? mapping.additionalQuizzes
        : (node.additionalQuizzes || []);

      return quizSource.filter(q =>
        Number(q.subcategoryId) === Number(subId) ||
        (additionalSubs && additionalSubs.map(Number).includes(Number(q.subcategoryId))) ||
        (guestQuizzes && guestQuizzes.map(Number).includes(Number(q.id)))
      );
    };

    // Pass 1: Intrinsic Status
    currentMapNodes.forEach(node => {
      if (node.id.endsWith('mastery')) {
        map[node.id] = 'available';
        return;
      }
      const nodeQuizzes = getDynamicQuizzesForNode(node);
      if (nodeQuizzes.length > 0) {
        const completedCount = nodeQuizzes.filter(q =>
          progress?.some(p => p.quizId === q.id && p.status === 'completed')
        ).length;
        const pct = (completedCount / nodeQuizzes.length) * 100;
        
        if (pct === 100) map[node.id] = 'completed';
        else if (pct > 0) map[node.id] = 'in_progress';
        else map[node.id] = 'available';
      } else if (node.behavior !== 'container') {
        map[node.id] = 'locked';
      }
    });

    // Pass 2: Unlock Logic (Explorative Mode)
    currentMapNodes.forEach(node => {
      if (node.id.endsWith('mastery')) {
        map[node.id] = 'available';
        return;
      }
      if (map[node.id] === 'completed' || map[node.id] === 'in_progress') return;
      const hasContent = getDynamicQuizzesForNode(node).length > 0;
      if (node.behavior === 'container') {
        map[node.id] = 'available';
      } else {
        map[node.id] = hasContent ? 'available' : 'locked';
      }
    });

    // Pass 3: Container Aggregation (ignoring hidden nodes when overlay, student preview, or exam mode for group is active)
    const activeHiddenIds: string[] = isCustomizeMode && customizePreviewAsStudent
      ? customizeHiddenIds
      : isExamModeForGroup && (isTeacher || isAdmin) && Array.isArray(examClassroomMapConfig?.hiddenNodeIds)
        ? examClassroomMapConfig.hiddenNodeIds
        : isStudentForOverlay && Array.isArray(mapOverlay?.hiddenNodeIds)
          ? mapOverlay.hiddenNodeIds
          : [];
    const effectiveMapNodes = activeHiddenIds.length > 0
      ? compactMapNodesForView(currentMapNodes, activeHiddenIds).visibleNodes
      : currentMapNodes;

    effectiveMapNodes.filter(n => n.behavior === 'container').forEach(container => {
      const getFamilyDescendants = (rootId: string) => {
        const descendants: string[] = [];
        const queue = [rootId];
        const visited = new Set<string>();
        while (queue.length > 0) {
          const currentId = queue.shift()!;
          if (visited.has(currentId)) continue;
          visited.add(currentId);
          const children = effectiveMapNodes.filter(n => n.requires.includes(currentId));
          for (const child of children) {
            if (child.behavior === 'container' || child.id.endsWith('mastery')) continue;
            descendants.push(child.id);
            queue.push(child.id);
          }
        }
        return descendants;
      };

      const familyNetwork = getFamilyDescendants(container.id);
      const hasContent = getDynamicQuizzesForNode(container).length > 0;
      const intrinsicDone = hasContent ? map[container.id] === 'completed' : true;

      if (familyNetwork.length === 0) {
        if (!hasContent) map[container.id] = 'locked';
        return;
      }

      const allFamilyCompleted = familyNetwork.every(nodeId => map[nodeId] === 'completed');
      const anyFamilyActive = familyNetwork.some(nodeId => map[nodeId] !== 'locked');

      if (allFamilyCompleted && intrinsicDone) {
        map[container.id] = 'completed';
      } else if (anyFamilyActive || (hasContent && map[container.id] !== 'locked')) {
        map[container.id] = 'available';
      } else {
        map[container.id] = 'locked';
      }
    });

    return map;
  }, [currentMapNodes, nodeMappingsData, allQuizzesForAdmin, quizzes, progress, isStudentForOverlay, mapOverlay, isCustomizeMode, customizePreviewAsStudent, customizeHiddenIds, isExamModeForGroup, isTeacher, isAdmin, examClassroomMapConfig]);

  // Keep refs unified for both teacher exam overlay and student map overlay
  examHiddenNodeIdsRef.current =
    isExamModeForGroup && (isTeacher || isAdmin)
      ? Array.isArray(examClassroomMapConfig?.hiddenNodeIds)
        ? examClassroomMapConfig.hiddenNodeIds.map(String)
        : []
      : isStudentForOverlay && Array.isArray(mapOverlay?.hiddenNodeIds)
        ? mapOverlay.hiddenNodeIds.map(String)
        : [];
  skillTreeProgressMapRef.current = skillTreeProgressMap;
  studentCustomNodeQuizzesRef.current =
    mapOverlay?.customNodeQuizzes && typeof mapOverlay.customNodeQuizzes === 'object'
      ? mapOverlay.customNodeQuizzes
      : {};

  const mapTitle = useMemo(() => {
    if (selectedGrade) {
      if (isGeometry) {
        return getGeometryThemeMeta(selectedGrade, theme).title;
      }
      if (isStatistics) {
        return getStatisticsThemeMeta(selectedGrade, theme).title;
      }
      const meta = getGradeThemeMeta(selectedGrade, theme);
      if (meta) return meta.title;
    }
    if (isGeometry) return "Super Mapa de Geometría";
    if (isStatistics) return "Super Mapa de Estadística";
    if (categoryId === '3') return "Super Mapa de Trigonometría";
    if (categoryId === '6') return "Super Mapa de Ecuaciones Diferenciales";
    if (categoryId === '10') return "Super Mapa de Física Mecánica";
    if (categoryId === '16') return "Super Mapa de Geometría Analítica";
    if (categoryId === '17') return "Super Mapa de Álgebra Lineal";
    if (categoryId === '18') return "Super Mapa de Análisis de Fourier";
    if (categoryId === '23') return "Super Mapa de Cálculo Multivariado";
    if (categoryId === '24') return "Super Mapa de Circuitos Eléctricos I";
    if (categoryId === '25') return "Super Mapa de Circuitos Eléctricos II";
    return `Mapa de Habilidades: ${category?.name}`;
  }, [selectedGrade, category, theme, isGeometry, isStatistics]);

  const mapDescription = useMemo(() => {
    if (selectedGrade) {
      if (isGeometry) {
        return getGeometryThemeMeta(selectedGrade, theme).description;
      }
      if (isStatistics) {
        return getStatisticsThemeMeta(selectedGrade, theme).description;
      }
      const meta = getGradeThemeMeta(selectedGrade, theme);
      if (meta) return meta.description;
    }
    if (categoryId === '1') return "Un árbol de conocimiento diseñado para dominar la aritmética paso a paso.";
    if (categoryId === '2') return "Explora el álgebra desde sus fundamentos hasta el dominio de funciones.";
    if (categoryId === '3') return "Domina la trigonometría de cero a nivel universitario: ángulos, triángulos, círculo unitario, gráficas, identidades, ecuaciones, vectores, polares y complejos.";
    if (categoryId === '4') return "Domina el cálculo diferencial: límites, derivadas y sus aplicaciones.";
    if (categoryId === '5') return "Explora la integración: desde el área bajo la curva hasta las integrales impropias.";
    if (categoryId === '6') return "Domina las Ecuaciones Diferenciales Ordinarias a nivel universitario: fundamentos, primer y segundo orden, osciladores, Laplace, series de Frobenius, sistemas matriciales, estabilidad no lineal y métodos numéricos.";
    if (categoryId === '10') return "Domina la Física Mecánica universitaria de principio a fin: mediciones, vectores, cinemática 1D/2D con cálculo, leyes de Newton, DCL, poleas, marcos no inerciales, energía, colisiones, cuerpo rígido, momento angular, estática, máquinas simples, gravitación y oscilaciones.";
    if (categoryId === '16') return "Domina la Geometría Analítica de principio a fin: coordenadas cartesianas, segmentos, recta y forma normal de Hesse, lugares geométricos, circunferencia, parábola, elipse, hipérbola, traslación y rotación de ejes, clasificación por discriminante B² − 4AC, cónicas en polares/paramétricas y geometría del espacio ℝ³.";
    if (categoryId === '17') return "Domina el Álgebra Lineal universitaria de principio a fin: vectores en ℝⁿ, sistemas lineales, matrices, LU, determinantes, espacios vectoriales, transformaciones, ortogonalidad, mínimos cuadrados, teorema espectral, SVD y Forma Canónica de Jordan.";
    if (categoryId === '18') return "Domina el Análisis de Fourier universitario de principio a fin: ortogonalidad en L², serie trigonométrica y compleja, espectros, Parseval, circuitos con armónicos, Transformada de Fourier (CTFT), distribuciones de Dirac, filtros, modulación AM, muestreo de Nyquist–Shannon, DTFT, DFT y algoritmo FFT.";
    if (categoryId === '23') return "Domina el Cálculo Multivariado universitario de principio a fin: geometría en ℝ³, cuádricas, funciones vectoriales, derivadas parciales, gradiente, Lagrange, integrales dobles y triples, Jacobiano, campos vectoriales, Green, Stokes y Divergencia de Gauss.";
    if (categoryId === '24') return "Domina Circuitos Eléctricos I de principio a fin: ley de Ohm, Kirchhoff, divisores, Δ–Y, nodos, mallas, superposición, Thévenin y Norton, op-amps ideales, capacitores, inductores y transitorios RC, RL y RLC.";
    if (categoryId === '25') return "Domina Circuitos Eléctricos II de principio a fin: senoides, fasores, impedancia, potencia compleja, sistemas trifásicos, transformadores, resonancia, diagramas de Bode, filtros, dominio de Laplace y redes de dos puertos (cuadripolos).";
    if (categoryId === '19' || isStatistics) return "El universo de los datos, frecuencias, medidas estadísticas, muestreo y probabilidad.";
    if (categoryId === '22' || isGeometry) return "El universo de las formas, el espacio, las dimensiones, construcciones y teoremas geométricos.";
    return "";
  }, [selectedGrade, categoryId, theme, isGeometry, isStatistics]);

  const totalCategoryProgress = useMemo(() => {
    if (!quizzes) return 0;
    const normalQuizzes = quizzes.filter(q => q && !q.title.toLowerCase().includes("maestría"));
    if (normalQuizzes.length === 0) return 0;
    const completedCount = normalQuizzes.filter(q =>
      progress?.some(p => p.quizId === q.id && p.status === 'completed')
    ).length;
  return (completedCount / normalQuizzes.length) * 100;
  }, [quizzes, progress]);

  const getQuizProgress = (quizId: number) => {
    if (!progress) return null;
    return progress.find(p => p.quizId === quizId);
  };

  const calculateNodeProgress = (node: ArithmeticNode) => {
    if (!node.subcategoryId) return 0;

    // Get all quizzes in the subcategory
    // Get all quizzes in the subcategory
    let contextQuizzes = quizzes?.filter(q =>
      q.subcategoryId === node.subcategoryId ||
      (node.additionalSubcategories && node.additionalSubcategories.includes(q.subcategoryId!))
    ) || [];

    // No keyword filtering needed anymore - using unique subcategories


    if (contextQuizzes.length === 0) return 0; // If no quizzes match filter, technically 0% complete or maybe 100? Let's say 0 but 'available' status handles visual.

    const completed = progress?.filter(p =>
      contextQuizzes.some(q => q.id === p.quizId) && p.status === 'completed'
    ).length || 0;

  return (completed / contextQuizzes.length) * 100;
  };

  const getFilteredQuizzesForNode = (node: ArithmeticNode) => {
    // Debug: Check if quizzes exist
    if (!quizzes) return [];

    let contextQuizzes = quizzes.filter(q => {
      // Primary subcategory match (loose equality for string/number safety)
      const primaryMatch = node.subcategoryId && q.subcategoryId == node.subcategoryId;

      // Additional subcategories match
      const additionalMatch = node.additionalSubcategories &&
        q.subcategoryId &&
        node.additionalSubcategories.includes(Number(q.subcategoryId));

      return primaryMatch || additionalMatch;
    }) || [];

    // DEBUG: Log matches for problematic nodes
    if (['c0-polinomicas', 'c0-explog', 'c0-trigo'].includes(node.id)) {
      console.log(`[DEBUG NODE ${node.id}] Matches: ${contextQuizzes.length}. SubCat: ${node.subcategoryId}. Additional: ${node.additionalSubcategories?.join(',')}`);
    }

    // No keyword filtering needed anymore - using unique subcategories


    // Fallback: If no subcategory rules exist, return empty (standard node behavior)
    if (!node.subcategoryId && (!node.additionalSubcategories || node.additionalSubcategories.length === 0)) return [];

    return contextQuizzes;
  };

  const calculateSubcategoryProgress = (subcategoryId: number) => {
    const subcategoryQuizzes = quizzes?.filter(q => q.subcategoryId == subcategoryId) || [];
    if (subcategoryQuizzes.length === 0) return 0;

    const completed = progress?.filter(p =>
      subcategoryQuizzes.some(q => q.id === p.quizId) && p.status === 'completed'
    ).length || 0;

  return (completed / subcategoryQuizzes.length) * 100;
  };

  const handleQuizAction = (quizId: number) => {
    const parentUserId = searchParams.get('user_id');
    const params = new URLSearchParams();
    if (parentUserId) params.set('mode', 'readonly');
    
    if (selectedGrade) {
      const cleanGrade = selectedGrade.replace('grade-', '');
      params.set('grade', cleanGrade);
      sessionStorage.setItem(`active_quiz_grade_${quizId}`, cleanGrade);
      sessionStorage.setItem(`active_quiz_origin_${quizId}`, 'grade');
    } else {
      sessionStorage.removeItem(`active_quiz_grade_${quizId}`);
      sessionStorage.setItem(`active_quiz_origin_${quizId}`, 'category');
    }

    const effectiveCat = categoryId || (selectedGrade && (selectedGrade === '8' || selectedGrade === '9') ? '2' : '1');
    if (effectiveCat) params.set('origin_cat', effectiveCat);
    if (viewMode) params.set('origin_view', viewMode);

    const queryString = params.toString() ? `?${params.toString()}` : '';
    setLocation(`/quiz/${quizId}${queryString}`);
  };

  const handleTraining = (subcategoryId: number) => {
    setLocation(`/training2/${categoryId}/${subcategoryId}`);
  };

  const handleMiniStart = (quizId: number) => {
    setMiniQuizId(quizId);
  };

  const confirmMiniStart = () => {
    if (miniQuizId) {
      const params = new URLSearchParams();
      params.set('mode', 'mini');
      
      if (selectedGrade) {
        const cleanGrade = selectedGrade.replace('grade-', '');
        params.set('grade', cleanGrade);
        sessionStorage.setItem(`active_quiz_grade_${miniQuizId}`, cleanGrade);
        sessionStorage.setItem(`active_quiz_origin_${miniQuizId}`, 'grade');
      } else {
        sessionStorage.removeItem(`active_quiz_grade_${miniQuizId}`);
        sessionStorage.setItem(`active_quiz_origin_${miniQuizId}`, 'category');
      }

      const effectiveCat = categoryId || (selectedGrade && (selectedGrade === '8' || selectedGrade === '9') ? '2' : '1');
      if (effectiveCat) params.set('origin_cat', effectiveCat);
      if (viewMode) params.set('origin_view', viewMode);

      setLocation(`/quiz/${miniQuizId}?${params.toString()}`);
      setMiniQuizId(null);
    }
  };

  // Safety net: check if currently displayed map is 100% completed and award gold cup celebration if pending/missing
  const checkingMapCompletionRef = useRef(false);
  useEffect(() => {
    if (!session || session.role !== 'student') return;
    const tourStatus = (session.tourStatus as any) || {};
    const completedMaps = tourStatus.completedMaps || {};
    const mapKey = selectedGrade ? `grade-${selectedGrade}` : (categoryId || "");
    if (!mapKey || completedMaps[mapKey]) return;

    if (currentMapNodes && currentMapNodes.length > 0 && skillTreeAllQuizzes.length > 0) {
      if (checkingMapCompletionRef.current) return;

      const stats = calculateMasteryStats(
        parseInt(categoryId || "0"),
        skillTreeAllQuizzes as any,
        skillTreeAllQuizzes as any,
        nodeMappingsData,
        false,
        selectedGrade ? currentMapNodes : undefined
      );

      if (stats.goldTrophies === 1) {
        checkingMapCompletionRef.current = true;
        apiRequest('POST', '/api/user/complete-map', {
          categoryId: parseInt(categoryId || "0"),
          grade: selectedGrade || undefined
        }).then(async (res) => {
          const updatedUser = await res.json();
          queryClient.setQueryData(['/api/user'], updatedUser);
        }).catch(err => {
          console.error("Auto-complete map check in quiz-list error:", err);
          checkingMapCompletionRef.current = false;
        });
      }
    }
  }, [session, selectedGrade, categoryId, currentMapNodes, skillTreeAllQuizzes, nodeMappingsData]);

  // Only show the full-screen loader if we are missing essential data.
  // If we have cached data, we show the map immediately to preserve scroll position.
  const isLoading = (loadingCategory && !category) || 
                    (loadingSubcategories && !subcategories) || 
                    (loadingQuizzes && !quizzes) || 
                    (loadingProgress && !progress);

  // Sync dialog with URL params for navigation persistence
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const subId = params.get('subId');
    const nodeId = params.get('nodeId');
    const gradeParam = params.get('grade') || selectedGrade;

    if (nodeId) {
      // 1. Determine nodes pool: check grade nodes if grade is present, or currentMapNodes
      let targetNode: ArithmeticNode | undefined = undefined;
      if (gradeParam) {
        const gradeNodes = getGradeNodes(gradeParam, categoryId);
        targetNode = gradeNodes?.find((n: any) => n.id === nodeId);
      }
      if (!targetNode && currentMapNodes) {
        targetNode = currentMapNodes.find(n => n.id === nodeId);
      }
      // If still not found, check across all grade maps if nodeId starts with g1- ... g9-
      if (!targetNode) {
        const gradeMatch = nodeId.match(/^g([1-9])-/i);
        if (gradeMatch) {
          const gNodes = getGradeNodes(gradeMatch[1], categoryId);
          targetNode = gNodes?.find((n: any) => n.id === nodeId);
          if (targetNode && selectedGrade !== gradeMatch[1]) {
            setSelectedGrade(gradeMatch[1]);
          }
        }
      }

      if (targetNode) {
        setSelectedNode(targetNode);

        // Find or synthesize subcategory
        const mapping = nodeMappingsData?.find(m => m.nodeId === targetNode!.id);
        const targetSubId = mapping?.subcategoryId || targetNode.subcategoryId;
        let sub: any = (quizzesBySubcategory || []).find(s => s.id === targetSubId) ||
                  (subcategories || []).find(s => s.id === targetSubId);

        if (!sub) {
          sub = {
            id: Number(targetSubId) || (subId ? Number(subId) : 0),
            name: mapping?.overrideLabel || targetNode.label,
            description: targetNode.description || "Contenido personalizado",
            categoryId: parseInt(categoryId || "0"),
            quizzes: []
          };
        }
        setSelectedSubcategory(sub);
      }
    } else if (subId && subcategories) {
      const sub = subcategories.find(s => s.id === parseInt(subId));
      if (sub) {
        setSelectedSubcategory(sub);
        setSelectedNode(null);
      }
    } else if (!subId && !nodeId) {
      setSelectedSubcategory(null);
      setSelectedNode(null);
    }
  }, [location, subcategories, currentMapNodes, selectedGrade, nodeMappingsData, quizzesBySubcategory, categoryId]);

  const updateUrlState = (sub: any | null, node: any | null) => {
    const params = new URLSearchParams(window.location.search);
    if (selectedGrade) {
      params.set('grade', selectedGrade);
    }
    if (sub) {
      params.set('subId', sub.id.toString());
      if (node) params.set('nodeId', node.id);
    } else {
      params.delete('subId');
      params.delete('nodeId');
    }
    const newSearch = params.toString();
    const newPath = window.location.pathname + (newSearch ? `?${newSearch}` : '');
    window.history.replaceState({ ...window.history.state }, '', newPath);
    replaceCurrentAppRoute(newPath);
  };

  const handleNodeClick = useCallback((node: ArithmeticNode, highlightedQuizId?: number) => {
    if (node.id.endsWith('mastery')) {
      setShowMasteryDialog(true);
      return;
    }
    
    const mapping = nodeMappingsData?.find(m => m.nodeId === node.id);
    const subId = mapping?.subcategoryId || node.subcategoryId;
    const effectiveGuests = (mapping?.additionalQuizzes && mapping.additionalQuizzes.length > 0)
      ? mapping.additionalQuizzes
      : (node.additionalQuizzes || []);
    
    if (subId || effectiveGuests.length > 0) {
      // Find the actual subcategory object
      let sub = quizzesBySubcategory.find(s => s.id === subId);
      
      // If no sub found but we have guest quizzes, we might need a "virtual" subcategory or just use a dummy
      if (!sub && effectiveGuests.length > 0) {
          sub = {
              id: Number(subId) || 0,
              name: node.label,
              description: "Contenido personalizado",
              categoryId: parseInt(categoryId),
              quizzes: []
          };
      }

      if (sub) {
        setSelectedSubcategory(sub);
        setSelectedNode(node);
        updateUrlState(sub, node);
        if (highlightedQuizId) {
          setHighlightedQuizId(highlightedQuizId);
        }
      } else {
        toast({
          title: "Sección no disponible",
          description: "Esta sección aún no tiene contenido vinculado.",
          variant: "destructive"
        });
      }
    } else {
      toast({
        title: "Próximamente",
        description: "Estamos trabajando en el contenido para este módulo.",
      });
    }
  }, [nodeMappingsData, quizzesBySubcategory, categoryId, toast]);

  // Prepare Roadmap Data
  const roadmapNodes = quizzesBySubcategory.map((sub, index) => {
    const progressPercent = calculateSubcategoryProgress(sub.id);
    const isCompleted = progressPercent === 100;

    let status: 'locked' | 'available' | 'completed' = 'locked';

    if (isCompleted) {
      status = 'completed';
    } else {
      const prevSub = quizzesBySubcategory[index - 1];
      const prevProgress = prevSub ? calculateSubcategoryProgress(prevSub.id) : 100;

      if (index === 0 || prevProgress >= 100) {
        status = 'available';
      } else if (prevProgress > 0) {
        status = 'locked';
      }
    }

    if (progressPercent > 0 && status === 'locked') {
      status = 'available';
    }

    return {
      id: sub.id,
      title: sub.name,
      description: sub.description,
      status,
      type: 'subcategory' as const,
      progress: progressPercent,
      onClick: () => {
        setSelectedSubcategory(sub);
        updateUrlState(sub, null);
      }
    };
  });


  const mapBackFallback =
    isCustomizeMode && customizeClassroom
      ? `/teacher/classrooms/${customizeClassroom.id}?tab=map`
      : isExamModeForGroup && examTargetClassroom
        ? `/teacher/classrooms/${examTargetClassroom.id}`
        : isAssignMode && assignTargetClassroom
          ? `/teacher/classrooms/${assignTargetClassroom.id}`
          : isTeacher
            ? '/teacher/maps'
            : isAdmin
              ? '/admin'
              : '/dashboard';
  const handleMapBack = useSmartBack(mapBackFallback);

  const performCustomizeExit = (action: 'back' | 'exit' | 'group') => {
    if (action === 'back') {
      handleMapBack();
    } else if (action === 'exit') {
      setIsCustomizeMode(false);
      setCustomizePreviewAsStudent(false);
    } else if (action === 'group' && customizeClassroom) {
      setLocation(`/teacher/classrooms/${customizeClassroom.id}?tab=map`);
    }
  };

  const requestCustomizeAction = (callback: () => void) => {
    if (isCustomizeMode && customizeHasChanges) {
      setPendingCustomizeExitCallback(() => callback);
      return;
    }
    callback();
  };

  const requestCustomizeExit = (action: 'back' | 'exit' | 'group') => {
    requestCustomizeAction(() => performCustomizeExit(action));
  };

  if (isTeacher && !loadingTeacherProfile && teacherProfile && !isTeacherCategoryUnlocked(Number(categoryId))) {
    const isExpired = !teacherProfile.licenseActive;
  return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-2xl bg-slate-900/90 border border-amber-500/35 p-6 sm:p-8 text-center space-y-5 shadow-2xl">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-500/15 border border-amber-500/35 flex items-center justify-center">
            <Lock className="w-7 h-7 text-amber-400" />
          </div>
          <div className="space-y-2">
            <h1 className="text-xl sm:text-2xl font-black text-white">
              {isExpired ? "Licencia docente vencida" : "Mapa bloqueado por tu plan"}
            </h1>
            <p className="text-sm text-slate-400 leading-relaxed">
              {isExpired
                ? "Tu periodo de prueba gratuita o licencia docente no está vigente. Renueva tu plan para seguir explorando mapas y asignando actividades."
                : "Esta materia no está incluida en tu plan docente actual. Mejora tu suscripción para desbloquear los 15 Súper Mapas y todos los grados."}
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2.5 justify-center pt-1">
            <Button
              variant="outline"
              onClick={() => setLocation('/teacher/maps')}
              className="border-white/15 text-slate-200 hover:bg-slate-800"
            >
              Ver mis mapas
            </Button>
            <Button
              onClick={() => setLocation('/subscription')}
              className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold"
            >
              <Crown className="w-4 h-4 mr-1.5" /> Mejorar a Plan Pro
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-50 relative overflow-hidden">
      {/* Ambient Background */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] right-[-10%] w-[40%] h-[40%] bg-blue-600/10 rounded-full blur-[100px]" />
        <div className="absolute bottom-[-10%] left-[-10%] w-[40%] h-[40%] bg-purple-600/10 rounded-full blur-[100px]" />
      </div>

      <div className="container mx-auto px-4 py-8 max-w-6xl relative z-40">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="icon"
              className="rounded-full text-slate-400 hover:text-white hover:bg-white/10"
              onClick={() => requestCustomizeExit('back')}
              title={
                isCustomizeMode && customizeClassroom
                  ? `Volver a ${customizeClassroom.name}`
                  : isExamModeForGroup && examTargetClassroom
                    ? `Volver a ${examTargetClassroom.name}`
                    : isAssignMode && assignTargetClassroom
                      ? `Volver a ${assignTargetClassroom.name}`
                      : isTeacher
                        ? "Volver atrás"
                        : "Volver"
              }
            >
              <ArrowLeft className="h-6 w-6" />
            </Button>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-2xl sm:text-3xl font-bold text-white flex items-center gap-3">
                {selectedGrade === '1' ? '1° de Primaria' : selectedGrade === '2' ? '2° de Primaria' : selectedGrade === '3' ? '3° de Primaria' : selectedGrade === '4' ? '4° de Primaria' : selectedGrade === '5' ? '5° de Primaria' : selectedGrade === '6' ? '6° Grado' : selectedGrade === '7' ? '7° Grado' : selectedGrade === '8' ? '8° Grado' : selectedGrade === '9' ? '9° Grado' : selectedGrade === '10' ? '10° Grado' : selectedGrade === '11' ? '11° Grado' : (loadingCategory ? 'Cargando...' : category?.name)}
                {isAdmin && (
                  <span className="text-[10px] bg-red-600 text-white px-2 py-0.5 rounded-full animate-pulse border border-red-400">
                    DEBUG V4 ACTIVO
                  </span>
                )}
              </h1>
              {(isTeacher || isAdmin) && (
                isCustomizeMode && customizeClassroom ? (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-teal-500/20 border border-teal-400/45 text-teal-200">
                    <SlidersHorizontal className="w-3 h-3 shrink-0" />
                    Mapa de {customizeClassroom.name}
                  </span>
                ) : isExamModeForGroup && examTargetClassroom ? (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/20 border border-amber-400/45 text-amber-200">
                    <Sparkles className="w-3 h-3 shrink-0" />
                    Parcial para {examTargetClassroom.name}
                  </span>
                ) : (
                  <TooltipProvider delayDuration={450}>
                    <TeacherHint
                      content="Mapa base oficial de AlanMath (inmutable). Cada grupo puede tener su propia versión adaptada sin modificar este mapa."
                      side="bottom"
                    >
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-500/15 border border-blue-400/35 text-blue-200">
                        Mapa Oficial completo
                      </span>
                    </TeacherHint>
                  </TooltipProvider>
                )
              )}
            </div>
          </div>

          {/* Controles de Grados y Conexión de Áreas */}
          <div className="flex items-center gap-2.5 flex-wrap ml-auto justify-end">
            {(isTeacher || isAdmin) && (
              <div className="relative z-50" ref={mapGroupsMenuRef}>
                <TooltipProvider delayDuration={450}>
                  <TeacherHint
                    content="Ver qué grupos tienen este mapa y abrir Personalizar o Asignar en 1 clic."
                    side="bottom"
                    disabled={isMapGroupsMenuOpen}
                  >
                    <button
                      type="button"
                      onClick={() => setIsMapGroupsMenuOpen((prev) => !prev)}
                      className={cn(
                        "h-9 px-3 rounded-xl text-xs font-bold border transition-all flex items-center gap-1.5 cursor-pointer backdrop-blur-md shadow-sm",
                        assignedClassroomsForMap.length > 0
                          ? "bg-emerald-500/15 border-emerald-400/45 text-emerald-200 hover:bg-emerald-500/25 hover:text-white"
                          : "bg-slate-900/80 border-white/15 text-slate-300 hover:bg-slate-800 hover:text-white"
                      )}
                    >
                      <Users className="w-3.5 h-3.5 shrink-0" />
                      <span>Grupos ({assignedClassroomsForMap.length})</span>
                      <ChevronDown
                        className={cn(
                          "w-3.5 h-3.5 shrink-0 transition-transform",
                          isMapGroupsMenuOpen && "rotate-180"
                        )}
                      />
                    </button>
                  </TeacherHint>
                </TooltipProvider>

                <AnimatePresence>
                  {isMapGroupsMenuOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 6, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 6, scale: 0.98 }}
                      transition={{ duration: 0.14 }}
                      className="absolute right-0 mt-2 w-72 sm:w-80 rounded-2xl bg-slate-950/95 border border-white/15 shadow-2xl backdrop-blur-xl p-3 z-50"
                    >
                      <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-white/10">
                        <span className="text-xs font-extrabold text-white flex items-center gap-1.5">
                          <Users className="w-3.5 h-3.5 text-emerald-400" />
                          Grupos con este mapa
                        </span>
                        <Badge className="bg-emerald-500/20 text-emerald-300 border-emerald-500/30 text-[10px]">
                          {assignedClassroomsForMap.length}
                        </Badge>
                      </div>

                      {assignedClassroomsForMap.length === 0 ? (
                        <div className="py-4 text-center space-y-2.5">
                          <p className="text-xs text-slate-400">
                            Ningún grupo tiene esta materia asignada todavía.
                          </p>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setIsMapGroupsMenuOpen(false);
                              requestCustomizeAction(() => setLocation('/teacher/classrooms'));
                            }}
                            className="h-7 text-[11px] border-cyan-500/40 text-cyan-200 hover:bg-cyan-500/20"
                          >
                            Ir a Mis Grupos →
                          </Button>
                        </div>
                      ) : (
                        <div className="space-y-2 max-h-64 overflow-y-auto overscroll-contain pr-0.5">
                          {assignedClassroomsForMap.map((cls: any) => {
                            const catNum = Number(categoryId);
                            const currentGradeKey = selectedGrade ? selectedGrade.replace(/^grade-/i, '').trim() : '';
                            const customList: any[] = Array.isArray(cls.mapCustomizations) ? cls.mapCustomizations : [];
                            const matchedCfg = customList.find(
                              (cfg) =>
                                Number(cfg.categoryId) === catNum &&
                                String(cfg.grade || '').replace(/^grade-/i, '').trim() === currentGradeKey
                            );
                            const hCount = Number(matchedCfg?.hiddenCount || 0);
                            const rCount = Number(matchedCfg?.requiredCount || 0);
                            const isGrpCustom = hCount > 0 || rCount > 0;
                            const statusParts: string[] = [];
                            if (hCount > 0) statusParts.push(`${hCount} oculto${hCount === 1 ? '' : 's'}`);
                            if (rCount > 0) statusParts.push(`★ ${rCount}`);
                            const grpStatusLabel = isGrpCustom ? `Personalizado · ${statusParts.join(' · ')}` : 'Mapa completo';

                            const openGroupMode = (previewStudent: boolean) => {
                              setIsMapGroupsMenuOpen(false);
                              requestCustomizeAction(() => {
                                setCustomizeClassroom(cls);
                                setIsCustomizeMode(true);
                                setCustomizePreviewAsStudent(previewStudent);
                                setIsAssignMode(false);
                                setIsExamModeForGroup(false);
                                setExamTargetClassroom(null);
                                setIsClassBuilderMode(false);
                              });
                            };

                            return (
                            <div
                              key={cls.id}
                              className={cn(
                                "rounded-xl p-2.5 border space-y-2 transition-colors",
                                isGrpCustom
                                  ? "bg-teal-950/35 border-teal-400/40"
                                  : cls.matchesGrade
                                    ? "bg-emerald-950/35 border-emerald-400/35"
                                    : "bg-slate-900/80 border-white/10"
                              )}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <div className="min-w-0 flex-1 space-y-0.5">
                                  <div className="font-bold text-xs text-white truncate flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setIsMapGroupsMenuOpen(false);
                                        requestCustomizeAction(() => setLocation(`/teacher/classrooms/${cls.id}`));
                                      }}
                                      className="truncate hover:text-cyan-300 transition cursor-pointer text-left"
                                      title={`Abrir grupo ${cls.name}`}
                                    >
                                      {cls.name}
                                    </button>
                                    {cls.grade && (
                                      <span
                                        className={cn(
                                          "text-[9.5px] px-1.5 py-0.5 rounded-full font-bold shrink-0 border",
                                          cls.matchesGrade
                                            ? "bg-emerald-500/25 text-emerald-200 border-emerald-400/40"
                                            : "bg-slate-800 text-slate-300 border-white/10"
                                        )}
                                      >
                                        {/^grado\s+/i.test(String(cls.grade).trim()) ? cls.grade : `Grado ${cls.grade}`}
                                      </span>
                                    )}
                                  </div>
                                  <div className="flex items-center gap-1.5 flex-wrap text-[10px]">
                                    <span className="text-slate-400">
                                      {cls.studentCount ?? 0} alumno{(cls.studentCount ?? 0) === 1 ? '' : 's'}
                                    </span>
                                    <span className="text-slate-600">·</span>
                                    <span className={isGrpCustom ? "text-teal-300 font-bold" : "text-slate-400"}>
                                      {grpStatusLabel}
                                    </span>
                                  </div>
                                </div>
                              </div>

                              <div className="grid grid-cols-2 gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => openGroupMode(true)}
                                  className="h-7 px-2 rounded-lg text-[10.5px] font-bold bg-cyan-500/15 border border-cyan-400/35 text-cyan-200 hover:bg-cyan-500/30 hover:text-white flex items-center justify-center gap-1 cursor-pointer"
                                  title={`Ver exactamente cómo ve este mapa ${cls.name}`}
                                >
                                  <Eye className="w-3 h-3 shrink-0" />
                                  Ver vista
                                </button>
                                <button
                                  type="button"
                                  onClick={() => openGroupMode(false)}
                                  className="h-7 px-2 rounded-lg text-[10.5px] font-bold bg-teal-500/15 border border-teal-400/35 text-teal-200 hover:bg-teal-500/30 hover:text-white flex items-center justify-center gap-1 cursor-pointer"
                                  title={`Personalizar qué nodos ve ${cls.name}`}
                                >
                                  <SlidersHorizontal className="w-3 h-3 shrink-0" />
                                  Editar
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setIsMapGroupsMenuOpen(false);
                                    requestCustomizeAction(() => {
                                      setAssignTargetClassroom(cls);
                                      setIsAssignMode(true);
                                      setIsCustomizeMode(false);
                                      setIsExamModeForGroup(false);
                                      setExamTargetClassroom(null);
                                      setIsClassBuilderMode(false);
                                    });
                                  }}
                                  className="h-7 px-2 rounded-lg text-[10.5px] font-bold bg-emerald-500/15 border border-emerald-400/35 text-emerald-200 hover:bg-emerald-500/30 hover:text-white flex items-center justify-center gap-1 cursor-pointer"
                                  title={`Asignar actividades a ${cls.name}`}
                                >
                                  <UserPlus className="w-3 h-3 shrink-0" />
                                  Asignar
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setIsMapGroupsMenuOpen(false);
                                    requestCustomizeAction(() => {
                                      if (examTargetClassroom?.id !== cls.id) {
                                        setSelectedExamNodeIds([]);
                                        setSelectedExamQuizzes([]);
                                      }
                                      setExamTargetClassroom(cls);
                                      setIsExamModeForGroup(true);
                                      setIsCustomizeMode(false);
                                      setIsAssignMode(false);
                                      setIsClassBuilderMode(false);
                                    });
                                  }}
                                  className="h-7 px-2 rounded-lg text-[10.5px] font-bold bg-amber-500/15 border border-amber-400/35 text-amber-200 hover:bg-amber-500/30 hover:text-white flex items-center justify-center gap-1 cursor-pointer"
                                  title={`Armar parcial visual para ${cls.name}`}
                                >
                                  <Sparkles className="w-3 h-3 shrink-0" />
                                  Parcial
                                </button>
                              </div>
                            </div>
                            );
                          })}
                        </div>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}
            {(() => {
              const activeArea = detectMapArea(categoryId, category?.name);
              if (!activeArea) return null;
  return (
                <MapGradeAreaToolbar
                  area={activeArea}
                  selectedGrade={selectedGrade}
                  onNavigateTarget={handleNavigateMapTarget}
                  canAccessCategory={canAccessCategory}
                  menuZIndexClass="z-50"
                  isGirlSecondGrade={isFeminineTheme(theme)}
                />
              );
            })()}
          </div>
        </div>
      </div>

      {/* Only show video in Grid mode */}
      {viewMode === 'grid' && selectedVideo && (
        <div ref={videoSectionRef} className="w-full max-w-4xl mx-auto mb-10 rounded-2xl overflow-hidden shadow-2xl border border-white/10 bg-black">
          <VideoEmbed youtubeLink={selectedVideo} />
        </div>
      )}

      {isLoading ? (
        <div className="flex flex-col items-center justify-center min-h-[500px] space-y-6">
          <div className="relative w-20 h-20">
            <div className="absolute inset-0 rounded-full border-4 border-blue-500/20 animate-pulse"></div>
            <div className="absolute inset-0 rounded-full border-t-4 border-blue-500 animate-spin"></div>
            <MapIcon className="absolute inset-0 m-auto h-8 w-8 text-blue-400 animate-bounce" />
          </div>
          <div className="text-center space-y-2">
            <h3 className="text-xl font-bold text-white">Cargando Mapa...</h3>
            <p className="text-slate-400">Preparando tu camino de aprendizaje</p>
          </div>
        </div>
      ) : (
        <>
          {/* Banner de Modo Espectador */}
          {isSpectatorMode && friendProfile?.user && (
            <div className="mb-6 p-4 sm:p-5 rounded-3xl bg-gradient-to-r from-blue-950/80 via-slate-900/90 to-purple-950/80 border border-blue-500/30 shadow-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 backdrop-blur-md animate-in fade-in slide-in-from-top-2">
              <div className="flex items-center gap-3.5">
                <div className="relative shrink-0">
                  <div className="w-12 h-12 rounded-2xl overflow-hidden bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center font-bold text-white text-lg border-2 border-white/20 shadow-lg">
                    {friendProfile.user.avatar ? (
                      <img src={friendProfile.user.avatar} alt={friendProfile.user.name} className="w-full h-full object-cover" />
                    ) : (
                      friendProfile.user.name.charAt(0).toUpperCase()
                    )}
                  </div>
                  <div className="absolute -bottom-1 -right-1 p-1 bg-cyan-500 rounded-full border-2 border-slate-950 text-slate-950 shadow">
                    <Eye className="w-3 h-3" />
                  </div>
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-extrabold text-white text-base tracking-tight">
                      Modo Espectador • Mapa de {friendProfile.user.name}
                    </h3>
                    <Badge className="bg-cyan-500/20 text-cyan-300 border-cyan-500/30 text-[10px] font-bold">
                      Solo Lectura
                    </Badge>
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Observa el progreso y los nodos conquistados por tu amigo en tiempo real.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto">
                <Button
                  size="sm"
                  variant="outline"
                  className="border-white/10 bg-slate-900/80 hover:bg-slate-800 text-slate-200 text-xs rounded-xl"
                  onClick={() => setLocation('/social')}
                >
                  <ArrowLeft className="w-3.5 h-3.5 mr-1.5" />
                  Volver a Amigos
                </Button>
              </div>
            </div>
          )}

          {viewMode === 'roadmap' ? (
            ['1', '2', '3', '4', '5', '6', '10', '16', '17', '18', '19', '22', '23', '24', '25'].includes(categoryId) ? (
              <SkillTreeView
                key={selectedGrade ? `grade-${selectedGrade}` : `category-${categoryId}`}
                nodes={currentMapNodes}
                allQuizzes={skillTreeAllQuizzes}
                title={mapTitle}
                description={mapDescription}
                progressMap={skillTreeProgressMap}
                isAdmin={isAdmin}
                isTeacher={isTeacher}
                isSpectatorMode={isSpectatorMode}
                canExploreAllNodes={canExploreAllNodes}
                isClassBuilderMode={isClassBuilderMode}
                onToggleClassBuilderMode={() => {
                  if (isClassBuilderMode) {
                    setIsClassBuilderMode(false);
                    return;
                  }
                  requestCustomizeAction(() => {
                    setIsCustomizeMode(false);
                    setCustomizePreviewAsStudent(false);
                    setIsExamModeForGroup(false);
                    setExamTargetClassroom(null);
                    setIsAssignMode(false);
                    setIsClassBuilderMode(true);
                  });
                }}
                isAssignMode={isAssignMode}
                assignTargetClassroom={assignTargetClassroom}
                queuedAssignQuizzes={queuedAssignQuizzes}
                onOpenAssignMode={() => {
                  requestCustomizeAction(() => {
                    setIsClassBuilderMode(false);
                    setIsCustomizeMode(false);
                    setCustomizePreviewAsStudent(false);
                    setIsExamModeForGroup(false);
                    setExamTargetClassroom(null);
                    if (assignTargetClassroom) {
                      setIsAssignMode(true);
                    } else {
                      setGroupPickerIntent('assign');
                      setIsGroupPickerOpen(true);
                    }
                  });
                }}
                onExitAssignMode={() => setIsAssignMode(false)}
                onChangeAssignGroup={() => {
                  setGroupPickerIntent('assign');
                  setIsGroupPickerOpen(true);
                }}
                onRemoveQueuedAssignQuiz={(qid) =>
                  setQueuedAssignQuizzes((prev) => prev.filter((q) => q.id !== qid))
                }
                onClearQueuedAssignQuizzes={() => setQueuedAssignQuizzes([])}
                onConfirmQueuedAssignments={() => {
                  if (queuedAssignQuizzes.length === 0) return;
                  setQuickAssignFromBatch(true);
                  setQuickAssignQuizzes(queuedAssignQuizzes.map((q) => ({ id: q.id, title: q.title })));
                }}
                isCustomizeMode={isCustomizeMode}
                customizePreviewAsStudent={customizePreviewAsStudent}
                customizeTool={customizeTool}
                customizeClassroom={customizeClassroom}
                customizeMapLabel={
                  selectedGrade
                    ? `${category?.name || 'Mapa'} · Grado ${selectedGrade.replace(/^grade-/i, '')}°`
                    : `${category?.name || 'Mapa'} · Súper Mapa`
                }
                customizeGroupExpectedGrade={(() => {
                  if (!customizeClassroom?.grade) return null;
                  const gMatch = String(customizeClassroom.grade).match(/\b(1[01]|[1-9])\b/);
                  const gNum = gMatch ? gMatch[1] : null;
                  if (!gNum || !getAllowedGradesForCategory(Number(categoryId)).includes(gNum)) return null;
                  const cleanCur = selectedGrade ? selectedGrade.replace(/^grade-/i, '') : null;
                  return cleanCur !== gNum ? gNum : null;
                })()}
                onSwitchCustomizeToExpectedGrade={() => {
                  const gMatch = String(customizeClassroom?.grade || '').match(/\b(1[01]|[1-9])\b/);
                  if (gMatch) requestCustomizeAction(() => handleSelectGrade(gMatch[1]));
                }}
                customizeHiddenIds={customizeHiddenIds}
                customizeRequiredIds={customizeRequiredIds}
                isSavingCustomize={saveCustomizeMapMutation.isPending}
                customizeHasChanges={customizeHasChanges}
                onOpenCustomizeMode={() => {
                  setIsClassBuilderMode(false);
                  setIsAssignMode(false);
                  setIsExamModeForGroup(false);
                  setExamTargetClassroom(null);
                  if (customizeClassroom) {
                    setIsCustomizeMode(true);
                    setCustomizePreviewAsStudent(false);
                  } else {
                    setGroupPickerIntent('customize');
                    setIsGroupPickerOpen(true);
                  }
                }}
                onExitCustomizeMode={() => requestCustomizeExit('exit')}
                onBackToCustomizeClassroom={() => requestCustomizeExit('group')}
                onChangeCustomizeGroup={() => {
                  requestCustomizeAction(() => {
                    setGroupPickerIntent('customize');
                    setIsGroupPickerOpen(true);
                  });
                }}
                onToggleCustomizeNode={handleToggleCustomizeNode}
                onChangeCustomizeTool={setCustomizeTool}
                onToggleCustomizePreview={() => setCustomizePreviewAsStudent((prev) => !prev)}
                onResetCustomize={() => {
                  setCustomizeHiddenIds([]);
                  setCustomizeRequiredIds([]);
                  setCustomizeHasChanges(true);
                }}
                onSaveCustomize={() => saveCustomizeMapMutation.mutate()}
                selectedClassNodes={selectedClassNodes}
                onToggleClassNode={handleToggleClassNode}
                selectedClassQuizzes={selectedClassQuizzes}
                onRemoveClassQuiz={(qid) => setSelectedClassQuizzes((prev) => prev.filter((q) => q.id !== qid))}
                onClearClassSelection={handleClearClassSelection}
                onLaunchClassAssistant={() => {
                  const quizSource = allQuizzesForAdmin || quizzes || [];
                  const resolvedNodeQuizIdSet = new Set<number>();

                  const collectFromNodeRecursive = (startNode: ArithmeticNode, visited: Set<string>) => {
                    if (visited.has(startNode.id)) return;
                    visited.add(startNode.id);

                    const mapping = nodeMappingsData?.find((m) => m.nodeId === startNode.id);
                    const subId = mapping?.subcategoryId || startNode.subcategoryId;
                    const addSubs: number[] = Array.isArray(mapping?.additionalSubcategories)
                      ? mapping.additionalSubcategories.map(Number)
                      : Array.isArray(startNode.additionalSubcategories)
                        ? startNode.additionalSubcategories.map(Number)
                        : [];
                    const guestIds: number[] =
                      Array.isArray(mapping?.additionalQuizzes) && mapping.additionalQuizzes.length > 0
                        ? mapping.additionalQuizzes.map(Number)
                        : Array.isArray(startNode.additionalQuizzes)
                          ? startNode.additionalQuizzes.map(Number)
                          : [];

                    for (const gid of guestIds) {
                      if (Number.isFinite(gid)) resolvedNodeQuizIdSet.add(gid);
                    }
                    for (const q of quizSource) {
                      const qSub = Number(q.subcategoryId);
                      if ((subId && qSub === Number(subId)) || (Number.isFinite(qSub) && addSubs.includes(qSub))) {
                        resolvedNodeQuizIdSet.add(Number(q.id));
                      }
                    }

                    if (startNode.behavior === 'container') {
                      const children = currentMapNodes.filter(
                        (child) => Array.isArray(child.requires) && child.requires.includes(startNode.id)
                      );
                      for (const child of children) {
                        if (!child.id.endsWith('mastery')) {
                          collectFromNodeRecursive(child, visited);
                        }
                      }
                    }
                  };

                  for (const sel of selectedClassNodes) {
                    const nodeObj = currentMapNodes.find((n) => n.id === sel.nodeId);
                    if (nodeObj) {
                      collectFromNodeRecursive(nodeObj, new Set<string>());
                    }
                  }
                  const draft = {
                    categoryId: Number(categoryId || 0) || null,
                    categoryName: category?.name || mapTitle,
                    gradeLevel: selectedGrade ? selectedGrade.replace('grade-', '') : null,
                    nodes: selectedClassNodes,
                    quizzes: selectedClassQuizzes,
                    nodeQuizIds: Array.from(resolvedNodeQuizIdSet),
                    createdAt: Date.now(),
                  };
                  sessionStorage.setItem('teacher_class_builder_draft', JSON.stringify(draft));
                  setLocation('/teacher/class-assistant?fromMap=1');
                }}
                subcategories={subcategories}
                categoryId={parseInt(categoryId || "0")}
                nodeMappings={nodeMappingsData || []}
                allQuizzesForAdmin={allQuizzesForAdmin || []}
                gradeLevel={selectedGrade}
                onNodeClick={handleNodeClick}
                mapOverlay={
                  isExamModeForGroup && (isTeacher || isAdmin) && examClassroomMapConfig
                    ? {
                        hasOverlay:
                          (examClassroomMapConfig.hiddenNodeIds?.length || 0) > 0 ||
                          (examClassroomMapConfig.requiredNodeIds?.length || 0) > 0,
                        hiddenNodeIds: examClassroomMapConfig.hiddenNodeIds || [],
                        requiredNodeIds: examClassroomMapConfig.requiredNodeIds || [],
                        customNodeQuizzes: examClassroomMapConfig.customNodeQuizzes || {},
                        customQuizzesMeta: [],
                      }
                    : mapOverlay
                }
                externalExamBuilderMode={isExamModeForGroup}
                onExternalExamBuilderModeChange={(active) => {
                  if (active) {
                    requestCustomizeAction(() => {
                      setIsExamModeForGroup(true);
                      setIsAssignMode(false);
                      setIsCustomizeMode(false);
                      setCustomizePreviewAsStudent(false);
                      setIsClassBuilderMode(false);
                    });
                  } else {
                    setIsExamModeForGroup(false);
                    setExamTargetClassroom(null);
                  }
                }}
                examTargetClassroom={examTargetClassroom}
                teacherClassroomsForExam={
                  assignedClassroomsForMap.length > 0
                    ? assignedClassroomsForMap
                    : Array.isArray(teacherClassroomsData?.classrooms)
                      ? teacherClassroomsData.classrooms
                      : []
                }
                onChangeExamClassroom={() => {
                  setGroupPickerIntent('exam');
                  setIsGroupPickerOpen(true);
                }}
                onBackToExamClassroom={() => {
                  if (examTargetClassroom) {
                    setLocation(`/teacher/classrooms/${examTargetClassroom.id}`);
                  }
                }}
                onExamAssignedToClassroom={(cid) => {
                  setIsExamModeForGroup(false);
                  setExamTargetClassroom(null);
                  setSelectedExamNodeIds([]);
                  setSelectedExamQuizzes([]);
                  setLocation(`/teacher/classrooms/${cid}?tab=assignments`);
                }}
                selectedExamNodeIds={selectedExamNodeIds}
                selectedExamQuizzes={selectedExamQuizzes}
                onToggleExamWholeNode={(nodeId) => handleToggleExamWholeNode(nodeId)}
                onRemoveExamTopic={handleRemoveExamTopic}
                onClearExamSelection={handleClearExamSelection}
              />
            ) : (
              <RoadmapView
                nodes={roadmapNodes}
                title={`Camino al Éxito: ${category?.name}`}
                description="Cada paso que das te acerca más a dominar la materia. ¡Sigue avanzando, completa los desafíos y construye tu conocimiento paso a paso!"
              />
            )
          ) : (
            <div className="space-y-10">
              {quizzesBySubcategory.length > 0 && (
                <section className="space-y-8">
                  <h2 className="text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-cyan-400 flex items-center gap-3">
                    <BookOpen className="h-6 w-6 text-blue-400" />
                    Tus Materias
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {quizzesBySubcategory.map(subcategory => {
                      const progressPercentage = calculateSubcategoryProgress(subcategory.id);

  return (
                        <Card
                          key={subcategory.id}
                          className="bg-slate-900/80 border-slate-800 hover:border-blue-500/30 hover:shadow-lg hover:shadow-blue-500/10 transition-all duration-300 group"
                        >
                          <CardHeader className="pb-3">
                            <div className="flex justify-between items-start gap-2">
                              <div>
                                <CardTitle className="text-lg font-bold text-slate-200 group-hover:text-blue-400 transition-colors">
                                  {subcategory.name}
                                </CardTitle>
                                <CardDescription className="text-sm text-slate-500">
                                  {subcategory.quizzes.length} cuestionario(s)
                                </CardDescription>
                              </div>
                              <Badge variant="outline" className="bg-blue-500/10 text-blue-400 border-blue-500/20">
                                {progressPercentage.toFixed(0)}%
                              </Badge>
                            </div>
                          </CardHeader>
                          <CardContent className="space-y-4">
                            {/* Custom Gradient Progress Bar */}
                            <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-gradient-to-r from-blue-500 to-cyan-400 transition-all duration-500 ease-out"
                                style={{ width: `${progressPercentage}%` }}
                              />
                            </div>

                            <p className="text-sm text-slate-400 line-clamp-2 min-h-[2.5em]">
                              {subcategory.description || 'Sin descripción disponible.'}
                            </p>
                            <div className="flex flex-col gap-2 pt-2">
                              <div className="flex flex-col sm:flex-row gap-2">
                                <Button
                                  variant="default"
                                  size="sm"
                                  className="flex-1 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white font-medium shadow-lg shadow-blue-500/20 border-0 transition-all duration-300"
                                  onClick={() => handleTraining(subcategory.id)}
                                >
                                  <Dumbbell className="h-4 w-4 mr-2" />
                                  Entrenar
                                </Button>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="flex-1 border-slate-700 text-slate-300 hover:text-white hover:bg-slate-800 hover:border-slate-600 transition-all duration-300"
                                  onClick={() => {
                                    document.getElementById(`subcategory-${subcategory.id}`)?.scrollIntoView({
                                      behavior: 'smooth'
                                    });
                                  }}
                                >
                                  <ListChecks className="h-4 w-4 mr-2" />
                                  Ver Tests
                                </Button>
                              </div>

                              {subcategory.youtube_sublink && (
                                <Button
                                  size="sm"
                                  className="w-full bg-red-600/10 hover:bg-red-600/20 text-red-400 border border-red-600/20 transition-all duration-300"
                                  onClick={() => playVideo(subcategory.youtube_sublink!, subcategory.name, "Video del tema")}
                                >
                                  <Youtube className="h-4 w-4 mr-2" />
                                  Ver Video del Tema
                                </Button>
                              )}
                            </div>
                          </CardContent>
                        </Card>
                      );
                    })}
                  </div>
                </section>
              )}

              {quizzesBySubcategory.map(subcategory => (
                <section
                  key={`quizzes-${subcategory.id}`}
                  id={`subcategory-${subcategory.id}`}
                  className="bg-slate-900/30 rounded-2xl border border-white/5 overflow-hidden"
                >
                  <div className="px-6 py-5 border-b border-white/5 bg-slate-900/50 flex items-center gap-4">
                    <div className="p-2.5 bg-blue-500/10 rounded-xl">
                      <ListChecks className="h-6 w-6 text-blue-400" />
                    </div>
                    <div className="flex-1">
                      <h3 className="text-xl font-bold text-white">
                        {subcategory.name}
                      </h3>
                      <p className="text-sm text-slate-400 mt-0.5">
                        {subcategory.description}
                      </p>
                    </div>
                  </div>

                  <div className="p-6">
                    {subcategory.quizzes.length > 0 ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        {subcategory.quizzes.map(quiz => {
                          const quizProgress = getQuizProgress(quiz.id);
                          const status = quizProgress?.status || 'not_started';
                          const progressPercentage = quizProgress ?
                            calculatePercentage(quizProgress.completedQuestions, quiz.totalQuestions) : 0;

  return (
                            <QuizCard
                              key={quiz.id}
                              id={quiz.id}
                              title={quiz.title}
                              description={quiz.description}
                              questionCount={quiz.totalQuestions}
                              timeLimit={quiz.timeLimit}
                              difficulty={quiz.difficulty}
                              status={status}
                              progress={progressPercentage}
                              completedQuestions={quizProgress?.completedQuestions}
                              score={quizProgress?.score}
                              onStart={() => handleQuizAction(quiz.id)}
                              onContinue={() => handleQuizAction(quiz.id)}
                              onRetry={() => handleQuizAction(quiz.id)}
                              onMiniStart={() => handleMiniStart(quiz.id)}
                              onOpenTheory={() => handleOpenTheory(quiz)}
                              videoAction={
                                <SmartVideoButton
                                  targetType="quiz"
                                  targetId={quiz.id}
                                  targetTitle={quiz.title}
                                  ownUrl={quiz.youtubeLink}
                                  inheritedUrl={null}
                                  categoryId={categoryId}
                                  isAdmin={isAdmin}
                                  label="Video"
                                />
                              }
                              isPremium={session?.isPremium}
                              className="bg-slate-800/40 border-white/5 hover:bg-slate-800/60 hover:border-blue-500/20 transition-all"
                            />
                          );
                        })}
                      </div>
                    ) : (
                      <div className="text-center py-8 text-slate-500 italic">
                        No hay cuestionarios disponibles en este tema.
                      </div>
                    )}
                  </div>
                </section>
              ))}
            </div>
          )}
        </>
      )}

      {/* Subcategory/Node Details Dialog */}
      <Dialog open={!!selectedSubcategory} onOpenChange={(open) => {
        if (!open) {
          setSelectedSubcategory(null);
          setSelectedNode(null);
          setHighlightedQuizId(null);
          updateUrlState(null, null);
        }
      }}>
        <DialogContent className="theme-node-dialog bg-slate-900 border-white/10 text-slate-200 max-w-2xl max-h-[85vh] flex flex-col p-0 overflow-hidden w-[95vw] sm:w-full" onOpenAutoFocus={(e) => e.preventDefault()} tabIndex={-1}>
          {activeDialogSubcategory && (() => {
            const dialogMapping = activeDialogNode ? nodeMappingsData?.find(m => m.nodeId === activeDialogNode.id) : null;
            const dialogSubId = Number(dialogMapping?.subcategoryId || activeDialogNode?.subcategoryId || activeDialogSubcategory?.id || 0);
            const liveDialogSub = dialogSubId > 0 ? subcategories?.find((s: Subcategory) => Number(s.id) === dialogSubId) : null;
            const dialogSubTitle = activeDialogNode
              ? (dialogMapping?.overrideLabel || activeDialogNode.label)
              : (liveDialogSub?.name || activeDialogSubcategory?.name || "");
            const dialogSubYoutube = liveDialogSub?.youtube_sublink ?? activeDialogSubcategory?.youtube_sublink ?? null;

            // Compute FULL unfiltered node quizzes so Exam auto-consolidation/de-consolidation and Assign "+ Todo el nodo" never lose items during search
            let baseNodeQuizzes: Quiz[] = [];
            if (activeDialogNode) {
              const subId = dialogMapping?.subcategoryId || activeDialogNode.subcategoryId;
              const additionalSubs = dialogMapping?.additionalSubcategories || activeDialogNode.additionalSubcategories || [];
              const guestQuizIds = (dialogMapping?.additionalQuizzes && dialogMapping.additionalQuizzes.length > 0)
                ? dialogMapping.additionalQuizzes
                : (activeDialogNode.additionalQuizzes || []);

              const quizSource = allQuizzesForAdmin || quizzes || [];

              baseNodeQuizzes = quizSource.filter((q: Quiz) => {
                const qId = Number(q.id);
                const qSubId = q.subcategoryId ? Number(q.subcategoryId) : null;
                const targetSubId = subId ? Number(subId) : null;

                const isGuest = guestQuizIds && guestQuizIds.map(Number).includes(qId);
                const isMain = targetSubId !== null && qSubId === targetSubId;
                const isExtra = additionalSubs && additionalSubs.map(Number).includes(qSubId as number);

                return isGuest || isMain || isExtra;
              }).sort((a: any, b: any) => (a.sortOrder || 0) - (b.sortOrder || 0));
            } else {
              baseNodeQuizzes = activeDialogSubcategory.quizzes || [];
            }

            const overlayCustomIds: number[] =
              activeDialogNode && mapOverlay?.customNodeQuizzes?.[activeDialogNode.id]
                ? mapOverlay.customNodeQuizzes[activeDialogNode.id].map(Number)
                : [];
            const overlayCustomQuizzes: any[] =
              overlayCustomIds.length > 0 && Array.isArray(mapOverlay?.customQuizzesMeta)
                ? mapOverlay.customQuizzesMeta
                    .filter((q: any) => overlayCustomIds.includes(Number(q.id)))
                    .map((q: any) => ({ ...q, _isTeacherCustom: true }))
                : [];
            const existingIds = new Set(overlayCustomQuizzes.map((q: any) => Number(q.id)));
            const allNodeQuizzes: Quiz[] = [
              ...overlayCustomQuizzes,
              ...baseNodeQuizzes.filter((q: any) => !existingIds.has(Number(q.id))),
            ];
            const quizzesForSub: Quiz[] = allNodeQuizzes.filter((q: Quiz) =>
              q.title.toLowerCase().includes(quizSearchQuery.toLowerCase())
            );

  return (
            <>
              <DialogHeader className="pl-4 sm:pl-6 pr-14 sm:pr-14 pt-4 sm:pt-6 pb-2 shrink-0">
                <div className="flex items-start justify-between gap-3 mb-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="p-2 bg-blue-500/10 rounded-lg theme-dialog-icon shrink-0">
                      <ListChecks className="h-6 w-6 text-blue-400 theme-dialog-icon-svg" />
                    </div>
                    <DialogTitle className="text-xl font-bold text-white leading-tight">
                      {dialogSubTitle}
                    </DialogTitle>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 flex-wrap justify-end">
                    {isExamModeForGroup && activeDialogNode && allNodeQuizzes.length > 0 && (() => {
                      const coveringContainerId = getCoveringExamContainerId(activeDialogNode.id);
                      const isWholeNodeInExam =
                        selectedExamNodeIds.includes(activeDialogNode.id) || Boolean(coveringContainerId);
                      return (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleToggleExamWholeNode(activeDialogNode.id, allNodeQuizzes);
                          }}
                          className={cn(
                            "h-8 px-2.5 rounded-lg text-xs font-bold border transition-all flex items-center gap-1.5 cursor-pointer shrink-0",
                            isWholeNodeInExam
                              ? "bg-amber-500 text-slate-950 border-amber-300 shadow-[0_0_12px_rgba(245,158,11,0.45)]"
                              : "bg-amber-500/15 text-amber-200 border-amber-400/45 hover:bg-amber-500/30 hover:text-white"
                          )}
                          title={
                            coveringContainerId
                              ? "Incluido dentro de su unidad completa. Haz clic para excluir este tema."
                              : "Incluir todos los cuestionarios de este tema en el parcial"
                          }
                        >
                          {isWholeNodeInExam ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                          <span>
                            {coveringContainerId
                              ? "En unidad completa"
                              : isWholeNodeInExam
                                ? "Tema completo"
                                : `Todo el tema (${allNodeQuizzes.length})`}
                          </span>
                        </button>
                      );
                    })()}
                    {(isTeacher || isAdmin) && isAssignMode && assignTargetClassroom && allNodeQuizzes.length > 0 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setQueuedAssignQuizzes((prev) => {
                            const existing = new Set(prev.map((p) => p.id));
                            const toAdd = allNodeQuizzes
                              .filter((q) => !existing.has(Number(q.id)))
                              .map((q) => ({ id: Number(q.id), title: q.title, nodeLabel: dialogSubTitle }));
                            return [...prev, ...toAdd];
                          });
                          toast({
                            title: "Nodo añadido a la lista",
                            description: `${allNodeQuizzes.length} actividad(es) listas para asignar a ${assignTargetClassroom.name}.`,
                          });
                        }}
                        className="h-8 px-2.5 rounded-lg text-xs font-bold border transition-all flex items-center gap-1.5 cursor-pointer shrink-0 bg-emerald-500/15 text-emerald-300 border-emerald-400/40 hover:bg-emerald-500/30 hover:text-white"
                        title={`Añadir todos los cuestionarios de este nodo para asignar a ${assignTargetClassroom.name}`}
                      >
                        <UserPlus className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">+ Todo el nodo</span>
                      </button>
                    )}
                    {(isTeacher || isAdmin) && activeDialogNode && (() => {
                      const isNodeSelected = selectedClassNodes.some((n) => n.nodeId === activeDialogNode.id);
  return (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleToggleClassNode(activeDialogNode.id, dialogSubTitle);
                          }}
                          className={cn(
                            "h-8 px-2.5 rounded-lg text-xs font-bold border transition-all flex items-center gap-1.5 cursor-pointer shrink-0",
                            isNodeSelected
                              ? "bg-indigo-600 text-white border-indigo-400 shadow-[0_0_12px_rgba(99,102,241,0.45)]"
                              : "bg-indigo-500/10 text-indigo-300 border-indigo-500/35 hover:bg-indigo-500/25 hover:text-white"
                          )}
                          title="Incluir este nodo completo en el Asistente IA de Clase"
                        >
                          {isNodeSelected ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                          <span className="hidden sm:inline">{isNodeSelected ? "Nodo en clase" : "Nodo a la clase"}</span>
                        </button>
                      );
                    })()}
                    {dialogSubId > 0 && (
                      <SmartVideoButton
                        targetType="subcategory"
                        targetId={dialogSubId}
                        targetTitle={dialogSubTitle}
                        ownUrl={dialogSubYoutube}
                        categoryId={categoryId}
                        isAdmin={isAdmin}
                        label="Video del tema"
                      />
                    )}
                  </div>
                </div>
                <DialogDescription className="text-slate-400">
                  {activeDialogNode ? activeDialogNode.description : activeDialogSubcategory?.description}
                  {isAdmin && activeDialogNode && (
                    <div className="mt-1 text-[10px] text-blue-500 font-mono bg-blue-500/5 p-1 rounded inline-block">
                      DEBUG: Node:{activeDialogNode.id} | Sub:{activeDialogNode.subcategoryId} | Guests:{(nodeMappingsData?.find(m => m.nodeId === activeDialogNode.id)?.additionalQuizzes || []).join(',')}
                    </div>
                  )}
                </DialogDescription>
              </DialogHeader>

              <div className="flex-1 overflow-y-auto min-h-0 px-3 sm:px-6 pb-4 sm:pb-6">
                <div className="space-y-4">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                    <Input
                      placeholder={`Buscar en ${activeDialogSubcategory.name}...`}
                      value={quizSearchQuery}
                      onChange={(e) => setQuizSearchQuery(e.target.value)}
                      className="pl-9 bg-slate-950/50 border-slate-800 text-slate-200 placeholder:text-slate-600 focus:ring-blue-500/50 h-9 text-sm"
                    />
                  </div>

                  {(() => {
                  if (quizzesForSub.length === 0 && isAdmin) {
                    console.warn(`[DEBUG] No se encontraron cuestionarios para el nodo ${selectedNode?.id}. Intentando fallback...`);
                  }

                  if (quizzesForSub.length === 0) {
  return (
                      <div className="text-center py-12 text-slate-500">
                        <Ban className="h-12 w-12 mx-auto mb-3 opacity-20" />
                        <p>No hay cuestionarios disponibles.</p>
                      </div>
                    );
                  }

  return (
                    <div className="grid grid-cols-1 gap-3">
                      {quizzesForSub.map((quiz: Quiz) => {
                        const quizProgress = getQuizProgress(quiz.id);
                        const isCompleted = quizProgress?.status === 'completed';
                        const isHighlighted = quiz.id === highlightedQuizId;
                        const coveringContainerId =
                          isExamModeForGroup && activeDialogNode
                            ? getCoveringExamContainerId(activeDialogNode.id)
                            : null;
                        const isWholeNodeInExam =
                          isExamModeForGroup &&
                          !!activeDialogNode &&
                          (selectedExamNodeIds.includes(activeDialogNode.id) || Boolean(coveringContainerId));
                        const isIndividualQuizInExam =
                          isExamModeForGroup && !isWholeNodeInExam && selectedExamQuizzes.some((q) => q.id === Number(quiz.id));
                        const isQuizInExam = isWholeNodeInExam || isIndividualQuizInExam;

  return (
                          <div
                            key={quiz.id}
                            ref={(el) => {
                              if (isHighlighted && el) {
                                setTimeout(() => el.scrollIntoView({ behavior: 'smooth', block: 'center' }), 100);
                              }
                            }}
                            className={cn(
                              "theme-node-quiz-card group flex flex-col gap-2.5 sm:gap-3 p-3 sm:p-4 rounded-xl transition-all",
                              isHighlighted
                                ? "is-highlighted bg-blue-500/20 border-blue-500/50 shadow-[0_0_20px_rgba(59,130,246,0.3)] ring-1 ring-blue-400"
                                : isWholeNodeInExam
                                  ? "bg-amber-500/10 border border-amber-400/50"
                                  : isIndividualQuizInExam
                                    ? "bg-violet-500/10 border border-violet-400/50"
                                    : "bg-slate-800/40 border border-white/5 hover:bg-slate-800/60 hover:border-blue-500/30 hover:shadow-[0_0_15px_-3px_rgba(59,130,246,0.15)]"
                            )}
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex items-center gap-3">
                                <div className={`h-10 w-10 rounded-full flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform ${isCompleted ? 'bg-green-500/20 text-green-400' : 'bg-blue-500/20 text-blue-400'}`}>
                                  {isCompleted ? <CheckCircle2 className="h-5 w-5" /> : <BookOpen className="h-5 w-5" />}
                                </div>
                                <div>
                                  <h4 className={cn("font-semibold text-sm line-clamp-2 flex items-center gap-2 flex-wrap", isHighlighted ? "text-blue-100" : "text-slate-200")}>
                                    <span>{quiz.title}</span>
                                    {(quiz as any)._isTeacherCustom && (
                                      <span className="text-[9px] px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 font-bold uppercase tracking-wider shrink-0">
                                        Actividad de tu Profe
                                      </span>
                                    )}
                                  </h4>
                                  <p className="text-xs text-slate-500 line-clamp-none">{quiz.description}</p>
                                </div>
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-y-2 gap-x-1.5 mt-auto pt-2 border-t border-white/5">
                              <span
                                className={cn(
                                  "text-[10px] px-2 py-0.5 rounded-full font-medium uppercase tracking-wider shrink-0 max-w-[100px] sm:max-w-none truncate",
                                  quiz.difficulty === 'Fácil' || quiz.difficulty?.toUpperCase() === 'BEGINNER' || quiz.difficulty?.toUpperCase() === 'EASY'
                                    ? 'bg-green-500/10 text-green-400 border border-green-500/20'
                                    : quiz.difficulty === 'Medio' || quiz.difficulty?.toUpperCase() === 'INTERMEDIATE' || quiz.difficulty?.toUpperCase() === 'MEDIUM' || quiz.difficulty?.toUpperCase() === 'INTERMEDIATE_LOW'
                                      ? 'bg-yellow-500/10 text-yellow-400 border border-yellow-500/20'
                                      : 'bg-red-500/10 text-red-400 border border-red-500/20'
                                )}
                                title={quiz.difficulty}
                              >
                                {quiz.difficulty === 'INTERMEDIATE_HIGH' ? 'Int. Alto' :
                                 quiz.difficulty === 'INTERMEDIATE_LOW' ? 'Int. Bajo' :
                                 quiz.difficulty === 'INTERMEDIATE' ? 'Medio' :
                                 quiz.difficulty === 'BEGINNER' ? 'Fácil' :
                                 quiz.difficulty === 'ADVANCED' ? 'Avanzado' :
                                 quiz.difficulty}
                              </span>

                              <div className="flex flex-col items-end gap-1 shrink-0 ml-auto">
                                {!isSpectatorMode && isCompleted && quizProgress?.score !== undefined && (
                                  <span className="text-xs font-bold text-white mr-1 opacity-90">
                                    Nota: {quizProgress.score.toFixed(1)}/10
                                  </span>
                                )}
                                {isSpectatorMode && isCompleted && (
                                  <span className="text-xs font-bold text-emerald-400 mr-1 flex items-center gap-1">
                                    <CheckCircle2 className="w-3.5 h-3.5" /> Superado
                                  </span>
                                )}
                                {!isCompleted && (quizProgress?.completedQuestions || 0) > 0 && !isSpectatorMode && (
                                  <span className="text-xs font-medium text-yellow-500 mr-1 opacity-90">
                                    Progreso: {quizProgress?.completedQuestions}
                                  </span>
                                )}
                                <div className="flex items-center flex-wrap justify-end gap-1.5 sm:gap-2 shrink-0">
                                  {isExamModeForGroup && activeDialogNode && (
                                    <button
                                      type="button"
                                      className={cn(
                                        "h-7 px-2.5 text-xs font-bold rounded-lg border transition-all flex items-center gap-1 shrink-0 cursor-pointer select-none",
                                        isWholeNodeInExam
                                          ? "bg-amber-500 text-slate-950 border-amber-300 shadow-[0_0_10px_rgba(245,158,11,0.35)]"
                                          : isQuizInExam
                                            ? "bg-violet-600 text-white border-violet-400 shadow-[0_0_10px_rgba(167,139,250,0.4)]"
                                            : "bg-violet-500/15 border-violet-400/45 text-violet-200 hover:bg-violet-500/30 hover:text-white"
                                      )}
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleToggleExamQuiz(
                                          { id: Number(quiz.id), title: quiz.title },
                                          activeDialogNode.id,
                                          dialogSubTitle,
                                          allNodeQuizzes
                                        );
                                      }}
                                      title={
                                        coveringContainerId
                                          ? "Incluido dentro de su unidad completa. Usa 'En unidad completa' arriba para excluir este tema o desmarca la unidad en el mapa."
                                          : isWholeNodeInExam
                                            ? "Incluido como parte del tema completo. Haz clic para quitar solo este cuestionario."
                                            : isQuizInExam
                                              ? (isTeacher || isAdmin)
                                                ? "Quitar este cuestionario del parcial"
                                                : "Quitar este cuestionario del simulacro"
                                              : (isTeacher || isAdmin)
                                                ? "Añadir solo este cuestionario al parcial"
                                                : "Añadir solo este cuestionario al simulacro"
                                      }
                                    >
                                      {isQuizInExam ? <Check className="w-3.5 h-3.5 shrink-0" /> : <Plus className="w-3.5 h-3.5 shrink-0" />}
                                      <span>
                                        {isQuizInExam
                                          ? (isTeacher || isAdmin) ? "En parcial" : "En simulacro"
                                          : (isTeacher || isAdmin) ? "Al parcial" : "Al simulacro"}
                                      </span>
                                    </button>
                                  )}
                                  {(isTeacher || isAdmin) && (() => {
                                    const isQueued = queuedAssignQuizzes.some((q) => q.id === Number(quiz.id));
  return (
                                      <>
                                        {isAssignMode && assignTargetClassroom && (
                                          <button
                                            type="button"
                                            className={cn(
                                              "h-7 px-2.5 text-xs font-bold rounded-lg border transition-all flex items-center gap-1 shrink-0 cursor-pointer select-none",
                                              isQueued
                                                ? "bg-emerald-600 text-white border-emerald-400 shadow-[0_0_10px_rgba(16,185,129,0.4)]"
                                                : "bg-emerald-500/15 border-emerald-400/45 text-emerald-200 hover:bg-emerald-500/30 hover:text-white"
                                            )}
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              handleToggleQueuedAssignQuiz({
                                                id: Number(quiz.id),
                                                title: quiz.title,
                                                nodeLabel: dialogSubTitle,
                                              });
                                            }}
                                            title={`Seleccionar para asignar en lote a ${assignTargetClassroom.name}`}
                                          >
                                            {isQueued ? <Check className="w-3.5 h-3.5 shrink-0" /> : <Plus className="w-3.5 h-3.5 shrink-0" />}
                                            <span>{isQueued ? "En lista" : "Seleccionar"}</span>
                                          </button>
                                        )}
                                        <button
                                          type="button"
                                          className="h-7 px-2.5 text-xs font-bold rounded-lg border transition-all flex items-center gap-1 shrink-0 cursor-pointer select-none bg-slate-900/90 border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/20 hover:text-white"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            setQuickAssignFromBatch(false);
                                            setQuickAssignQuizzes([{ id: Number(quiz.id), title: quiz.title }]);
                                          }}
                                          title="Asignar este cuestionario a un grupo o a estudiantes individuales"
                                        >
                                          <UserPlus className="w-3.5 h-3.5 shrink-0" />
                                          <span>Asignar</span>
                                        </button>
                                      </>
                                    );
                                  })()}
                                  {(isTeacher || isAdmin) && (() => {
                                    const isQuizSelected = selectedClassQuizzes.some((q) => q.id === quiz.id);
  return (
                                      <button
                                        type="button"
                                        className={cn(
                                          "h-7 px-2 text-xs font-semibold rounded-lg border transition-all flex items-center gap-1 shrink-0 cursor-pointer select-none",
                                          isQuizSelected
                                            ? "bg-cyan-600 text-white border-cyan-400 shadow-[0_0_10px_rgba(6,182,212,0.4)]"
                                            : "bg-slate-900/90 border-cyan-500/35 text-cyan-300 hover:bg-cyan-500/20 hover:text-white"
                                        )}
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleToggleClassQuiz({
                                            id: quiz.id,
                                            title: quiz.title,
                                            nodeId: activeDialogNode?.id,
                                            nodeLabel: dialogSubTitle,
                                          });
                                        }}
                                        title="Adjuntar este tema específico al Asistente IA de Clase"
                                      >
                                        {isQuizSelected ? <Check className="w-3.5 h-3.5 shrink-0" /> : <Plus className="w-3.5 h-3.5 shrink-0" />}
                                        <span className="hidden sm:inline">{isQuizSelected ? "En la clase" : "A la clase"}</span>
                                      </button>
                                    );
                                  })()}
                                  {/* Botón de Video YouTube (hereda del tema si el quiz no tiene propio; visible vacío solo para admin) */}
                                  <SmartVideoButton
                                    targetType="quiz"
                                    targetId={quiz.id}
                                    targetTitle={quiz.title}
                                    ownUrl={quiz.youtubeLink}
                                    inheritedUrl={null}
                                    categoryId={categoryId}
                                    isAdmin={isAdmin}
                                    label="Video"
                                  />
                                  {/* Botón Fórmulas y Conceptos Clave */}
                                  <button
                                    type="button"
                                    className="h-7 px-2.5 text-xs font-semibold rounded-lg bg-slate-900/90 border border-indigo-500/30 text-indigo-300 hover:bg-indigo-500/25 hover:text-white hover:border-indigo-400/50 transition-all flex items-center gap-1 shrink-0 cursor-pointer select-none"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleOpenTheory(quiz);
                                    }}
                                    title={(session?.isPremium || isTeacher || isAdmin) ? "Consultar fórmulas y conceptos clave del tema" : "Fórmulas y conceptos clave (Función Premium)"}
                                  >
                                    <BookOpen className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                                    <span className="hidden sm:inline">Fórmulas</span>
                                    {!session?.isPremium && !isTeacher && !isAdmin && (
                                      <Crown className="w-3 h-3 text-amber-400 drop-shadow-[0_0_4px_rgba(251,191,36,0.5)] ml-0.5 shrink-0" />
                                    )}
                                  </button>

                                  {!isCompleted && !searchParams.get('user_id') && !isSpectatorMode && !isTeacher && (
                                    <Button
                                      size="sm"
                                      className="h-7 px-2 text-xs bg-slate-700 hover:bg-slate-600 text-white border border-slate-600 shrink-0"
                                      onClick={(e) => handleMiniStart(quiz.id)}
                                    >
                                      Mini
                                    </Button>
                                  )}

                                  {isSpectatorMode ? (
                                    <Button
                                      size="sm"
                                      disabled
                                      className="h-7 px-2.5 sm:px-3 text-xs font-semibold bg-slate-800 text-slate-400 border border-white/5 opacity-80 cursor-not-allowed shrink-0"
                                    >
                                      {isCompleted ? 'Superado por tu amigo ✅' : 'Pendiente ⏳'}
                                    </Button>
                                  ) : isTeacher ? (
                                    <Button
                                      size="sm"
                                      className="h-7 px-2.5 sm:px-3 text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white shrink-0 gap-1"
                                      onClick={() => {
                                        if (selectedGrade) {
                                          const cleanGrade = selectedGrade.replace('grade-', '');
                                          sessionStorage.setItem(`active_quiz_grade_${quiz.id}`, cleanGrade);
                                          sessionStorage.setItem(`active_quiz_origin_${quiz.id}`, 'grade');
                                        } else {
                                          sessionStorage.removeItem(`active_quiz_grade_${quiz.id}`);
                                          sessionStorage.setItem(`active_quiz_origin_${quiz.id}`, 'category');
                                        }
                                        const params = new URLSearchParams();
                                        if (selectedGrade) params.set('grade', selectedGrade.replace('grade-', ''));
                                        if (categoryId) params.set('origin_cat', categoryId);
                                        if (viewMode) params.set('origin_view', viewMode);
                                        const qs = params.toString();
                                        setLocation(`/quiz/${quiz.id}${qs ? `?${qs}` : ''}`);
                                      }}
                                    >
                                      <Eye className="w-3.5 h-3.5" />
                                      Ver Cuestionario
                                    </Button>
                                  ) : (
                                    <Button
                                      size="sm"
                                      className={`h-7 px-2.5 sm:px-3 text-xs font-medium shrink-0 ${isCompleted ? 'bg-green-600 hover:bg-green-700 text-white' : 'bg-blue-600 hover:bg-blue-700 text-white'}`}
                                      onClick={() => {
                                        if (isCompleted && quizProgress) {
                                          const parentUserId = searchParams.get('user_id');
                                          const resParams = new URLSearchParams();
                                          if (parentUserId) resParams.set('user_id', parentUserId);
                                          if (selectedGrade) {
                                            const cleanGrade = selectedGrade.replace('grade-', '');
                                            resParams.set('grade', cleanGrade);
                                            sessionStorage.setItem(`active_quiz_grade_${quiz.id}`, cleanGrade);
                                            sessionStorage.setItem(`active_quiz_origin_${quiz.id}`, 'grade');
                                          } else {
                                            sessionStorage.removeItem(`active_quiz_grade_${quiz.id}`);
                                            sessionStorage.setItem(`active_quiz_origin_${quiz.id}`, 'category');
                                          }
                                          const effectiveCat = categoryId || (selectedGrade && (selectedGrade === '8' || selectedGrade === '9') ? '2' : '1');
                                          if (effectiveCat) resParams.set('origin_cat', effectiveCat);
                                          if (viewMode) resParams.set('origin_view', viewMode);
                                          const qs = resParams.toString();
                                          const resultUrl = `/results/${quizProgress.id}${qs ? `?${qs}` : ''}`;
                                          setLocation(resultUrl);
                                        } else {
                                          handleQuizAction(quiz.id);
                                        }
                                      }}
                                    >
                                      {isCompleted ? 'Ver Resultados' : (quizProgress?.completedQuestions || 0) > 0 ? 'Continuar' : 'Comenzar'}
                                    </Button>
                                  )}
                                </div>
                                {/* ── Botón Vista Previa (solo admin) ── */}
                                {isAdmin && (
                                  <PreviewToggleButton quiz={quiz} />
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  );
                })()}
              </div>
            </div>
          </>
          );
          })()}
      </DialogContent>
      </Dialog>

      <Dialog open={!!miniQuizId} onOpenChange={(open) => !open && setMiniQuizId(null)}>
        <DialogContent className="bg-slate-900 border-white/10 text-slate-200" onOpenAutoFocus={(e) => e.preventDefault()} tabIndex={-1}>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-yellow-500">
              <AlertTriangle className="h-5 w-5" />
              Versión Mini del Cuestionario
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
          <DialogFooter className="gap-3 sm:gap-0 mt-4">
            <Button onClick={() => setMiniQuizId(null)} className="bg-slate-800 text-slate-200 hover:bg-slate-700 hover:text-white border border-slate-700">
              Cancelar
            </Button>
            <Button className="bg-yellow-600 hover:bg-yellow-700 text-white" onClick={confirmMiniStart}>
              Sí, iniciar versión Mini
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Mastery Congratulations Dialog */}
      <Dialog open={showMasteryDialog} onOpenChange={setShowMasteryDialog}>
        <DialogContent className="bg-slate-950 border-yellow-500/30 text-slate-200 max-w-md overflow-hidden p-0 rounded-3xl">
          <div className="relative p-8 flex flex-col items-center text-center overflow-hidden">
            {/* Celebratory Background Particles (Simplified) */}
            <div className="absolute inset-0 pointer-events-none">
              <motion.div
                animate={{
                  scale: [1, 1.2, 1],
                  opacity: [0.1, 0.3, 0.1],
                }}
                transition={{ duration: 4, repeat: Infinity }}
                className="absolute top-[-20%] left-[-20%] w-[140%] h-[140%] bg-gradient-to-br from-yellow-500/10 via-purple-500/10 to-blue-500/10 rounded-full blur-3xl"
              />
            </div>

            <motion.div
              initial={{ scale: 0, rotate: -20 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: "spring", damping: 12 }}
              className="relative mb-6"
            >
              <div className="absolute inset-0 bg-yellow-400/20 blur-2xl rounded-full" />
              <div className="relative w-24 h-24 bg-gradient-to-b from-yellow-300 to-yellow-600 rounded-full flex items-center justify-center shadow-[0_0_40px_rgba(234,179,8,0.4)] border-4 border-yellow-200/50">
                <Crown className="w-12 h-12 text-white drop-shadow-lg" />
              </div>
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
                className="absolute -inset-2 border-2 border-dashed border-yellow-500/30 rounded-full"
              />
            </motion.div>

            <motion.h2
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-3xl font-black text-white mb-2 tracking-tight"
            >
              {totalCategoryProgress >= 100 ? '¡ERES UN MAESTRO!' : 'CAMINO A LA MAESTRÍA'}
            </motion.h2>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="text-slate-300 mb-8 leading-relaxed"
            >
              {totalCategoryProgress >= 100 ? (
                <>Has completado todo el camino de <span className="text-yellow-400 font-bold">{category?.name}</span>. Tu dedicación y esfuerzo te han llevado a la cima.</>
              ) : (
                <>
                  Estás progresando en <span className="text-yellow-400 font-bold">{category?.name}</span>.
                  {totalCategoryProgress < 50 ? (
                    <div className="mt-2 bg-blue-500/10 border border-blue-500/20 p-3 rounded-xl text-blue-200 text-sm">
                      <p>💡 <strong>Recomendación:</strong> Te falta más de la mitad del contenido. Sería ideal completar más cuestionarios antes de este entrenamiento avanzado.</p>
                    </div>
                  ) : (
                    <div className="mt-2 bg-yellow-500/10 border border-yellow-500/20 p-3 rounded-xl text-yellow-200 text-sm">
                      <p>🏁 <strong>Sugerencia:</strong> ¡Ya te falta poco! Puedes entrenar ahora, pero te recomendamos terminar los temas pendientes para dominar la materia.</p>
                    </div>
                  )}
                </>
              )}
            </motion.p>

            <div className="flex flex-col gap-3 w-full relative z-10">
              <Button
                className="w-full h-14 rounded-2xl bg-gradient-to-r from-yellow-500 via-orange-500 to-yellow-600 hover:from-yellow-400 hover:to-yellow-500 text-white font-bold text-lg shadow-[0_10px_30px_rgba(234,179,8,0.3)] border-0 transition-transform hover:scale-[1.02] active:scale-[0.98]"
                onClick={() => {
                  setShowMasteryDialog(false);
                  setLocation(`/training/${categoryId}`);
                }}
              >
                <Gamepad2 className="w-5 h-5 mr-3" />
                Entrenamiento Maestro
              </Button>

              <Button
                variant="ghost"
                className="w-full text-slate-400 hover:text-white hover:bg-white/5"
                onClick={() => setShowMasteryDialog(false)}
              >
                Volver al mapa
              </Button>
            </div>

            {/* Confetti-like icons */}
            <motion.div
              animate={{
                y: [0, -20, 0],
                opacity: [0.5, 1, 0.5],
              }}
              transition={{ duration: 3, repeat: Infinity }}
              className="absolute top-10 right-10 text-yellow-500"
            >
              <Sparkles className="w-6 h-6" />
            </motion.div>
            <motion.div
              animate={{
                y: [0, -15, 0],
                opacity: [0.3, 0.8, 0.3],
              }}
              transition={{ duration: 4, repeat: Infinity, delay: 1 }}
              className="absolute bottom-20 left-10 text-blue-400"
            >
              <Trophy className="w-5 h-5" />
            </motion.div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Map Completion Celebration Overlay */}
      {session?.tourStatus && (
        (selectedGrade && (session.tourStatus as any).completedMaps?.[`grade-${selectedGrade}`] === 'pending_celebration') ||
        (!selectedGrade && (session.tourStatus as any).completedMaps?.[categoryId || ""] === 'pending_celebration')
      ) && (
        <MapCompletionCelebration
          categoryId={parseInt(categoryId || "0")}
          gradeLevel={selectedGrade}
          initialCredits={(session.hintCredits || 0) - getCreditConfig(categoryId, selectedGrade).mapCompletion} // Subtracting mapCompletion since DB already added it, so count-up looks correct!
        />
      )}

      {/* Modal Puente Orientativo para Grados / Materias Premium */}
      <GradeRoutePreviewDialog
        target={lockedRoutePreview}
        onClose={() => setLockedRoutePreview(null)}
        onUpgradePremium={() => {
          const preview = lockedRoutePreview;
          setPremiumModalData({
            title: preview ? `Desbloquea ${preview.title}` : "Desbloquea Todos los Grados y Materias",
            description:
              preview?.summary ||
              "Con AlanMath Premium accedes sin límites a todos los grados de 1° a 11°, todas las áreas y todas las materias universitarias.",
          });
          setShowPremiumModal(true);
        }}
      />

      {/* Modal de Invitación a Premium */}
      <PremiumUpgradeModal
        open={showPremiumModal}
        onOpenChange={setShowPremiumModal}
        title={premiumModalData.title}
        description={premiumModalData.description}
      />

      {/* Panel Lateral Deslizable: Fórmulas y Conceptos Clave */}
      <Sheet open={isTheoryOpen} onOpenChange={setIsTheoryOpen}>
        <SheetContent 
          side="right" 
          overlayClassName="z-[190] bg-black/60 backdrop-blur-sm"
          className="w-full sm:max-w-xl md:max-w-2xl bg-slate-950/95 border-l border-white/10 text-slate-100 p-0 flex flex-col shadow-2xl backdrop-blur-2xl z-[200]"
        >
          {/* Header del Sheet */}
          <div className="p-6 border-b border-white/10 bg-gradient-to-r from-slate-900 via-indigo-950/40 to-slate-900 shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-500/20 to-purple-500/20 border border-indigo-400/30 flex items-center justify-center text-indigo-400 shadow-lg shadow-indigo-500/10 shrink-0">
                <BookOpen className="w-5 h-5 text-indigo-400" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-bold text-white tracking-tight truncate">
                    Fórmulas y Conceptos Clave
                  </h3>
                  <Badge variant="outline" className="bg-indigo-500/10 border-indigo-500/30 text-indigo-300 text-[10px] px-1.5 py-0 font-medium">
                    Guía Previa
                  </Badge>
                </div>
                <p className="text-xs text-slate-400 truncate mt-0.5">
                  {activeTheoryQuiz?.title || "Cuestionario de Matemáticas"}
                </p>
              </div>
            </div>
          </div>

          {/* Contenido scrolleable */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {loadingTheoryQuiz ? (
              <div className="flex flex-col items-center justify-center py-20 text-slate-400 space-y-3">
                <Loader2 className="w-8 h-8 text-indigo-400 animate-spin" />
                <p className="text-sm">Cargando guía de estudio...</p>
              </div>
            ) : theoryContent && theoryContent.trim().length > 0 ? (
              <div className="space-y-4">
                <div className="p-3 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-200 text-xs flex items-start gap-2.5">
                  <Sparkles className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
                  <span>
                    Revisa este resumen teórico antes de comenzar para repasar las fórmulas esenciales y abordar cada pregunta con mayor confianza.
                  </span>
                </div>
                <div className="bg-slate-900/60 p-6 rounded-2xl border border-white/5 shadow-inner">
                  <AIMarkdown 
                    content={theoryContent} 
                    className="prose-invert text-slate-200 text-sm leading-relaxed max-w-none [&_h1]:text-white [&_h2]:text-white [&_h3]:text-indigo-200 [&_h3]:font-bold [&_h3]:text-base [&_h3]:mt-6 [&_h3]:mb-2 [&_hr]:border-white/10 [&_hr]:my-4 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_li]:my-1.5 [&_strong]:text-indigo-300 [&_blockquote]:border-l-2 [&_blockquote]:border-indigo-400 [&_blockquote]:bg-indigo-500/10 [&_blockquote]:py-2 [&_blockquote]:px-4 [&_blockquote]:rounded-r-xl [&_p]:my-2.5 [&_.katex]:text-indigo-200 [&_.katex-display]:my-3 [&_.katex-display]:overflow-x-auto [&_.katex-display]:py-1" 
                  />
                </div>
              </div>
            ) : (
              /* Estado amigable cuando aún no hay fórmulas cargadas */
              <div className="flex flex-col items-center justify-center text-center py-10 px-4 space-y-6">
                <div className="relative">
                  <div className="absolute inset-0 bg-gradient-to-tr from-indigo-500/30 via-purple-500/20 to-amber-500/20 blur-2xl rounded-full" />
                  <div className="relative w-20 h-20 rounded-3xl bg-gradient-to-tr from-slate-900 to-indigo-950 border border-indigo-500/30 flex items-center justify-center shadow-xl">
                    <Sparkles className="w-10 h-10 text-indigo-400 animate-pulse" />
                  </div>
                </div>

                <div className="space-y-2 max-w-md">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/30 text-indigo-300 text-xs font-semibold">
                    <Clock className="w-3.5 h-3.5" />
                    Próximamente disponible
                  </div>
                  <h4 className="text-xl font-bold text-white">
                    Fórmulas y Conceptos en Preparación
                  </h4>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    Estamos redactando el formulario condensado y las definiciones teóricas para este cuestionario (<span className="text-indigo-300 font-medium">{activeTheoryQuiz?.title}</span>).
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Footer con botón de cerrar y comenzar */}
          <div className="p-4 border-t border-white/10 bg-slate-900/50 flex justify-between items-center shrink-0">
            <Button 
              variant="ghost"
              size="sm"
              className="h-9 px-4 text-xs font-semibold rounded-xl border border-white/15 bg-slate-800 text-slate-200 hover:bg-slate-700 hover:text-white hover:border-white/30 transition-all shadow-md active:scale-95"
              onClick={() => setIsTheoryOpen(false)}
            >
              Cerrar Guía
            </Button>
            {activeTheoryQuiz && !isSpectatorMode && (
              <Button
                size="sm"
                className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium shadow-lg shadow-indigo-500/20"
                onClick={() => {
                  setIsTheoryOpen(false);
                  handleQuizAction(activeTheoryQuiz.id);
                }}
              >
                <PlayCircle className="w-4 h-4 mr-1.5" />
                {isTeacher ? "Ver Cuestionario" : "Comenzar Cuestionario"}
              </Button>
            )}
          </div>
        </SheetContent>
      </Sheet>

      {/* Pick Group Dialog to enter Visual Map Assign Mode */}
      {(isTeacher || isAdmin) && (
        <TeacherQuickAssignDialog
          mode="pick-group"
          intent={groupPickerIntent}
          filterClassrooms={
            groupPickerIntent === 'customize' || groupPickerIntent === 'exam'
              ? assignedClassroomsForMap
              : undefined
          }
          isOpen={isGroupPickerOpen}
          onClose={() => setIsGroupPickerOpen(false)}
          onSelectGroup={(cls) => {
            if (groupPickerIntent === 'customize') {
              setCustomizeClassroom(cls);
              setIsCustomizeMode(true);
              setCustomizePreviewAsStudent(false);
              setIsAssignMode(false);
              setIsExamModeForGroup(false);
              setIsClassBuilderMode(false);
              toast({
                title: `Personalizando mapa: ${cls.name}`,
                description: 'Toca nodos en el mapa para ocultarlos/mostrarlos o marcar metas, y luego pulsa Guardar.',
              });
              return;
            }
            if (groupPickerIntent === 'exam') {
              if (examTargetClassroom?.id !== cls.id) {
                setSelectedExamNodeIds([]);
                setSelectedExamQuizzes([]);
              }
              setExamTargetClassroom(cls);
              setIsExamModeForGroup(true);
              setIsCustomizeMode(false);
              setIsAssignMode(false);
              setIsClassBuilderMode(false);
              toast({
                title: `Armando parcial para: ${cls.name}`,
                description: 'Toca un nodo en el mapa para elegir cuestionarios o incluir todo el tema.',
              });
              return;
            }
            setAssignTargetClassroom(cls);
            setIsAssignMode(true);
            setIsCustomizeMode(false);
            setIsExamModeForGroup(false);
            setIsClassBuilderMode(false);
            toast({
              title: `Modo Asignar activo: ${cls.name}`,
              description: "Abre cualquier nodo para seleccionar actividades o asignarlas directamente.",
            });
          }}
        />
      )}

      {/* Quick Assign Dialog (single quiz or batch from map) */}
      {(isTeacher || isAdmin) && (
        <TeacherQuickAssignDialog
          mode="assign"
          isOpen={quickAssignQuizzes !== null}
          onClose={() => {
            setQuickAssignQuizzes(null);
            setQuickAssignFromBatch(false);
          }}
          quizzes={quickAssignQuizzes || []}
          initialClassroomId={assignTargetClassroom?.id ?? null}
          onRemoveQuiz={
            quickAssignFromBatch
              ? (quizId) => {
                  setQueuedAssignQuizzes((prev) => prev.filter((q) => q.id !== quizId));
                  setQuickAssignQuizzes((prev) => (prev ? prev.filter((q) => q.id !== quizId) : null));
                }
              : undefined
          }
          onSuccess={() => {
            if (quickAssignFromBatch) {
              setQueuedAssignQuizzes([]);
              setQuickAssignFromBatch(false);
            }
          }}
        />
      )}
      {/* Unsaved changes confirmation dialog when leaving Graphical Customize Mode */}
      <Dialog
        open={pendingCustomizeExitCallback !== null}
        onOpenChange={(open) => !open && setPendingCustomizeExitCallback(null)}
      >
        <DialogContent className="bg-slate-900 border-white/15 text-white w-[95vw] sm:max-w-lg rounded-2xl p-5 sm:p-6">
          <DialogHeader className="pr-6">
            <DialogTitle className="flex items-center gap-2 text-lg">
              <AlertTriangle className="h-5 w-5 text-amber-400 shrink-0" />
              Tienes cambios sin guardar
            </DialogTitle>
            <DialogDescription className="text-slate-300 text-sm">
              Modificaste el mapa de <strong className="text-white">{customizeClassroom?.name || 'tu grupo'}</strong>. ¿Qué deseas hacer antes de salir?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex flex-col-reverse sm:flex-row sm:flex-wrap sm:justify-end gap-2 sm:space-x-0 pt-2">
            <Button
              variant="ghost"
              onClick={() => setPendingCustomizeExitCallback(null)}
              className="text-slate-300 hover:text-white"
            >
              Seguir editando
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                const cb = pendingCustomizeExitCallback;
                setPendingCustomizeExitCallback(null);
                restoreCustomizeFromConfig();
                if (cb) cb();
              }}
              className="border-rose-500/40 text-rose-300 hover:bg-rose-500/15"
            >
              Salir sin guardar
            </Button>
            <Button
              disabled={saveCustomizeMapMutation.isPending}
              onClick={async () => {
                const cb = pendingCustomizeExitCallback;
                skipPreviewAfterSaveRef.current = true;
                try {
                  await saveCustomizeMapMutation.mutateAsync();
                  setPendingCustomizeExitCallback(null);
                  if (cb) cb();
                } catch {
                  skipPreviewAfterSaveRef.current = false;
                }
              }}
              className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold"
            >
              {saveCustomizeMapMutation.isPending && <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />}
              Guardar y salir
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default QuizList;
