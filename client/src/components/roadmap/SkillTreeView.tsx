
import { motion, AnimatePresence } from 'framer-motion';
import confetti from 'canvas-confetti';
import { cn } from '@/lib/utils';
import { ArithmeticNode } from '../../data/arithmetic-map-data';
import { CheckCircle, Lock, Play, Star, Shield, Hexagon, Box, Trophy, ArrowRight, MousePointerClick, BookOpen, Crown, Construction, Maximize, ZoomIn, ZoomOut, RotateCcw, LayoutDashboard, Search, X, CheckCircle2, AlertTriangle, PlayCircle, Medal, Award, Sparkles, Rocket, Target, Compass, Landmark, Zap, Terminal, Flame, Layers, Flower2, Wand2, Gem, Heart, ChevronDown, ChevronUp, BarChart2, GraduationCap, UserPlus, Users, ArrowLeft, Eye, EyeOff, Save, SlidersHorizontal, Loader2 } from 'lucide-react';
import React, { useState, useRef, useEffect, useMemo } from 'react';
import { TransformWrapper, TransformComponent, ReactZoomPanPinchRef } from "react-zoom-pan-pinch";
import { Button } from '@/components/ui/button';
import { Link } from 'wouter';
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from "@/components/ui/tooltip";
import { Settings, Plus, Search as SearchIcon, Trash2 } from 'lucide-react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useToast } from "@/hooks/use-toast";
import { Switch } from "@/components/ui/switch";
import { useSession } from "@/hooks/useSession";
import { getCreditConfig } from '@shared/credit-config';
import { getArithmeticQuizIds, getAlgebraQuizIds, getQuizzesForNode } from '@/lib/mastery-utils';
import { compactMapNodesForView } from '@/lib/map-compaction';
import { replaceCurrentAppRoute } from '@/lib/smart-back';
import { useTheme } from '@/lib/theme';
import { getGradeThemeMeta, getGeometryThemeMeta, getStatisticsThemeMeta, isFeminineTheme } from '@/lib/gradeThemeContent';
import {
    GeometryParentShapeSvg,
    HEXAGON_CLIP,
    OCTAGON_CLIP,
    PencilRuler,
    Shapes,
    StatisticsParentShapeSvg,
    TrendingUp,
    getGeometryParentIconOffsetClass,
    getGeometryParentShape,
    getGeometryPolygonPalette,
    getGradeSubjectSpec,
    getStatisticsNodeStyle,
    getStatisticsParentShape,
    getSubjectNodeIcon,
    type NodeState,
    type SubjectArea,
} from './nodeThemeHelper';
import {
    SubjectSymbolSvg,
    SuperMapChildNodeContent,
    SuperMapLegendBadge,
    SuperMapParentShapeSvg,
    getSuperMapChildPalette,
    resolveDomainSymbol,
    resolveSuperMapTheme,
} from './subjectMapThemes';
import { MapExamBuilderDialog, type SelectedExamTopic } from './MapExamBuilderDialog';
import { ErrorNotebookDialog, type ErrorNotebookResponse } from '@/components/dashboard/ErrorNotebookDialog';

export interface SelectedClassQuiz {
    id: number;
    title: string;
    nodeId?: string;
    nodeLabel?: string;
}

interface SkillTreeViewProps {
    nodes: ArithmeticNode[];
    progressMap: Record<string, 'locked' | 'available' | 'completed' | 'in_progress'>;
    onNodeClick: (node: ArithmeticNode, highlightedQuizId?: number) => void;
    title: string;
    description?: string;
    allQuizzes?: any[]; // Passed from parent
    isAdmin?: boolean;
    isTeacher?: boolean;
    isSpectatorMode?: boolean;
    canExploreAllNodes?: boolean;
    isClassBuilderMode?: boolean;
    onToggleClassBuilderMode?: () => void;
    selectedClassNodes?: { nodeId: string; label: string }[];
    onToggleClassNode?: (nodeId: string, label: string) => void;
    selectedClassQuizzes?: SelectedClassQuiz[];
    onRemoveClassQuiz?: (quizId: number) => void;
    onClearClassSelection?: () => void;
    onLaunchClassAssistant?: () => void;
    // Assign Mode (Teacher / Admin)
    isAssignMode?: boolean;
    assignTargetClassroom?: { id: number; name: string; grade?: string | null; studentCount?: number } | null;
    queuedAssignQuizzes?: { id: number; title: string; nodeLabel?: string }[];
    onOpenAssignMode?: () => void;
    onExitAssignMode?: () => void;
    onChangeAssignGroup?: () => void;
    onRemoveQueuedAssignQuiz?: (quizId: number) => void;
    onClearQueuedAssignQuizzes?: () => void;
    onConfirmQueuedAssignments?: () => void;
    // Graphical Map Customize Mode (Teacher / Admin)
    isCustomizeMode?: boolean;
    customizePreviewAsStudent?: boolean;
    customizeTool?: 'visibility' | 'required';
    customizeClassroom?: { id: number; name: string } | null;
    customizeMapLabel?: string;
    customizeGroupExpectedGrade?: string | null;
    onSwitchCustomizeToExpectedGrade?: () => void;
    customizeHiddenIds?: string[];
    customizeRequiredIds?: string[];
    isSavingCustomize?: boolean;
    customizeHasChanges?: boolean;
    onOpenCustomizeMode?: () => void;
    onExitCustomizeMode?: () => void;
    onBackToCustomizeClassroom?: () => void;
    onChangeCustomizeGroup?: () => void;
    onToggleCustomizeNode?: (nodeId: string) => void;
    onChangeCustomizeTool?: (tool: 'visibility' | 'required') => void;
    onToggleCustomizePreview?: () => void;
    onResetCustomize?: () => void;
    onSaveCustomize?: () => void;
    // Controlled Exam Builder Mode for Teacher Classrooms
    externalExamBuilderMode?: boolean;
    onExternalExamBuilderModeChange?: (active: boolean) => void;
    examTargetClassroom?: { id: number; name: string; grade?: string | null; studentCount?: number } | null;
    teacherClassroomsForExam?: Array<{ id: number; name: string; grade?: string | null; studentCount?: number }>;
    onChangeExamClassroom?: () => void;
    onBackToExamClassroom?: () => void;
    onExamAssignedToClassroom?: (classroomId: number) => void;
    selectedExamNodeIds?: string[];
    selectedExamQuizzes?: Array<{ id: number; title: string; nodeId: string; nodeLabel: string }>;
    onToggleExamWholeNode?: (nodeId: string) => void;
    onRemoveExamTopic?: (topicKey: string) => void;
    onClearExamSelection?: () => void;
    subcategories?: any[]; // For admin tooltips
    categoryId: number; // For mapping identification
    nodeMappings?: any[]; // Dynamic content overrides
    allQuizzesForAdmin?: any[]; // For inviting quizzes from other categories
    gradeLevel?: string | null;
    mapOverlay?: {
        hasOverlay?: boolean;
        hiddenNodeIds: string[];
        requiredNodeIds: string[];
        customNodeQuizzes: Record<string, number[]>;
        customQuizzesMeta?: any[];
    } | null;
}

export const SkillTreeView = React.memo(function SkillTreeView({ 
    nodes, progressMap, onNodeClick, title, description, 
    allQuizzes = [], isAdmin = false, isTeacher = false,
    isSpectatorMode = false,
    canExploreAllNodes = false,
    isClassBuilderMode = false,
    onToggleClassBuilderMode,
    selectedClassNodes = [],
    onToggleClassNode,
    selectedClassQuizzes = [],
    onRemoveClassQuiz,
    onClearClassSelection,
    onLaunchClassAssistant,
    isAssignMode = false,
    assignTargetClassroom = null,
    queuedAssignQuizzes = [],
    onOpenAssignMode,
    onExitAssignMode,
    onChangeAssignGroup,
    onRemoveQueuedAssignQuiz,
    onClearQueuedAssignQuizzes,
    onConfirmQueuedAssignments,
    isCustomizeMode = false,
    customizePreviewAsStudent = false,
    customizeTool = 'visibility',
    customizeClassroom = null,
    customizeMapLabel,
    customizeGroupExpectedGrade = null,
    onSwitchCustomizeToExpectedGrade,
    customizeHiddenIds = [],
    customizeRequiredIds = [],
    isSavingCustomize = false,
    customizeHasChanges = false,
    onOpenCustomizeMode,
    onExitCustomizeMode,
    onBackToCustomizeClassroom,
    onChangeCustomizeGroup,
    onToggleCustomizeNode,
    onChangeCustomizeTool,
    onToggleCustomizePreview,
    onResetCustomize,
    onSaveCustomize,
    externalExamBuilderMode,
    onExternalExamBuilderModeChange,
    examTargetClassroom = null,
    teacherClassroomsForExam = [],
    onChangeExamClassroom,
    onBackToExamClassroom,
    onExamAssignedToClassroom,
    selectedExamNodeIds: controlledExamNodeIds,
    selectedExamQuizzes: controlledExamQuizzes,
    onToggleExamWholeNode,
    onRemoveExamTopic,
    onClearExamSelection,
    subcategories = [], 
    categoryId, nodeMappings = [], allQuizzesForAdmin = [],
    gradeLevel = null, mapOverlay = null
}: SkillTreeViewProps) {
    const { session } = useSession();
    const [highlightedNodeId, setHighlightedNodeId] = useState<string | null>(null);
    const [isInteractive, setIsInteractive] = useState(false);
    const [internalExamBuilderMode, setInternalExamBuilderMode] = useState(false);
    const [internalExamNodeIds, setInternalExamNodeIds] = useState<string[]>([]);
    const selectedExamNodeIds =
        controlledExamNodeIds !== undefined ? controlledExamNodeIds : internalExamNodeIds;
    const selectedExamQuizzes =
        controlledExamQuizzes !== undefined ? controlledExamQuizzes : [];

    const setSelectedExamNodeIds = (next: string[] | ((prev: string[]) => string[])) => {
        const resolved = typeof next === 'function' ? next(selectedExamNodeIds) : next;
        if (controlledExamNodeIds === undefined) {
            setInternalExamNodeIds(resolved);
        }
    };

    const toggleWholeExamNode = (nodeId: string) => {
        if (onToggleExamWholeNode) {
            onToggleExamWholeNode(nodeId);
            return;
        }
        setInternalExamNodeIds((prev) => {
            if (prev.includes(nodeId)) return prev.filter((id) => id !== nodeId);
            if (prev.length >= 20) {
                toast({
                    title: "Límite alcanzado",
                    description: "Puedes seleccionar máximo 20 temas o cuestionarios por parcial.",
                    variant: "destructive",
                });
                return prev;
            }
            return [...prev, nodeId];
        });
    };

    const removeExamTopicByKey = (topicKey: string) => {
        if (onRemoveExamTopic) {
            onRemoveExamTopic(topicKey);
            return;
        }
        setInternalExamNodeIds((prev) => prev.filter((id) => id !== topicKey));
    };

    const clearExamSelectionAll = () => {
        if (onClearExamSelection) {
            onClearExamSelection();
        } else {
            setInternalExamNodeIds([]);
        }
    };

    const isExamBuilderMode =
        externalExamBuilderMode !== undefined ? externalExamBuilderMode : internalExamBuilderMode;
    const setIsExamBuilderMode = (next: boolean | ((prev: boolean) => boolean)) => {
        const resolved = typeof next === 'function' ? next(isExamBuilderMode) : next;
        if (onExternalExamBuilderModeChange) {
            onExternalExamBuilderModeChange(resolved);
        } else {
            setInternalExamBuilderMode(resolved);
        }
        if (!resolved) clearExamSelectionAll();
    };
    const [showExamBuilderDialog, setShowExamBuilderDialog] = useState(false);
    const [showMapErrorNotebook, setShowMapErrorNotebook] = useState(false);

    const { data: mapErrorNotebook } = useQuery<ErrorNotebookResponse>({
        queryKey: ['/api/user/error-notebook', categoryId],
        queryFn: async () => {
            const res = await fetch(`/api/user/error-notebook?categoryId=${categoryId}`, { credentials: 'include' });
            if (!res.ok) return { totalActiveErrors: 0, byCategory: [], items: [] };
            return res.json();
        },
        enabled: Boolean(session?.userId && categoryId > 0 && !isTeacher),
        staleTime: 1000 * 60,
    });

    const isGrade1 = useMemo(() => {
        return gradeLevel === '1' || nodes.some(n => n.id.startsWith('g1-')) || (title && title.toLowerCase().includes('1°'));
    }, [gradeLevel, nodes, title]);

    const isGrade2 = useMemo(() => {
        return gradeLevel === '2' || nodes.some(n => n.id.startsWith('g2-')) || (title && title.toLowerCase().includes('2°'));
    }, [gradeLevel, nodes, title]);

    const isGrade3 = useMemo(() => {
        return gradeLevel === '3' || nodes.some(n => n.id.startsWith('g3-')) || (title && title.toLowerCase().includes('3°'));
    }, [gradeLevel, nodes, title]);

    const isGrade4 = useMemo(() => {
        return gradeLevel === '4' || nodes.some(n => n.id.startsWith('g4-')) || (title && title.toLowerCase().includes('4°'));
    }, [gradeLevel, nodes, title]);

    const isGrade5 = useMemo(() => {
        return gradeLevel === '5' || nodes.some(n => n.id.startsWith('g5-')) || (title && title.toLowerCase().includes('5°'));
    }, [gradeLevel, nodes, title]);

    const isGrade6 = useMemo(() => {
        return gradeLevel === '6' || nodes.some(n => n.id.startsWith('g6-')) || (title && (title.toLowerCase().includes('6°') || title.toLowerCase().includes('sexto')));
    }, [gradeLevel, nodes, title]);

    const isGrade7 = useMemo(() => {
        return gradeLevel === '7' || nodes.some(n => n.id.startsWith('g7-')) || (title && (title.toLowerCase().includes('7°') || title.toLowerCase().includes('séptimo') || title.toLowerCase().includes('septimo')));
    }, [gradeLevel, nodes, title]);

    const isGrade8 = useMemo(() => {
        return gradeLevel === '8' || nodes.some(n => n.id.startsWith('g8-')) || (Boolean(title) && (title.toLowerCase().includes('8°') || title.toLowerCase().includes('octavo')));
    }, [gradeLevel, nodes, title]);

    const isGrade9 = useMemo(() => {
        return gradeLevel === '9' || nodes.some(n => n.id.startsWith('g9-')) || (Boolean(title) && (title.toLowerCase().includes('9°') || title.toLowerCase().includes('noveno')));
    }, [gradeLevel, nodes, title]);

    const isGrade10 = useMemo(() => {
        return gradeLevel === '10' || nodes.some(n => n.id.startsWith('g10-')) || (Boolean(title) && (title.toLowerCase().includes('10°') || title.toLowerCase().includes('décimo') || title.toLowerCase().includes('decimo')));
    }, [gradeLevel, nodes, title]);

    const isGrade11 = useMemo(() => {
        return gradeLevel === '11' || nodes.some(n => n.id.startsWith('g11-')) || (Boolean(title) && (title.toLowerCase().includes('11°') || title.toLowerCase().includes('undécimo') || title.toLowerCase().includes('undecimo')));
    }, [gradeLevel, nodes, title]);

    const isGeometria = useMemo(() => {
        const lowerTitle = (title || '').toLowerCase();
        if (Number(categoryId) === 16 || lowerTitle.includes('analít') || lowerTitle.includes('analit')) {
            return false;
        }
        return Number(categoryId) === 22 || nodes.some(n => n.id.startsWith('geom-') || n.id.startsWith('geo-') || n.id.includes('-geo-')) || lowerTitle.includes('geometr');
    }, [categoryId, nodes, title]);

    const isEstadistica = useMemo(() => {
        return Number(categoryId) === 19 || nodes.some(n => n.id.startsWith('s1-') || n.id.startsWith('stat-') || n.id.startsWith('est-') || n.id.includes('-stat-')) || (Boolean(title) && title.toLowerCase().includes('estadíst'));
    }, [categoryId, nodes, title]);

    const currentGradeKey = gradeLevel || (isGrade1 ? '1' : isGrade2 ? '2' : isGrade3 ? '3' : isGrade4 ? '4' : isGrade5 ? '5' : isGrade6 ? '6' : isGrade7 ? '7' : isGrade8 ? '8' : isGrade9 ? '9' : isGrade10 ? '10' : isGrade11 ? '11' : null);
    const isKidsGrade = Boolean(currentGradeKey);
    const subjectArea: SubjectArea = isGeometria ? 'geometry' : isEstadistica ? 'statistics' : 'arithmetic';
    const subjectSpec = useMemo(() => getGradeSubjectSpec(subjectArea, currentGradeKey), [subjectArea, currentGradeKey]);
    const superMapTheme = useMemo(() => {
        if (isKidsGrade || isGeometria || isEstadistica) return null;
        return resolveSuperMapTheme(Number(categoryId), title, isKidsGrade);
    }, [categoryId, title, isKidsGrade, isGeometria, isEstadistica]);
    const containerIndexMap = useMemo(() => {
        const map = new Map<string, number>();
        let idx = 0;
        nodes.forEach((n) => {
            if (n.behavior === 'container') {
                map.set(n.id, idx++);
            }
        });
        return map;
    }, [nodes]);

    const nodeDomainMap = useMemo(() => {
        const map = new Map<string, { id: string; label: string }>();
        const nodeById = new Map<string, ArithmeticNode>(nodes.map((n) => [n.id, n]));
        const containers = nodes.filter((n) => n.behavior === 'container');

        // Pass 1: downward BFS from each container, bounded by other containers / mastery nodes
        containers.forEach((container) => {
            const owner = { id: container.id, label: container.label };
            map.set(container.id, owner);

            const queue: string[] = [container.id];
            const visited = new Set<string>([container.id]);
            while (queue.length > 0) {
                const currentId = queue.shift()!;
                const children = nodes.filter((n) => n.requires.includes(currentId));
                for (const child of children) {
                    if (child.behavior === 'container' || child.id.endsWith('mastery')) continue;
                    if (!visited.has(child.id)) {
                        visited.add(child.id);
                        if (!map.has(child.id)) {
                            map.set(child.id, owner);
                        }
                        queue.push(child.id);
                    }
                }
            }
        });

        // Pass 2: upward BFS fallback for any non-container, non-mastery node not yet mapped
        nodes.forEach((n) => {
            if (n.behavior === 'container' || n.id.endsWith('mastery') || map.has(n.id)) return;
            const queue: string[] = [...n.requires];
            const visited = new Set<string>();
            while (queue.length > 0) {
                const reqId = queue.shift()!;
                if (visited.has(reqId)) continue;
                visited.add(reqId);
                const reqNode = nodeById.get(reqId);
                if (!reqNode) continue;
                if (reqNode.behavior === 'container') {
                    map.set(n.id, { id: reqNode.id, label: reqNode.label });
                    break;
                }
                reqNode.requires.forEach((parentReq) => queue.push(parentReq));
            }
        });

        return map;
    }, [nodes]);
    
    const { theme } = useTheme();
    const isGirlGrade = isKidsGrade && isFeminineTheme(theme);
    const gradeThemeMeta = useMemo(() => {
        if (isGeometria) {
            return getGeometryThemeMeta(currentGradeKey, theme);
        }
        if (isEstadistica) {
            return getStatisticsThemeMeta(currentGradeKey, theme);
        }
        return currentGradeKey ? getGradeThemeMeta(currentGradeKey, theme) : null;
    }, [isGeometria, isEstadistica, currentGradeKey, theme]);
    
    // Node configuration state
    const [configNode, setConfigNode] = useState<ArithmeticNode | null>(null);
    const queryClient = useQueryClient();
    const { toast } = useToast();

    const upsertMappingMutation = useMutation({
        mutationFn: async (mapping: any) => {
            const res = await fetch('/api/node-mappings', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(mapping)
            });
            if (!res.ok) {
                const err = await res.json().catch(() => ({}));
                throw new Error(err.message || 'Error al guardar el vínculo');
            }
            return res.json();
        },
        onSuccess: (data: any, variables: any) => {
            queryClient.invalidateQueries({ queryKey: [`/api/node-mappings/${categoryId}`] });
            setConfigNode(null);
            toast({
                title: "Configuración guardada",
                description: `Se han actualizado los vínculos para el nodo ${variables?.overrideLabel || 'seleccionado'}.`,
            });
        },
        onError: (err: any) => {
            toast({
                title: "Error al guardar",
                description: err.message || "Ocurrió un error al intentar guardar los cambios.",
                variant: "destructive"
            });
        }
    });

    const [showReloadButton, setShowReloadButton] = useState(false);
    const reloadTimeoutRef = useRef<NodeJS.Timeout | null>(null);
    const transformRef = useRef<ReactZoomPanPinchRef>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const [containerWidth, setContainerWidth] = useState(() => typeof window !== 'undefined' ? window.innerWidth : 1200);
    const [triggeredFamilies, setTriggeredFamilies] = useState<Set<string>>(new Set());
    const [celebratingNodeId, setCelebratingNodeId] = useState<string | null>(null);
    const [celebratingQuizTitle, setCelebratingQuizTitle] = useState<string>('');
    const [celebratingUnitTitle, setCelebratingUnitTitle] = useState<string>('');
    const [showCelebrationDialog, setShowCelebrationDialog] = useState(false);
    const [processedScrollId, setProcessedScrollId] = useState<string | null>(null); // state for scroll
    const [processedCelebrationId, setProcessedCelebrationId] = useState<string | null>(null); // state for node/family celebrate
    const [celebrationType, setCelebrationType] = useState<'node' | 'family' | 'quiz' | 'double'>('node'); // type of celebration
    const [showSilverMedal, setShowSilverMedal] = useState(false); // State for silver medal overlay
    const [showGoldMedal, setShowGoldMedal] = useState(false); // State for gold medal overlay
    const [showSilverCup, setShowSilverCup] = useState(false); // State for silver cup trophy overlay
    const [pendingSequence, setPendingSequence] = useState<'none' | 'silver' | 'gold' | 'silver_then_gold' | 'silver_then_gold_then_cup'>('none');
    const [processedSilverMedalId, setProcessedSilverMedalId] = useState<string | null>(null); // To avoid repeat
    const [showLastWorkedHint, setShowLastWorkedHint] = useState<string | null>(null); // Friendly indicator
    const [showNewContentHint, setShowNewContentHint] = useState<string | null>(null); // Indicator for new content added by admin
    const lastWorkedScrollKey = useRef<string | null>(null);
    const [celebrationCredits, setCelebrationCredits] = useState<number>(0); // credits earned in current celebration
    const [celebratingHasScoreBonus, setCelebratingHasScoreBonus] = useState<boolean>(false); // score >= 8.0 bonus
    const [isLegendCollapsed, setIsLegendCollapsed] = useState(false); // Collapsible legend card

    const silverCupDeliveryImage = useMemo(() => {
        if (categoryId === 2) return "/aritmetica_imagenes/entrega_copa_plata_algebra.png";
        if (categoryId === 4) return "/aritmetica_imagenes/entrega_copa_plata_calculo_diferencial.png";
        return "/aritmetica_imagenes/entrega_copa_plata.png";
    }, [categoryId]);

    const silverCupTrophyImage = useMemo(() => {
        if (categoryId === 2) return "/aritmetica_imagenes/copa_de_plata_trofeo_algebra.png";
        if (categoryId === 4) return "/aritmetica_imagenes/copa_de_plata_trofeo_calculo_diferencial.png";
        return "/aritmetica_imagenes/copa_de_plata_trofeo.png";
    }, [categoryId]);

    const dialogImageSrc = useMemo(() => {
        if (celebrationType === 'family') return silverCupDeliveryImage;
        if (celebrationType === 'double') return "/aritmetica_imagenes/alanmath_medallas_plata_y_oro.png";
        if (celebrationType === 'quiz') return "/aritmetica_imagenes/alanmath_medalla_plata.png";
        return "/aritmetica_imagenes/alanmath_medalla_oro.png";
    }, [celebrationType, silverCupDeliveryImage]);

    const handleCloseCelebrationDialog = () => {
        setShowCelebrationDialog(false);

        if (pendingSequence === 'silver') {
            setShowSilverMedal(true);
            setTimeout(() => setShowSilverMedal(false), 3800);
        } else if (pendingSequence === 'gold') {
            setShowGoldMedal(true);
            setTimeout(() => setShowGoldMedal(false), 3800);
        } else if (pendingSequence === 'silver_then_gold') {
            setShowSilverMedal(true);
            setTimeout(() => {
                setShowSilverMedal(false);
                setTimeout(() => {
                    setShowGoldMedal(true);
                    setTimeout(() => setShowGoldMedal(false), 3800);
                }, 300);
            }, 3800);
        } else if (pendingSequence === 'silver_then_gold_then_cup') {
            // Plata → Oro → Copa de Plata (centro pantalla)
            setShowSilverMedal(true);
            setTimeout(() => {
                setShowSilverMedal(false);
                setTimeout(() => {
                    setShowGoldMedal(true);
                    setTimeout(() => {
                        setShowGoldMedal(false);
                        setTimeout(() => {
                            setShowSilverCup(true);
                            fireFamilyFireworks();
                            setTimeout(() => setShowSilverCup(false), 5000);
                        }, 300);
                    }, 3800);
                }, 300);
            }, 3800);
        }
        setPendingSequence('none');
    };

    const effectiveHiddenIds = isCustomizeMode
        ? customizeHiddenIds
        : (mapOverlay?.hiddenNodeIds || []);
    const effectiveRequiredIds = isCustomizeMode
        ? customizeRequiredIds
        : (mapOverlay?.requiredNodeIds || []);
    const shouldCompactHidden =
        ((!isCustomizeMode && !isTeacher && !isAdmin && effectiveHiddenIds.length > 0) ||
            (isCustomizeMode && customizePreviewAsStudent && effectiveHiddenIds.length > 0) ||
            (isExamBuilderMode && Boolean(examTargetClassroom) && effectiveHiddenIds.length > 0));

    const { visibleNodes: displayNodes } = useMemo(
        () =>
            shouldCompactHidden
                ? compactMapNodesForView(nodes, effectiveHiddenIds)
                : { visibleNodes: nodes, hiddenCount: 0 },
        [nodes, effectiveHiddenIds, shouldCompactHidden]
    );

    // Calculate Multi-purpose progress metrics
    const { totalVisibleQuizzes, nodeProgress, nodeAverages, nodeCompletedCount, nodeTotalQuizzes } = React.useMemo(() => {
        if (!allQuizzes || allQuizzes.length === 0) return { totalVisibleQuizzes: 0, nodeProgress: {}, nodeAverages: {}, nodeCompletedCount: {}, nodeTotalQuizzes: {} };
        const mappedQuizIds = new Set<number>();
        const progressMapLocal: Record<string, number> = {};
        const averagesMapLocal: Record<string, number> = {};
        const completedCountMapLocal: Record<string, number> = {};
        const totalQuizzesMapLocal: Record<string, number> = {};

        // Helper to get direct-family descendant IDs for a container node.
        // Traversal STOPS at the next sub-container so each parent node only
        // counts its own quiz_list family (not the entire subtree).
        const getDescendantIds = (rootId: string) => {
            const descendants: string[] = [rootId];
            const queue = [rootId];
            const visited = new Set<string>();

            while (queue.length > 0) {
                const currentId = queue.shift()!;
                if (visited.has(currentId)) continue;
                visited.add(currentId);

                const children = displayNodes.filter(n => n.requires.includes(currentId));
                for (const child of children) {
                    // Stop at the next container boundary so counts stay within one family
                    if (child.behavior !== 'container' && !child.id.endsWith('mastery') && !visited.has(child.id)) {
                        descendants.push(child.id);
                        queue.push(child.id);
                    }
                }
            }
            return descendants;
        };

        displayNodes.forEach(node => {
            if (node.id.endsWith('mastery')) return;

            let contextQuizzes: any[] = [];
            
            // Get dynamic mappings for this node
            const mapping = nodeMappings?.find(m => m.nodeId === node.id);
            const dynamicSubIds = mapping?.additionalSubcategories || [];
            const dynamicQuizIds = (mapping?.additionalQuizzes && mapping.additionalQuizzes.length > 0)
                ? mapping.additionalQuizzes
                : (node.additionalQuizzes || []);
            const overrideSubId = mapping?.subcategoryId;

            if (node.behavior === 'container') {
                // For containers, we aggregate EVERY individual quiz in their family branch
                const familyIds = getDescendantIds(node.id);
                const familyNodes = displayNodes.filter(n => familyIds.includes(n.id));

                familyNodes.forEach(fn => {
                    const fnMapping = nodeMappings?.find(m => m.nodeId === fn.id);
                    const fnSubIds = fnMapping?.additionalSubcategories || fn.additionalSubcategories || [];
                    const fnSubId = fnMapping?.subcategoryId || fn.subcategoryId;
                    const fnGuestQuizzes = (fnMapping?.additionalQuizzes && fnMapping.additionalQuizzes.length > 0)
                        ? fnMapping.additionalQuizzes
                        : (fn.additionalQuizzes || []);

                    let nodeMatches = allQuizzes.filter(q =>
                        Number(q.subcategoryId) === Number(fnSubId) ||
                        (fnSubIds && fnSubIds.map(Number).includes(Number(q.subcategoryId))) ||
                        fnGuestQuizzes.map(Number).includes(Number(q.id))
                    );

                    // No keyword filtering needed anymore


                    contextQuizzes.push(...nodeMatches);
                });

                // Deduplicate quizzes if they appear in multiple related nodes
                const seenIds = new Set();
                contextQuizzes = contextQuizzes.filter(q => {
                    if (seenIds.has(q.id)) return false;
                    seenIds.add(q.id);
                    return true;
                });
            } else {
                const subId = (mapping && mapping.subcategoryId != null) ? mapping.subcategoryId : node.subcategoryId;
                const subIds = dynamicSubIds.length > 0 ? dynamicSubIds : (node.additionalSubcategories || []);
                
                const hasSub = !!(subId || subIds.length > 0 || dynamicQuizIds.length > 0);
                if (!hasSub) return;

                contextQuizzes = allQuizzes.filter(q =>
                    Number(q.subcategoryId) === Number(subId) ||
                    (subIds && subIds.map(Number).includes(Number(q.subcategoryId))) ||
                    dynamicQuizIds.map(Number).includes(Number(q.id))
                );

                // No keyword filtering needed anymore

            }

            if (contextQuizzes.length > 0) {
                const completedQuizzes = contextQuizzes.filter(q => q.status === 'completed');
                const doneCount = completedQuizzes.length;

                progressMapLocal[node.id] = (doneCount / contextQuizzes.length) * 100;
                completedCountMapLocal[node.id] = doneCount;
                totalQuizzesMapLocal[node.id] = contextQuizzes.length;

                if (doneCount > 0) {
                    const totalScore = completedQuizzes.reduce((sum, q) => sum + (Number(q.score) || 0), 0);
                    averagesMapLocal[node.id] = totalScore / doneCount;
                }

                contextQuizzes.forEach(q => mappedQuizIds.add(q.id));
            }
        });

        return {
            totalVisibleQuizzes: mappedQuizIds.size,
            nodeProgress: progressMapLocal,
            nodeAverages: averagesMapLocal,
            nodeCompletedCount: completedCountMapLocal,
            nodeTotalQuizzes: totalQuizzesMapLocal
        };
    }, [displayNodes, allQuizzes, nodeMappings]);

    // Get highlighted nodes recursively (stops at next container)
    const getHighlightedNodes = (rootId: string | null): Set<string> => {
        if (!rootId) return new Set();

        const highlighted = new Set<string>();
        const queue = [rootId];

        while (queue.length > 0) {
            const currentId = queue.shift()!;
            highlighted.add(currentId);

            // Find direct children: nodes that require the currentId
            const children = displayNodes.filter(n => n.requires.includes(currentId));

            for (const child of children) {
                // Traverse down IF:
                // 1. It is NOT a Container Node or Mastery Node (Stop at next parent section/family boundary)
                // 2. We haven't seen it yet
                const isBlockingNode = child.behavior === 'container' || child.id.endsWith('mastery');

                if (!isBlockingNode && !highlighted.has(child.id) && !queue.includes(child.id)) {
                    queue.push(child.id);
                }
            }
        }

        return highlighted;
    };

    const highlightedSet = React.useMemo(() => getHighlightedNodes(highlightedNodeId), [highlightedNodeId, displayNodes]);

    // Styles for custom shapes
    const styles = (
        <style>
            {`
        .hexagon-mask {
          clip-path: polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%);
        }
        .clip-hexagon {
          clip-path: polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%);
        }
      `}
        </style>
    );

    // Responsive Layout Config Helper
    const calculateLayout = (w: number) => {
        if (w >= 1280) return { width: 1100, rowHeight: 180, spread: 4.5, viewportWidth: w, initialScale: 1 };
        if (w >= 768) return { width: 950, rowHeight: 170, spread: 4, viewportWidth: w, initialScale: 1 };

        // Mobile: Use 0.7 scale to ensure visibility of first 3 nodes
        return { width: 1000, rowHeight: 180, spread: 4, viewportWidth: w, initialScale: 0.7 };
    };

    const [layout, setLayout] = React.useState(() => calculateLayout(typeof window !== 'undefined' ? window.innerWidth : 1000));

    React.useEffect(() => {
        if (!containerRef.current) return;

        const observer = new ResizeObserver((entries) => {
            const entry = entries[0];
            if (entry) {
                const newWidth = Math.round(entry.contentRect.width);
                const nextLayout = calculateLayout(newWidth);
                setContainerWidth(newWidth);
                setLayout(prev => {
                    if (prev.width !== nextLayout.width || prev.rowHeight !== nextLayout.rowHeight || prev.initialScale !== nextLayout.initialScale) {
                        return nextLayout;
                    }
                    return prev;
                });

                // Keep map horizontally centered smoothly when not in interactive pan mode
                if (!isInteractive) {
                    const updateCenter = () => {
                        if (transformRef.current) {
                            const currentY = transformRef.current.instance?.transformState?.positionY ?? 50;
                            const targetX = (newWidth - (nextLayout.width * nextLayout.initialScale)) / 2;
                            transformRef.current.setTransform(targetX, currentY, nextLayout.initialScale, 0);
                        }
                    };
                    if (transformRef.current) {
                        updateCenter();
                    } else {
                        requestAnimationFrame(updateCenter);
                    }
                }
            }
        });

        observer.observe(containerRef.current);
        return () => observer.disconnect();
    }, [isInteractive]);

    const { width: MAP_WIDTH, rowHeight: ROW_HEIGHT, spread: SPREAD, viewportWidth: VIEWPORT_WIDTH, initialScale: INITIAL_SCALE } = layout;
    const CENTER_X = MAP_WIDTH / 2;
    // Calculate exact offset to align map center with container center (Title midpoint)
    // Account for initialScale when calculating center offset
    const initialX = (containerWidth - (MAP_WIDTH * INITIAL_SCALE)) / 2;

    const minLevel = displayNodes.length > 0 ? Math.min(...displayNodes.map(n => n.level)) : 0;
    const maxLevel = displayNodes.length > 0 ? Math.max(...displayNodes.map(n => n.level)) : 0;

    // Helper to get coordinates
    const getNodePos = (node: ArithmeticNode) => ({
        x: CENTER_X + (node.xOffset || 0) * SPREAD,
        y: (node.level - minLevel) * ROW_HEIGHT + 95
    });

    const totalHeight = (maxLevel - minLevel + 1) * ROW_HEIGHT + 200;

    // Handle interaction
    const handleNodeInteraction = (e: React.MouseEvent, node: ArithmeticNode, isLocked: boolean) => {
        e.stopPropagation(); // Prevent background click from clearing highlight

        // Ignore mastery node during special teacher/exam builder modes
        if (
            node.id.endsWith('mastery') &&
            ((isCustomizeMode && !customizePreviewAsStudent) || isClassBuilderMode || isExamBuilderMode)
        ) {
            return;
        }

        // Graphical Customize Mode (Teacher / Admin): 1-click toggle visibility or required directly on map
        if (isCustomizeMode && !customizePreviewAsStudent) {
            onToggleCustomizeNode?.(node.id);
            return;
        }

        // Class Builder Mode (Teacher / Admin): toggle node selection for IA Class Assistant
        if (isClassBuilderMode) {
            const mapping = nodeMappings?.find((m) => m.nodeId === node.id);
            const effectiveLabel = mapping?.overrideLabel || node.label;
            onToggleClassNode?.(node.id, effectiveLabel);
            return;
        }

        // Exam Builder Mode: containers toggle the whole unit (skip empty containers); regular nodes open their dialog
        // so the teacher/student can pick specific quizzes or click "+ Todo el tema".
        if (isExamBuilderMode) {
            if (node.behavior === 'container') {
                if ((nodeTotalQuizzes[node.id] || 0) === 0) return;
                toggleWholeExamNode(node.id);
                return;
            }
            if ((nodeTotalQuizzes[node.id] || 0) === 0 && !isAdmin && !isTeacher) return;
            onNodeClick(node);
            return;
        }

        // Highlight logic: toggle if same, otherwise set new
        setHighlightedNodeId(prev => prev === node.id ? null : node.id);

        // If container -> Just highlight (already handled above), no navigation logic needed explicitly here if pure container
        if (node.behavior === 'container') {
            return;
        }

        // If locked content -> Do nothing unless admin or teacher explorer
        if (isLocked && !isAdmin && !canExploreAllNodes && !node.id.endsWith('mastery')) return;

        // Otherwise open functionality
        onNodeClick(node);
    };

    const resolveTopicPayloadForNode = (node: ArithmeticNode): SelectedExamTopic => {
        const subIdSet = new Set<number>();
        const quizIdSet = new Set<number>();

        const collectFromNode = (target: ArithmeticNode) => {
            const mapping = nodeMappings?.find((m) => m.nodeId === target.id);
            const primarySub = mapping?.subcategoryId ?? target.subcategoryId;
            if (primarySub != null && !isNaN(Number(primarySub))) {
                subIdSet.add(Number(primarySub));
            }
            if (Array.isArray(target.additionalSubcategories)) {
                target.additionalSubcategories.forEach((s: number) => {
                    const num = Number(s);
                    if (!isNaN(num) && num > 0) subIdSet.add(num);
                });
            }
            if (Array.isArray(target.additionalQuizzes)) {
                target.additionalQuizzes.forEach((q: number) => {
                    const num = Number(q);
                    if (!isNaN(num) && num > 0) quizIdSet.add(num);
                });
            }
            if (Array.isArray(mapping?.additionalSubcategories)) {
                mapping.additionalSubcategories.forEach((s: any) => {
                    const num = Number(s);
                    if (!isNaN(num) && num > 0) subIdSet.add(num);
                });
            }
            if (Array.isArray(mapping?.additionalQuizzes)) {
                mapping.additionalQuizzes.forEach((q: any) => {
                    const num = Number(q);
                    if (!isNaN(num) && num > 0) quizIdSet.add(num);
                });
            }
        };

        if (node.behavior === 'container') {
            const hiddenSet = new Set(effectiveHiddenIds);
            nodes.forEach((candidate) => {
                if (candidate.behavior === 'container' || candidate.id.endsWith('mastery')) return;
                if (hiddenSet.has(candidate.id)) return;
                if (nodeDomainMap.get(candidate.id)?.id === node.id) {
                    collectFromNode(candidate);
                }
            });
        } else {
            collectFromNode(node);
        }

        const overrideLabel = nodeMappings?.find((m) => m.nodeId === node.id)?.overrideLabel;
        return {
            kind: 'node',
            nodeId: node.id,
            sourceNodeId: node.id,
            label: (overrideLabel || node.label || '').replace(/\n/g, ' ').trim(),
            description: node.description,
            subcategoryIds: Array.from(subIdSet),
            quizIds: Array.from(quizIdSet),
        };
    };

    const selectedExamTopics: SelectedExamTopic[] = useMemo(() => {
        const nodeTopics = selectedExamNodeIds
            .map((id) => nodes.find((n) => n.id === id))
            .filter((n): n is ArithmeticNode => Boolean(n))
            .map(resolveTopicPayloadForNode);
        const quizTopics: SelectedExamTopic[] = selectedExamQuizzes.map((q) => ({
            kind: 'quiz',
            nodeId: `quiz-${q.id}`,
            sourceNodeId: q.nodeId,
            quizId: q.id,
            nodeLabel: q.nodeLabel,
            label: q.title,
            subcategoryIds: [],
            quizIds: [q.id],
        }));
        return [...nodeTopics, ...quizTopics];
    }, [selectedExamNodeIds, selectedExamQuizzes, nodes, nodeMappings, nodeDomainMap, effectiveHiddenIds]);

    const triggerReloadButton = () => {
        setShowReloadButton(true);
        if (reloadTimeoutRef.current) clearTimeout(reloadTimeoutRef.current);
        reloadTimeoutRef.current = setTimeout(() => {
            setShowReloadButton(false);
        }, 4000);
    };

    const fireFamilyFireworks = () => {
        const duration = 4 * 1000;
        const animationEnd = Date.now() + duration;
        const defaults = { startVelocity: 45, spread: 360, ticks: 100, zIndex: 10000 };

        const interval: any = setInterval(function () {
            const timeLeft = animationEnd - Date.now();
            if (timeLeft <= 0) return clearInterval(interval);
            const particleCount = 80 * (timeLeft / duration);
            // Force origin higher up so it falls through the view
            confetti({ ...defaults, particleCount, origin: { x: Math.random(), y: 0.2 } });
        }, 250);
    };

    useEffect(() => {
        return () => {
            if (reloadTimeoutRef.current) clearTimeout(reloadTimeoutRef.current);
        };
    }, []);

    // Handle Focus and Celebration Trigger from URL
    useEffect(() => {
        const searchParams = new URLSearchParams(window.location.search);
        const focusNodeParam = searchParams.get('focusNode');
        const nodeIdParam = searchParams.get('nodeId');
        const scrollTargetId = focusNodeParam || nodeIdParam;
        const source = searchParams.get('source');
        const quizTitleParam = searchParams.get('quizTitle');

        if (!scrollTargetId || nodes.length === 0) return;

        const targetNode = nodes.find(n => n.id === scrollTargetId);
        if (!targetNode) return;

        // 1. Process Smooth Scroll (Only once per scrollTargetId)
        if (scrollTargetId !== processedScrollId) {
            setProcessedScrollId(scrollTargetId);
            setTimeout(() => {
                const element = document.getElementById(`node-container-${scrollTargetId}`);
                if (element) {
                    element.scrollIntoView({ behavior: 'smooth', block: 'center' });
                }
            }, 500);

            // Clean URL after a delay to prevent "sticky" parameters (like source=quiz)
            setTimeout(() => {
                const newUrl = window.location.pathname + window.location.search.replace(/([?&])(focusNode|source|quizTitle|quizScore|score|nodeCompleted|familyCompleted)=[^&]+(&|$)/g, '$1').replace(/[?&]$/, '');
                window.history.replaceState({}, '', newUrl);
                replaceCurrentAppRoute(newUrl);
            }, 6000);
        }

        const effectiveGradeLevel = searchParams.get('grade') || gradeLevel;
        const gradeKey = effectiveGradeLevel ? `grade-${effectiveGradeLevel}` : null;

        // If map completion is pending, suppress the other local celebrations
        const completedMaps = (session?.tourStatus as any)?.completedMaps || {};
        const isMapCompletionPending = (gradeKey && completedMaps[gradeKey] === 'pending_celebration') ||
            completedMaps[categoryId] === 'pending_celebration';
        if (isMapCompletionPending) {
            return;
        }

        // 2. Process Celebrations & Overlay Trigger Sequences
        // STRICT REQUIREMENT: Celebrations only occur when explicitly returning from a freshly finished quiz (source === 'quiz')
        // and targeting a specific node via focusNode. Never when merely reviewing or browsing previous results!
        if (source === 'quiz' && focusNodeParam && focusNodeParam !== processedCelebrationId && !focusNodeParam.endsWith('mastery')) {
            const focusId = focusNodeParam;
            const tourStatus = (session?.tourStatus as any) || {};
            const awardedNodes = tourStatus.awardedNodes || {};
            const awardedUnits = tourStatus.awardedUnits || {};
            const isMapPreviouslyCompleted = !!(
                (gradeKey && completedMaps[gradeKey]) ||
                tourStatus.completedMaps?.[categoryId] ||
                tourStatus.completedMaps?.[String(categoryId)]
            );

            // CHECK FAMILY COMPLETION
            const findParentContainer = (startNodeId: string): ArithmeticNode | null => {
                if (startNodeId.endsWith('mastery')) return null;
                const queue = [startNodeId];
                const visited = new Set<string>();
                while (queue.length > 0) {
                    const cid = queue.shift()!;
                    if (visited.has(cid)) continue;
                    visited.add(cid);
                    const cnode = nodes.find(n => n.id === cid);
                    if (!cnode) continue;
                    for (const rid of cnode.requires) {
                        const rnode = nodes.find(n => n.id === rid);
                        if (rnode?.behavior === 'container') return rnode;
                        queue.push(rid);
                    }
                }
                return null;
            };

            const parentContainer = findParentContainer(focusId);
            const isFamilyMastery =
                !focusId.endsWith('mastery') &&
                !!parentContainer &&
                !awardedUnits[parentContainer.id] &&
                searchParams.get('familyCompleted') === 'true';

            const isNodeCompleted =
                !focusId.endsWith('mastery') &&
                !awardedNodes[focusId] &&
                searchParams.get('nodeCompleted') === 'true';

            const celebrationTargetNode = nodes.find(n => n.id === focusId);
            const titleQuiz = quizTitleParam ? decodeURIComponent(quizTitleParam) : (celebrationTargetNode?.label || "cuestionario");

            const quizScoreParam = searchParams.get('quizScore') || searchParams.get('score');
            const quizScoreNum = Number(quizScoreParam) || 0;
            const hasScoreBonus = quizScoreNum >= 8.0;

            setProcessedCelebrationId(focusId);
            setCelebratingNodeId(focusId);
            setCelebratingQuizTitle(titleQuiz);
            setCelebratingHasScoreBonus(hasScoreBonus);
            const parentLabel = parentContainer?.label || 'la unidad';
            setCelebratingUnitTitle(parentLabel);

            if (isFamilyMastery) {
                setCelebrationType('family');
                setPendingSequence('silver_then_gold_then_cup');
            } else if (isNodeCompleted) {
                // Double reward (Quiz + Subtopic/Node completed!)
                setCelebrationType('double');
                setPendingSequence('silver_then_gold');
            } else {
                // Quiz only completed
                setCelebrationType('quiz');
                setPendingSequence('silver');
            }

            setTimeout(() => {
                setShowCelebrationDialog(true);
                if (isFamilyMastery) {
                    fireFamilyFireworks();
                } else {
                    confetti({
                        particleCount: 150,
                        spread: 70,
                        origin: { y: 0.6 },
                        colors: ['#3b82f6', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981']
                    });
                }

                // Compute and award bonus credits with grade awareness and double-reward protection
                const creditConfig = getCreditConfig(categoryId, effectiveGradeLevel);

                // Check if this roadmap is a Grade Roadmap (g1-g9)
                const isGradeMap = !!(effectiveGradeLevel || nodes.some(n => typeof n.id === 'string' && /^g[1-9]-/.test(n.id)));
                const gradeNumMatch = effectiveGradeLevel ? String(effectiveGradeLevel).match(/([1-9])/) : null;
                const gradeNum = gradeNumMatch ? Number(gradeNumMatch[1]) : (nodes.find(n => /^g([1-9])-/.test(n.id))?.id?.match(/^g([1-9])-/)?.[1] ? Number(RegExp.$1) : 1);

                // Base map quiz IDs to avoid double rewarding (arithmetic for grades 1-7, algebra for grades 8-9)
                const baseQuizIds = (gradeNum >= 8)
                    ? getAlgebraQuizIds(allQuizzes, nodeMappings)
                    : getArithmeticQuizIds(allQuizzes, nodeMappings);

                // Helper: quiz was already realized outside/prior in base map
                const isQuizDoneInBaseMap = (q: any) => {
                    const qId = Number(q.id);
                    if (!baseQuizIds.has(qId)) return false;
                    const p = progressMap[qId];
                    if (p === 'completed') {
                        return true;
                    }
                    return false;
                };

                let eligibleNodeQuizCount = nodeTotalQuizzes[focusId] || 1;
                let eligibleFamilyQuizCount = parentContainer ? (nodeTotalQuizzes[parentContainer.id] || eligibleNodeQuizCount) : eligibleNodeQuizCount;

                if (isGradeMap && celebrationTargetNode) {
                    const targetNodeQuizzes = getQuizzesForNode(celebrationTargetNode, allQuizzes, nodeMappings);
                    if (targetNodeQuizzes.length > 0) {
                        const eligible = targetNodeQuizzes.filter(q => !isQuizDoneInBaseMap(q));
                        eligibleNodeQuizCount = eligible.length;
                    }

                    if (parentContainer) {
                        const familyNodeIds: string[] = [parentContainer.id];
                        const queue = [parentContainer.id];
                        const visited = new Set<string>();
                        while (queue.length > 0) {
                            const cid = queue.shift()!;
                            if (visited.has(cid)) continue;
                            visited.add(cid);
                            const children = nodes.filter(n => n.requires && n.requires.includes(cid));
                            for (const ch of children) {
                                if (ch.behavior !== 'container' && !ch.id.endsWith('mastery')) {
                                    familyNodeIds.push(ch.id);
                                    queue.push(ch.id);
                                }
                            }
                        }
                        const familyNodes = nodes.filter(n => familyNodeIds.includes(n.id));
                        const familyQuizzes: any[] = [];
                        familyNodes.forEach(fn => {
                            familyQuizzes.push(...getQuizzesForNode(fn, allQuizzes, nodeMappings));
                        });
                        const seenIds = new Set<number>();
                        const uniqueFamilyQuizzes = familyQuizzes.filter(q => {
                            if (seenIds.has(Number(q.id))) return false;
                            seenIds.add(Number(q.id));
                            return true;
                        });
                        if (uniqueFamilyQuizzes.length > 0) {
                            const eligibleFam = uniqueFamilyQuizzes.filter(q => !isQuizDoneInBaseMap(q));
                            eligibleFamilyQuizCount = eligibleFam.length;
                        }
                    }
                }

                const extraScoreBonus = hasScoreBonus ? creditConfig.scoreBonus : 0;
                let bonusCredits = creditConfig.baseRate + extraScoreBonus; // base: quiz completed
                let bonusReason = 'quiz_completed';
                if (isFamilyMastery) {
                    bonusCredits = (eligibleFamilyQuizCount * creditConfig.baseRate);
                    bonusReason = 'family_completed';
                } else if (isNodeCompleted) {
                    bonusCredits = (eligibleNodeQuizCount * creditConfig.baseRate);
                    bonusReason = 'node_completed';
                }
                setCelebrationCredits(bonusCredits);

                // Persist bonus on server (even if 0 credits when all quizzes were already in base map, to record node/family completion)
                if (isFamilyMastery || isNodeCompleted) {
                    const awardCredits = isFamilyMastery
                        ? (eligibleFamilyQuizCount * creditConfig.baseRate)
                        : (eligibleNodeQuizCount * creditConfig.baseRate);

                    fetch('/api/user/award-bonus', {
                        method: 'POST',
                        credentials: 'include',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            credits: awardCredits,
                            reason: bonusReason,
                            nodeId: focusId,
                            familyId: parentContainer?.id,
                            categoryId,
                            grade: effectiveGradeLevel
                        })
                    }).catch(() => {});
                }
                // Clear pendingMedalAlert from server so dashboard doesn't show it again
                fetch('/api/user/clear-medal-alert', { method: 'POST', credentials: 'include' }).catch(() => {});
                const newUrl = window.location.pathname + window.location.search.replace(/([?&])(focusNode|source|quizTitle|quizScore|score|nodeCompleted|familyCompleted)=[^&]+(&|$)/g, '$1').replace(/[?&]$/, '');
                window.history.replaceState({}, '', newUrl);
                replaceCurrentAppRoute(newUrl);
            }, 700);
        }
    }, [nodes, allQuizzes, processedScrollId, processedCelebrationId, nodeProgress, progressMap]);

    // Calculate a Set of all quiz IDs that belong to this specific roadmap
    // (Native, additional subcategories, or guest quizzes)
    const mapQuizIds = useMemo(() => {
        const ids = new Set<number>();
        if (!displayNodes || !allQuizzes) return ids;

        // 1. Pre-calculate criteria for all visible nodes to avoid repeated finds/maps
        const criteriaList = displayNodes.map(node => {
            const mapping = nodeMappings?.find(m => m.nodeId === node.id);
            const subId = mapping ? mapping.subcategoryId : node.subcategoryId;
            const additionalSubs = mapping?.additionalSubcategories || node.additionalSubcategories || [];
            const guestQuizzes = (mapping?.additionalQuizzes && mapping.additionalQuizzes.length > 0)
                ? mapping.additionalQuizzes
                : (node.additionalQuizzes || []);
            
            return {
                subId: subId ? Number(subId) : null,
                additionalSubs: additionalSubs.map(Number),
                guestQuizzes: guestQuizzes.map(Number)
            };
        });

        // 2. Single pass over quizzes to check against all criteria
        allQuizzes.forEach(q => {
            if (!q) return;
            const qSubId = q.subcategoryId ? Number(q.subcategoryId) : null;
            const qId = Number(q.id);

            for (const criteria of criteriaList) {
                const matches = 
                    (criteria.subId !== null && qSubId === criteria.subId) ||
                    (qSubId !== null && criteria.additionalSubs.includes(qSubId)) ||
                    (criteria.guestQuizzes.includes(qId));

                if (matches) {
                    ids.add(qId);
                    break; // Move to next quiz
                }
            }
        });

        return ids;
    }, [displayNodes, nodeMappings, allQuizzes]);

    // Automatic Scroll to Last Worked Node FOR THIS MAP / GRADE (if no focusNode in URL)
    useEffect(() => {
        const searchParams = new URLSearchParams(window.location.search);
        const focusId = searchParams.get('focusNode');
        const hasSubId = searchParams.get('subId');
        const hasNodeId = searchParams.get('nodeId');
        const effectiveGradeLevel = searchParams.get('grade') || gradeLevel;
        const gradeKey = effectiveGradeLevel ? `grade-${effectiveGradeLevel}` : null;
        const currentMapKey = gradeKey || `cat-${categoryId}`;

        // If we have a focusNode, a subId (open dialog), or nodeId, we consider the "initial focus" 
        // as handled by the URL and we should NOT trigger the automatic "Last Worked" scroll later.
        if (focusId || hasSubId || hasNodeId) {
            lastWorkedScrollKey.current = currentMapKey;
            return;
        }

        // We skip if nodes aren't ready or if we already processed the scroll for this specific map/grade.
        if (displayNodes.length === 0 || allQuizzes.length === 0 || lastWorkedScrollKey.current === currentMapKey) return;

        const isUserAdmin = isAdmin || session?.role === 'admin';
        const isMapPreviouslyCompleted = !isUserAdmin && !!(
            (gradeKey && (session?.tourStatus as any)?.completedMaps?.[gradeKey]) ||
            (!gradeKey && ((session?.tourStatus as any)?.completedMaps?.[categoryId] ||
                          (session?.tourStatus as any)?.completedMaps?.[String(categoryId)]))
        );

        // If map was previously completed, check if admin added new quizzes to any visible node
        const newContentNode = displayNodes.find(n => {
            if (n.behavior === 'container' || n.id.endsWith('mastery')) return false;
            const total = nodeTotalQuizzes[n.id] || 0;
            const done = nodeCompletedCount[n.id] || 0;
            return total > 0 && done < total;
        });

        if (isMapPreviouslyCompleted && newContentNode) {
            lastWorkedScrollKey.current = currentMapKey;
            const nodeId = newContentNode.id;

            setTimeout(() => {
                const element = document.getElementById(`node-container-${nodeId}`);
                if (element) {
                    element.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    setShowNewContentHint(nodeId);
                    setTimeout(() => setShowNewContentHint(null), 6000);
                }
            }, 800);
            return;
        }

        // Filter quizzes to ONLY those that belong to nodes in THIS map and have been worked on
        const mapQuizzes = allQuizzes.filter(q => 
            mapQuizIds.has(q.id) && (q.status !== 'not_started' || (q.progressId && q.progressId > 0))
        );

        if (mapQuizzes.length === 0) return;

        // Find most recent interaction within THIS map
        const recentQuiz = [...mapQuizzes].sort((a, b) => {
            // Priority 1: Recent completion
            if (a.completedAt && b.completedAt) {
                return new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime();
            }
            if (a.completedAt) return -1;
            if (b.completedAt) return 1;
            
            // Priority 2: Most recently started (highest progressId)
            return (b.progressId || 0) - (a.progressId || 0);
        })[0];
            
        if (!recentQuiz) return;
        
        // Find node for this quiz in current visible map (excluding containers and mastery nodes)
        let targetNode = displayNodes.find(n => {
            if (n.behavior === 'container' || n.id.endsWith('mastery')) return false;
            const mapping = nodeMappings?.find(m => m.nodeId === n.id);
            const subId = mapping ? mapping.subcategoryId : n.subcategoryId;
            const additionalSubs = mapping?.additionalSubcategories || n.additionalSubcategories || [];
            const guestQuizzes = (mapping?.additionalQuizzes && mapping.additionalQuizzes.length > 0)
                ? mapping.additionalQuizzes
                : (n.additionalQuizzes || []);
            const qSubId = recentQuiz.subcategoryId;
            const qId = recentQuiz.id;

            return (
                (subId && Number(subId) === Number(qSubId)) ||
                (additionalSubs && additionalSubs.map(Number).includes(Number(qSubId))) ||
                (guestQuizzes && guestQuizzes.map(Number).includes(Number(qId)))
            );
        });

        if (targetNode) {
            lastWorkedScrollKey.current = currentMapKey;
            const nodeId = targetNode.id;
            
            setTimeout(() => {
                const element = document.getElementById(`node-container-${nodeId}`);
                if (element) {
                    element.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    // Show friendly hint
                    setShowLastWorkedHint(nodeId);
                    setTimeout(() => setShowLastWorkedHint(null), 5000);
                }
            }, 800);
        }
    }, [displayNodes, allQuizzes, mapQuizIds, nodeMappings, categoryId, gradeLevel, session, nodeTotalQuizzes, nodeCompletedCount]);

    // Search Logic
    const [searchQuery, setSearchQuery] = useState("");
    const [isSearchFocused, setIsSearchFocused] = useState(false);
    const searchRef = useRef<HTMLDivElement>(null);

    const filteredQuizzes = useMemo(() => {
        if (!searchQuery.trim() || !allQuizzes) return [];
        const lowerQuery = searchQuery.toLowerCase();
        
        return allQuizzes
            .filter(q => {
                if (!q) return false;
                
                // CRITICAL: Only include quizzes that actually belong to this roadmap
                // (Native quizzes, additional subcategories, or explicitly invited guest quizzes)
                if (!mapQuizIds.has(q.id)) return false;

                // Match by title OR exact ID
                return q.title.toLowerCase().includes(lowerQuery) || 
                       q.id.toString() === searchQuery.trim();
            })
            .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0))
            .slice(0, 10);
    }, [searchQuery, allQuizzes, mapQuizIds]);

    // Handle click outside to close search
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
                setIsSearchFocused(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const handleSearchSelect = (quiz: any) => {
        // Find the visible node that contains this quiz (considering static data and dynamic mappings)
        let targetNode = displayNodes.find(n => {
            const mapping = nodeMappings?.find(m => m.nodeId === n.id);
            const subId = mapping ? mapping.subcategoryId : n.subcategoryId;
            const additionalSubs = mapping?.additionalSubcategories || n.additionalSubcategories || [];
            const guestQuizzes = (mapping?.additionalQuizzes && mapping.additionalQuizzes.length > 0)
                ? mapping.additionalQuizzes
                : (n.additionalQuizzes || []);
            
            return Number(subId) === Number(quiz.subcategoryId) ||
                   (additionalSubs && additionalSubs.map(Number).includes(Number(quiz.subcategoryId))) ||
                   (guestQuizzes && guestQuizzes.map(Number).includes(Number(quiz.id)));
        });

        if (targetNode) {
            setSearchQuery("");
            setIsSearchFocused(false);
            // Open dialog and highlight quiz - NO panning per user request
            onNodeClick(targetNode, quiz.id);
        }
    };

    return (
        <TooltipProvider delayDuration={300}>
            <div
                ref={containerRef}
                className="relative w-full min-h-[600px] flex flex-col items-center bg-transparent pt-6 pb-8"
                onClick={() => setHighlightedNodeId(null)} // Click outside clears highlight
            >
            {styles}

            {/* Header */}
            {isKidsGrade ? (
                <div className="text-center mb-4 z-10 relative px-4 pointer-events-none">
                    <div className={cn(
                        "inline-flex items-center gap-2 px-3.5 py-1 rounded-full border text-xs font-black uppercase tracking-wider mb-2 backdrop-blur-md",
                        isGeometria
                            ? "bg-gradient-to-r from-teal-500/25 via-emerald-500/20 to-cyan-500/25 border-teal-400/50 text-teal-300 shadow-[0_0_22px_rgba(20,184,166,0.45)]"
                            : isEstadistica
                            ? "bg-gradient-to-r from-amber-500/25 via-yellow-500/20 to-orange-500/25 border-amber-400/50 text-amber-300 shadow-[0_0_22px_rgba(245,158,11,0.45)]"
                            : isGrade9
                            ? "bg-gradient-to-r from-violet-500/25 via-purple-500/20 to-indigo-500/25 border-violet-400/50 text-violet-300 shadow-[0_0_22px_rgba(139,92,246,0.45)]"
                            : isGrade8
                            ? "bg-gradient-to-r from-cyan-500/25 via-teal-500/20 to-sky-500/25 border-cyan-400/50 text-cyan-300 shadow-[0_0_22px_rgba(6,182,212,0.45)]"
                            : isGrade7
                            ? "bg-gradient-to-r from-amber-500/25 via-orange-500/20 to-red-500/25 border-amber-400/50 text-amber-300 shadow-[0_0_22px_rgba(245,158,11,0.45)]"
                            : isGrade6
                            ? "bg-gradient-to-r from-violet-500/25 via-fuchsia-500/20 to-cyan-500/25 border-violet-400/50 text-violet-300 shadow-[0_0_22px_rgba(139,92,246,0.45)]"
                            : isGrade4
                            ? "bg-gradient-to-r from-emerald-500/20 via-teal-500/20 to-amber-500/20 border-emerald-400/40 text-emerald-300 shadow-[0_0_20px_rgba(16,185,129,0.35)]"
                            : isGrade3
                            ? "bg-gradient-to-r from-cyan-500/20 via-teal-500/20 to-blue-500/20 border-cyan-400/40 text-cyan-300 shadow-[0_0_20px_rgba(6,182,212,0.35)]"
                            : isGrade2
                            ? "bg-gradient-to-r from-indigo-500/20 via-purple-500/20 to-cyan-500/20 border-indigo-400/40 text-indigo-300 shadow-[0_0_20px_rgba(99,102,241,0.35)]"
                            : "bg-gradient-to-r from-amber-500/20 via-pink-500/20 to-cyan-500/20 border-amber-400/40 text-amber-300 shadow-[0_0_20px_rgba(245,158,11,0.35)]"
                    )}>
                        <Sparkles className={cn("w-3.5 h-3.5", isGeometria ? "text-teal-300" : isEstadistica ? "text-amber-300" : isGrade9 ? "text-violet-300" : isGrade8 ? "text-cyan-300" : isGrade7 ? "text-amber-300" : isGrade6 ? "text-violet-300" : isGrade4 ? "text-emerald-300" : isGrade3 ? "text-cyan-300" : isGrade2 ? "text-indigo-400" : "text-yellow-300")} />
                        <span>{gradeThemeMeta ? gradeThemeMeta.badge : (isGrade1 ? "Mundo de Exploradores • 1° de Primaria" : isGrade2 ? "Misión Cósmica • 2° de Primaria" : isGrade3 ? "Expedición Submarina • 3° de Primaria" : isGrade4 ? "Templo de Exploradores • 4° de Primaria" : isGrade6 ? "Ciber-Nexo Matemático • 6° Grado" : isGrade7 ? "La Forja Titánica • 7° Grado" : isGrade8 ? "La Odisea del Álgebra • 8° Grado" : isGrade9 ? "El Vórtice del Álgebra Superior • 9° Grado" : "Mundo de Aventuras • 5° de Primaria")}</span>
                        <Sparkles className={cn("w-3.5 h-3.5", isGeometria ? "text-teal-300" : isEstadistica ? "text-amber-300" : isGrade9 ? "text-violet-300" : isGrade8 ? "text-cyan-300" : isGrade7 ? "text-amber-300" : isGrade6 ? "text-violet-300" : isGrade4 ? "text-emerald-300" : "text-cyan-300")} />
                    </div>
                    <h2 className="text-3xl md:text-5xl font-black pb-2 mb-3 md:mb-4 flex items-center justify-center gap-2.5 flex-wrap">
                        <span className="text-2xl md:text-4xl filter drop-shadow-[0_0_12px_rgba(255,255,255,0.4)] select-none">
                            {gradeThemeMeta ? gradeThemeMeta.emoji : (isGeometria ? "📐" : isEstadistica ? "📊" : isGrade9 ? "✨" : isGrade8 ? "🌀" : isGrade7 ? "🛡️" : isGrade6 ? "⚡" : isGrade4 ? "🏛️" : isGrade3 ? "🌊" : isGrade2 ? "🚀" : "🗺️")}
                        </span>
                        <span className={cn(
                            "text-transparent bg-clip-text pb-2 inline-block",
                            isGeometria
                                ? "bg-gradient-to-r from-teal-200 via-emerald-300 to-cyan-200 filter drop-shadow-[0_0_18px_rgba(20,184,166,0.55)]"
                                : isEstadistica
                                ? "bg-gradient-to-r from-amber-200 via-yellow-300 to-orange-200 filter drop-shadow-[0_0_18px_rgba(245,158,11,0.55)]"
                                : isGrade9
                                ? "bg-gradient-to-r from-violet-300 via-fuchsia-300 to-indigo-200 filter drop-shadow-[0_0_18px_rgba(139,92,246,0.55)]"
                                : isGrade8
                                ? "bg-gradient-to-r from-cyan-300 via-teal-300 to-sky-200 filter drop-shadow-[0_0_18px_rgba(6,182,212,0.55)]"
                                : isGrade7
                                ? "bg-gradient-to-r from-amber-300 via-orange-300 to-yellow-200 filter drop-shadow-[0_0_18px_rgba(245,158,11,0.55)]"
                                : isGrade6
                                ? "bg-gradient-to-r from-violet-300 via-fuchsia-300 to-cyan-300 filter drop-shadow-[0_0_18px_rgba(168,85,247,0.55)]"
                                : isGrade4
                                ? "bg-gradient-to-r from-emerald-300 via-teal-300 to-amber-300 filter drop-shadow-[0_0_16px_rgba(16,185,129,0.5)]"
                                : isGrade3
                                ? "bg-gradient-to-r from-cyan-300 via-teal-300 to-sky-300 filter drop-shadow-[0_0_16px_rgba(6,182,212,0.5)]"
                                : isGrade2
                                ? "bg-gradient-to-r from-indigo-300 via-purple-300 to-cyan-300 filter drop-shadow-[0_0_16px_rgba(99,102,241,0.5)]"
                                : "bg-gradient-to-r from-yellow-300 via-pink-400 to-cyan-300 filter drop-shadow-[0_0_16px_rgba(234,179,8,0.5)]"
                        )}>
                            {(gradeThemeMeta ? gradeThemeMeta.title : null) || title || (isGrade1 ? "Aventura de 1° de Primaria" : isGrade2 ? "Odisea Espacial de 2° de Primaria" : isGrade3 ? "Reino Submarino de 3° de Primaria" : isGrade4 ? "Templo de los Exploradores de 4° de Primaria" : isGrade6 ? "La Ciudadela Cuántica • 6° Grado" : isGrade7 ? "La Forja de los Titanes • 7° Grado" : isGrade8 ? "La Odisea del Álgebra • 8° Grado" : isGrade9 ? "El Vórtice del Álgebra Superior • 9° Grado" : "Mapa de 5° de Primaria")}
                        </span>
                    </h2>
                    <p className="text-cyan-100/90 max-w-2xl mx-auto text-sm md:text-base font-semibold leading-relaxed drop-shadow-sm">
                        {(gradeThemeMeta ? gradeThemeMeta.description : null) || description || (isGrade1 ? "¡Aprende jugando con conjuntos, números del 0 al 999, sumas, restas y el mundo de las medidas!" : isGrade2 ? "¡Viaja por la galaxia matemática, domina las tablas del 1 al 10, números hasta 99.999 y conquista las estrellas!" : isGrade3 ? "¡Sumérgete en los misterios del océano matemático, domina la división, números romanos, fracciones y tesoros numéricos!" : isGrade4 ? "¡Descubre los misterios de los templos antiguos, domina la división formal, MCM/MCD, fracciones, decimales y conquista el Gran Cetro!" : isGrade6 ? "¡Bienvenido a la secundaria cuántica! Domina proposiciones lógicas, polinomios, ecuaciones, divisibilidad, fracciones, decimales, enteros y educación financiera." : isGrade7 ? "¡Desafío titánico de 7° grado! Domina los números enteros (ℤ), racionales (ℚ), proporcionalidad, regla de tres, magnitudes y el despertar del álgebra." : isGrade8 ? "¡Inmersión en el álgebra formal! Domina números reales (ℝ), notación científica, operaciones de polinomios, productos notables, factorización sistemática, fracciones algebraicas y funciones." : isGrade9 ? "¡Desafío culminante de secundaria! Domina radicales, sistemas 2x2, la recta analítica, ecuaciones cuadráticas, exponenciales, logaritmos, sucesiones y finanzas." : "¡Explora los temas, supera cada misión matemática y conquista la Gran Corona de Maestría!")}
                    </p>
                </div>
            ) : (
                <div className="text-center mb-2 z-10 relative px-4 pointer-events-none">
                    <h2 className="text-4xl md:text-5xl font-extrabold theme-text-gradient pb-4 mb-1 filter drop-shadow-[0_0_15px_var(--theme-glow)] transition-all duration-500">
                        {title}
                    </h2>
                    {description && (
                        <p className="text-slate-300 max-w-2xl mx-auto text-lg font-medium leading-relaxed">
                            {description}
                        </p>
                    )}
                </div>
            )}

            <div
                className="w-full relative"
            >
                {/* Silver Cup Trophy Overlay (Center of screen, fixed) */}
                <AnimatePresence>
                    {showSilverCup && (
                        <div className="fixed inset-0 z-[10001] flex items-center justify-center p-4 bg-slate-950/75 pointer-events-none">
                            <motion.div
                                initial={{ opacity: 0, scale: 0.3, rotate: -35 }}
                                animate={{
                                    opacity: [0, 1, 1, 0],
                                    scale: [0.3, 1.25, 1.1, 0.5],
                                    rotate: [-35, 10, -10, 20]
                                }}
                                transition={{
                                    duration: 5.0,
                                    times: [0, 0.15, 0.85, 1],
                                    ease: "easeOut"
                                }}
                                className="flex flex-col items-center justify-center"
                            >
                                <div className="relative">
                                    {/* Large Glowing backdrop */}
                                    <div className="absolute inset-0 bg-blue-500/30 blur-3xl rounded-full scale-150 animate-pulse" />
                                    
                                    {/* Circular Trophy Disc Badge */}
                                    <div className="relative w-64 h-64 md:w-72 md:h-72 rounded-full overflow-hidden border-8 border-slate-200/50 bg-slate-950/95 flex items-center justify-center shadow-[0_0_90px_rgba(203,213,225,0.8)] backdrop-blur-md">
                                        <img 
                                            src={silverCupTrophyImage} 
                                            alt="Copa de Plata" 
                                            className="w-44 h-44 md:w-48 md:h-48 object-contain drop-shadow-[0_0_35px_rgba(255,255,255,0.8)]"
                                        />
                                    </div>
                                    
                                    {/* Double Burst Rings */}
                                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 md:w-72 md:h-72 border-4 border-white/20 rounded-full animate-ping scale-125" />
                                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 md:w-72 md:h-72 border-2 border-blue-400/20 rounded-full animate-ping scale-150" />
                                </div>
                                <h3 className="mt-8 text-2xl md:text-3xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-blue-300 via-white to-blue-200 drop-shadow-[0_0_15px_rgba(255,255,255,0.5)] tracking-wide">
                                    ¡COPA DE PLATA OBTENIDA!
                                </h3>
                            </motion.div>
                        </div>
                    )}
                </AnimatePresence>

                {/* Celebration Dialog Modal */}
                <AnimatePresence>
                    {showCelebrationDialog && celebratingNodeId && (
                        <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
                            <motion.div
                                initial={{ opacity: 0, scale: 0.8, y: 20 }}
                                animate={{ opacity: 1, scale: 1, y: 0 }}
                                exit={{ opacity: 0, scale: 0.8, y: 20 }}
                                className="bg-slate-900 border-2 border-yellow-500/50 rounded-3xl p-8 max-w-sm w-full shadow-[0_0_50px_rgba(234,179,8,0.3)] text-center relative overflow-hidden"
                            >
                                {/* Decoration */}
                                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-yellow-500 to-transparent" />

                                <div className="mb-6 relative inline-block">
                                    <div className={cn(
                                        "absolute inset-0 blur-3xl rounded-full scale-110",
                                        celebrationType === 'family' ? "bg-slate-400/30" : "bg-yellow-500/30"
                                    )} />
                                    <div className="relative p-1 rounded-3xl border border-white/10 shadow-2xl overflow-hidden bg-black w-56 h-56 flex items-center justify-center">
                                        <img 
                                            src={dialogImageSrc} 
                                            alt="Celebración" 
                                            className="w-full h-full object-cover object-top scale-[1.28] origin-top rounded-2xl"
                                        />
                                        {celebratingHasScoreBonus && (
                                            <motion.div
                                                initial={{ scale: 0.7, opacity: 0 }}
                                                animate={{ scale: 1, opacity: 1 }}
                                                className="absolute top-2 left-2 z-20 bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 text-slate-950 font-black text-[11px] px-2.5 py-1 rounded-full shadow-lg flex items-center gap-1 border border-yellow-200/60 uppercase tracking-wider animate-bounce"
                                            >
                                                <Sparkles className="w-3.5 h-3.5 text-slate-950 fill-current shrink-0" />
                                                <span>¡Bonus +3 Cr!</span>
                                            </motion.div>
                                        )}
                                    </div>
                                    <motion.div
                                        animate={{ scale: [1, 1.3, 1], rotate: [0, 15, -15, 0] }}
                                        transition={{ repeat: Infinity, duration: 2.5 }}
                                        className={cn(
                                            "absolute -top-2 -right-2 p-2 rounded-full shadow-xl border-2 z-10",
                                            celebrationType === 'family' ? "bg-slate-200 border-slate-400 text-slate-900" : "bg-yellow-400 border-yellow-600 text-slate-900"
                                        )}
                                    >
                                        {celebrationType === 'family' ? <Trophy className="w-5 h-5" /> : <Star className="w-5 h-5 fill-current" />}
                                    </motion.div>
                                </div>

                                <h2 className="text-2xl font-black text-white mb-2 uppercase tracking-tight">
                                    {celebrationType === 'family' && '¡UNIDAD COMPLETADA!'}
                                    {celebrationType === 'double' && '¡DOBLE LOGRO ALCANZADO!'}
                                    {celebrationType === 'quiz' && '¡CUESTIONARIO COMPLETADO!'}
                                    {celebrationType === 'node' && '¡TEMA COMPLETADO!'}
                                </h2>

                                {/* Credits earned badge */}
                                <div className={cn(
                                    "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full font-black text-sm mb-3 border",
                                    celebrationType === 'family'
                                        ? "bg-blue-950/80 border-blue-400/50 text-blue-300 shadow-[0_0_16px_rgba(96,165,250,0.4)]"
                                        : (celebrationType === 'quiz'
                                            ? "bg-red-950/80 border-red-400/50 text-red-300 shadow-[0_0_12px_rgba(248,113,113,0.35)]"
                                            : "bg-yellow-950/80 border-yellow-400/50 text-yellow-300 shadow-[0_0_16px_rgba(234,179,8,0.4)]")
                                )}>
                                    <span className="text-base">
                                        {celebrationType === 'family' ? '💎' : (celebrationType === 'quiz' ? '🪙' : '⭐')}
                                    </span>
                                    <span>+{celebrationCredits} Créditos</span>
                                </div>

                                <p className="text-slate-300 mb-6 font-medium leading-relaxed text-sm">
                                    {celebrationType === 'family' && (
                                        <>
                                            <span className="block text-yellow-300 font-black text-base mb-1">¡Genial!</span>
                                            Luego de un gran trabajo y mucha disciplina has logrado terminar la unidad <span className="text-yellow-400 font-bold">"{celebratingUnitTitle}"</span> completamente. ¡Sigue así, campeón! 🏆
                                        </>
                                    )}
                                    {celebrationType === 'double' && (
                                        <>
                                            ¡Increíble! Has completado el cuestionario <span className="text-yellow-400 font-bold">"{celebratingQuizTitle}"</span> y además has dominado el subtema <span className="text-yellow-400 font-bold">"{nodes.find(n => n.id === celebratingNodeId)?.label}"</span>. ¡Premio doble!
                                        </>
                                    )}
                                    {celebrationType === 'quiz' && (
                                        <>
                                            Genial, has completado el cuestionario <span className="text-yellow-400 font-bold">"{celebratingQuizTitle}"</span>, ¡vamos por el tema completo!
                                        </>
                                    )}
                                    {celebrationType === 'node' && (
                                        <>
                                            Has demostrado gran maestría en <span className="text-yellow-400 font-bold">"{nodes.find(n => n.id === celebratingNodeId)?.label}"</span>. ¡Sigue así!
                                        </>
                                    )}
                                </p>

                                {celebratingHasScoreBonus && getCreditConfig(categoryId, gradeLevel).scoreBonus > 0 && (
                                    <motion.div
                                        initial={{ scale: 0.9, opacity: 0 }}
                                        animate={{ scale: 1, opacity: 1 }}
                                        className="mb-4 py-2.5 px-3 rounded-2xl bg-gradient-to-r from-amber-500/25 via-yellow-500/20 to-amber-500/25 border-2 border-yellow-400/60 text-yellow-300 font-extrabold text-xs flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(234,179,8,0.35)]"
                                    >
                                        <Sparkles className="w-4 h-4 text-yellow-400 shrink-0 animate-pulse" />
                                        <span>⭐ ¡Excelente Nota (≥ 8.0)! +{getCreditConfig(categoryId, gradeLevel).scoreBonus} Créditos Extra</span>
                                    </motion.div>
                                )}

                                <Button
                                    onClick={handleCloseCelebrationDialog}
                                    className="w-full bg-gradient-to-r from-yellow-600 to-amber-500 hover:from-yellow-500 hover:to-amber-400 text-slate-950 font-black py-6 rounded-2xl shadow-[0_10px_20px_rgba(202,138,4,0.3)] transition-all hover:scale-[1.02] active:scale-95 text-base tracking-wider uppercase"
                                >
                                    {celebrationType === 'quiz' && '🥈 ¡A ver mi Medalla de Plata!'}
                                    {(celebrationType === 'double' || celebrationType === 'node') && '🥇🥈 ¡Dame mis Medallas!'}
                                    {celebrationType === 'family' && '🏆 ¡Quiero mi Copa de Plata!'}
                                </Button>
                            </motion.div>
                        </div>
                    )}
                </AnimatePresence>


                {/* Search Bar and Legend - Top Right on Desktop */}
                <div className="md:absolute md:top-4 md:right-4 relative z-30 flex flex-col items-center md:items-stretch gap-3 w-full md:w-[280px] lg:w-[305px] pointer-events-none mt-4 md:mt-0 px-2 sm:px-4 md:px-0">
                    {/* Search Bar */}
                    <div
                        ref={searchRef}
                        className="pointer-events-auto relative z-30 w-full max-w-[280px] sm:max-w-sm md:max-w-none md:w-full"
                    >
                        <div className="relative group">
                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                <Search className="h-4 w-4 text-slate-400 group-focus-within:text-blue-400 transition-colors" />
                            </div>
                            <input
                                type="text"
                                className="block w-full pl-10 pr-10 py-2 bg-slate-900/90 border border-slate-700 rounded-xl text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 shadow-2xl backdrop-blur-md transition-all"
                                placeholder="Buscar cuestionario..."
                                value={searchQuery}
                                onChange={(e) => {
                                    setSearchQuery(e.target.value);
                                    setIsSearchFocused(true);
                                }}
                                onFocus={() => setIsSearchFocused(true)}
                            />
                            {searchQuery && (
                                <button
                                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-500 hover:text-white"
                                    onClick={() => setSearchQuery("")}
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            )}
                        </div>

                        {/* Search Results Dropdown */}
                        <AnimatePresence>
                            {isSearchFocused && searchQuery && (
                                <motion.div
                                    initial={{ opacity: 0, y: -10, scale: 0.95 }}
                                    animate={{ opacity: 1, y: 0, scale: 1 }}
                                    exit={{ opacity: 0, y: -10, scale: 0.95 }}
                                    className="absolute top-full right-0 mt-3 w-full max-w-[280px] sm:max-w-[320px] md:max-w-none bg-slate-900/95 border border-slate-700 rounded-2xl shadow-[0_20px_50px_rgba(0,0,0,0.5)] backdrop-blur-xl overflow-hidden max-h-[400px] overflow-y-auto custom-scrollbar z-40"
                                >
                                    <div className="px-3 py-2 border-b border-slate-800 text-[9px] text-slate-500 uppercase tracking-wider font-bold">
                                        Resultados en el Mapa ({filteredQuizzes.length})
                                    </div>
                                    {filteredQuizzes.length > 0 ? (
                                        <div className="py-2">
                                            {filteredQuizzes.map(quiz => {
                                                const isCompleted = quiz.status === 'completed';
                                                return (
                                                    <button
                                                        key={quiz.id}
                                                        onClick={() => handleSearchSelect(quiz)}
                                                        className="w-full text-left px-4 py-3 hover:bg-slate-800/50 transition-all flex items-start gap-3 group border-b border-white/5 last:border-0"
                                                    >
                                                        <div className={cn(
                                                            "mt-0.5 w-6 h-6 rounded-full flex items-center justify-center border shrink-0",
                                                            isCompleted ? "bg-green-500/10 border-green-500/30" : "bg-blue-500/10 border-blue-500/30"
                                                        )}>
                                                            {isCompleted ? (
                                                                <CheckCircle2 className="w-3.5 h-3.5 text-green-500" />
                                                            ) : (
                                                                <PlayCircle className="w-3.5 h-3.5 text-blue-400" />
                                                            )}
                                                        </div>
                                                        <div className="flex-1 min-w-0">
                                                            <div className="text-sm font-semibold text-slate-200 group-hover:text-white leading-tight">
                                                                {quiz.title}
                                                            </div>
                                                            {quiz.description && (
                                                                <div className="text-[11px] text-slate-400 mt-0.5 line-clamp-2 italic">
                                                                    {quiz.description}
                                                                </div>
                                                            )}
                                                            <div className={cn(
                                                                "text-[10px] font-bold uppercase tracking-wider mt-1",
                                                                isCompleted ? "text-green-500" : "text-blue-400"
                                                            )}>
                                                                {isCompleted ? "Actividad Reciente" : "Actividad Pendiente"}
                                                            </div>
                                                        </div>
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    ) : (
                                        <div className="p-6 text-center">
                                            <AlertTriangle className="h-8 w-8 text-slate-700 mx-auto mb-2" />
                                            <p className="text-slate-500 text-sm">No encontramos "{searchQuery}"</p>
                                        </div>
                                    )}
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>

                    {/* Armar Parcial / Simulacro + Preparar Clase (IA) + Asignar Actividades + Personalizar Mapa toggles */}
                    {session?.userId && (
                        <div className="pointer-events-auto relative z-30 w-full max-w-[280px] sm:max-w-sm md:max-w-none flex flex-col gap-2">
                            {(isTeacher || isAdmin) && onOpenCustomizeMode && (
                                <Tooltip delayDuration={450}>
                                    <TooltipTrigger asChild>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                if (isCustomizeMode) {
                                                    onExitCustomizeMode?.();
                                                    return;
                                                }
                                                onOpenCustomizeMode();
                                            }}
                                            className={cn(
                                                "w-full flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-extrabold uppercase tracking-wider border transition-all shadow-lg backdrop-blur-md",
                                                isCustomizeMode && customizeClassroom
                                                    ? "bg-teal-600 text-white border-teal-300 shadow-[0_0_20px_rgba(20,184,166,0.5)] hover:bg-teal-500"
                                                    : "bg-slate-900/90 text-teal-300 border-teal-500/45 hover:bg-teal-500/20 hover:border-teal-400"
                                            )}
                                        >
                                            <SlidersHorizontal className="w-4 h-4 shrink-0" />
                                            <span className="truncate">
                                                {isCustomizeMode && customizeClassroom
                                                    ? `Salir de Personalizar`
                                                    : "Personalizar para grupo"}
                                            </span>
                                            {isCustomizeMode && customizeHiddenIds.length > 0 && (
                                                <span className="ml-0.5 px-1.5 py-0.5 rounded-full bg-rose-500/90 text-white text-[10px] font-black leading-none">
                                                    -{customizeHiddenIds.length}
                                                </span>
                                            )}
                                        </button>
                                    </TooltipTrigger>
                                    <TooltipContent side="left" className="max-w-[240px] bg-slate-900/95 border border-white/15 text-slate-100 text-xs leading-snug px-3 py-2 shadow-xl backdrop-blur-md z-[80]">
                                        Crea o edita una versión solo para un grupo (sin alterar el Mapa Oficial).
                                    </TooltipContent>
                                </Tooltip>
                            )}

                            {(isTeacher || isAdmin) && onOpenAssignMode && (
                                <Tooltip delayDuration={450}>
                                    <TooltipTrigger asChild>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                if (isAssignMode) {
                                                    onExitAssignMode?.();
                                                    return;
                                                }
                                                onOpenAssignMode();
                                            }}
                                            className={cn(
                                                "w-full flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-extrabold uppercase tracking-wider border transition-all shadow-lg backdrop-blur-md",
                                                isAssignMode && assignTargetClassroom
                                                    ? "bg-emerald-600 text-white border-emerald-300 shadow-[0_0_20px_rgba(16,185,129,0.5)] hover:bg-emerald-500"
                                                    : "bg-slate-900/90 text-emerald-300 border-emerald-500/45 hover:bg-emerald-500/20 hover:border-emerald-400"
                                            )}
                                        >
                                            <UserPlus className="w-4 h-4 shrink-0" />
                                            <span className="truncate">
                                                {isAssignMode && assignTargetClassroom
                                                    ? `Salir de Asignar (${assignTargetClassroom.name})`
                                                    : "Asignar Actividades"}
                                            </span>
                                            {queuedAssignQuizzes.length > 0 && (
                                                <span className="ml-0.5 px-1.5 py-0.5 rounded-full bg-white/20 text-white text-[10px] font-black leading-none">
                                                    {queuedAssignQuizzes.length}
                                                </span>
                                            )}
                                        </button>
                                    </TooltipTrigger>
                                    <TooltipContent side="left" className="max-w-[240px] bg-slate-900/95 border border-white/15 text-slate-100 text-xs leading-snug px-3 py-2 shadow-xl backdrop-blur-md z-[80]">
                                        Selecciona nodos o cuestionarios del mapa y asígnalos en lote a un grupo o alumno.
                                    </TooltipContent>
                                </Tooltip>
                            )}

                            {(isTeacher || isAdmin) && onToggleClassBuilderMode && (
                                <Tooltip delayDuration={450}>
                                    <TooltipTrigger asChild>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                onToggleClassBuilderMode();
                                            }}
                                            className={cn(
                                                "w-full flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-extrabold uppercase tracking-wider border transition-all shadow-lg backdrop-blur-md",
                                                isClassBuilderMode
                                                    ? "bg-indigo-600 text-white border-indigo-300 shadow-[0_0_20px_rgba(99,102,241,0.55)] hover:bg-indigo-500"
                                                    : "bg-slate-900/90 text-indigo-300 border-indigo-500/45 hover:bg-indigo-500/20 hover:border-indigo-400"
                                            )}
                                        >
                                            <GraduationCap className="w-4 h-4 shrink-0" />
                                            <span>
                                                {isClassBuilderMode ? "Salir de Modo Clase" : "Preparar Clase (IA)"}
                                            </span>
                                            {(selectedClassNodes.length > 0 || selectedClassQuizzes.length > 0) && (
                                                <span className="ml-0.5 px-1.5 py-0.5 rounded-full bg-white/20 text-white text-[10px] font-black leading-none">
                                                    {selectedClassNodes.length + selectedClassQuizzes.length}
                                                </span>
                                            )}
                                        </button>
                                    </TooltipTrigger>
                                    <TooltipContent side="left" className="max-w-[240px] bg-slate-900/95 border border-white/15 text-slate-100 text-xs leading-snug px-3 py-2 shadow-xl backdrop-blur-md z-[80]">
                                        Elige nodos o temas específicos para generar tu guía de clase con IA y recursos.
                                    </TooltipContent>
                                </Tooltip>
                            )}

                            {!isSpectatorMode && session?.role !== 'parent' && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        if (onExternalExamBuilderModeChange) {
                                            onExternalExamBuilderModeChange(!isExamBuilderMode);
                                            return;
                                        }
                                        if (!isExamBuilderMode && isClassBuilderMode && onToggleClassBuilderMode) {
                                            onToggleClassBuilderMode();
                                        }
                                        if (!isExamBuilderMode && isAssignMode && onExitAssignMode) {
                                            onExitAssignMode();
                                        }
                                        setIsExamBuilderMode(!isExamBuilderMode);
                                    }}
                                    className={cn(
                                        "w-full flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-extrabold uppercase tracking-wider border transition-all shadow-lg backdrop-blur-md",
                                        isExamBuilderMode
                                            ? "bg-amber-500 text-slate-950 border-amber-300 shadow-[0_0_20px_rgba(245,158,11,0.45)] hover:bg-amber-400"
                                            : "bg-slate-900/90 text-amber-300 border-amber-500/40 hover:bg-amber-500/15 hover:border-amber-400"
                                    )}
                                >
                                    <Layers className="w-4 h-4 shrink-0" />
                                    <span>
                                        {isExamBuilderMode
                                            ? (isTeacher || isAdmin)
                                                ? "Salir de Armar Parcial"
                                                : "Salir de Simular Parcial"
                                            : (isTeacher || isAdmin)
                                                ? "Armar Parcial"
                                                : "Simular Parcial"}
                                    </span>
                                </button>
                            )}

                            {!isTeacher && !isSpectatorMode && session?.role !== 'parent' && (
                                <button
                                    type="button"
                                    onClick={() => setShowMapErrorNotebook(true)}
                                    className={cn(
                                        "w-full flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl text-xs font-extrabold uppercase tracking-wider border transition-all shadow-lg backdrop-blur-md",
                                        (mapErrorNotebook?.totalActiveErrors || 0) > 0
                                            ? "bg-rose-950/85 text-rose-200 border-rose-400/50 hover:bg-rose-900/80 shadow-[0_0_16px_rgba(244,63,94,0.22)]"
                                            : "bg-slate-900/90 text-emerald-300 border-emerald-500/35 hover:bg-emerald-500/10"
                                    )}
                                >
                                    <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                                    <span>Errores de esta materia</span>
                                    {(mapErrorNotebook?.totalActiveErrors || 0) > 0 ? (
                                        <span className="ml-0.5 px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-black leading-none">
                                            {mapErrorNotebook?.totalActiveErrors}
                                        </span>
                                    ) : (
                                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                                    )}
                                </button>
                            )}
                        </div>
                    )}

                    {/* Legend */}
                    {isKidsGrade ? (
                        <div className={cn(
                            "pointer-events-auto relative z-20 mx-auto md:mx-0 w-fit md:w-full bg-slate-900/95 backdrop-blur-xl border-2 p-3.5 rounded-2xl shadow-[0_10px_30px_rgba(0,0,0,0.5)] min-w-[200px] transition-all duration-200",
                            isGeometria ? "border-teal-500/40" : isEstadistica ? "border-amber-500/40" : isGrade9 ? "border-indigo-500/40" : isGrade8 ? "border-cyan-500/40" : isGrade7 ? "border-amber-500/40" : isGrade6 ? "border-violet-500/40" : isGrade4 ? "border-emerald-500/40" : isGrade3 ? "border-cyan-500/40" : isGrade2 ? "border-indigo-500/30" : "border-amber-500/30"
                        )}>
                            <button
                                type="button"
                                onClick={() => setIsLegendCollapsed(!isLegendCollapsed)}
                                className={cn(
                                    "w-full flex items-center justify-between gap-2 text-yellow-400 font-black text-xs uppercase tracking-wider select-none transition-colors hover:text-yellow-300",
                                    !isLegendCollapsed && "border-b border-white/10 pb-2 mb-3"
                                )}
                                title={isLegendCollapsed ? "Expandir leyenda" : "Minimizar leyenda"}
                            >
                                <div className="flex items-center gap-2 text-left min-w-0 flex-1">
                                    <Sparkles className="w-3.5 h-3.5 shrink-0 text-yellow-400" />
                                    <span className="font-black text-xs uppercase tracking-wide leading-tight whitespace-normal text-yellow-300">
                                        {gradeThemeMeta ? gradeThemeMeta.legend.title : (isGeometria ? "🗺️ Códice de la Geometría" : isEstadistica ? "🗺️ Códice de la Estadística" : isGrade9 ? "🗺️ Códice del Álgebra Superior" : isGrade8 ? "🗺️ Códice del Álgebra" : isGrade7 ? "🗺️ Códice de los Titanes" : isGrade6 ? "🗺️ Terminal Cuántica" : isGrade4 ? "🗺️ Mapa del Explorador" : isGrade3 ? "🧭 Brújula Marina" : isGrade2 ? "🛰️ Radar Cósmico" : "Guía del Explorador")}
                                    </span>
                                </div>
                                <div className="text-slate-400 hover:text-white p-0.5 shrink-0">
                                    {isLegendCollapsed ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
                                </div>
                            </button>

                            {!isLegendCollapsed && (
                                <>
                                    <div className="flex flex-col gap-3 text-[11px] text-slate-300 font-semibold">
                                        {(() => {
                                            const GeoReadyIcon = subjectSpec?.missionIcon || Compass;
                                            const StatReadyIcon = subjectSpec?.missionIcon || BarChart2;

                                            const renderGeoSwatch = (border: string, bg: string, lip: string, isHex: boolean, iconNode: React.ReactNode) => (
                                                <div
                                                    className="w-7 h-7 flex items-center justify-center shrink-0"
                                                    style={{ filter: `drop-shadow(0 2px 0 ${lip})` }}
                                                >
                                                    <span
                                                        className="w-full h-full p-[2px] flex items-center justify-center"
                                                        style={{ clipPath: isHex ? HEXAGON_CLIP : OCTAGON_CLIP, background: border }}
                                                    >
                                                        <span
                                                            className="w-full h-full flex items-center justify-center"
                                                            style={{ clipPath: isHex ? HEXAGON_CLIP : OCTAGON_CLIP, background: bg }}
                                                        >
                                                            {iconNode}
                                                        </span>
                                                    </span>
                                                </div>
                                            );

                                            return (
                                                <>
                                        {/* Castle / Unit / Space Base / Marine Base / Temple / Quantum Core / Bastion / Dominio */}
                                        <div className="flex items-center gap-3">
                                            {isGeometria ? (
                                                <div
                                                    className="w-7 h-7 flex items-center justify-center shrink-0"
                                                    style={{ filter: `drop-shadow(0 2px 0 ${isGirlGrade ? '#831843' : '#7c2d12'})` }}
                                                >
                                                    <GeometryParentShapeSvg
                                                        shape="triangle"
                                                        state="available"
                                                        isGirlGrade={isGirlGrade}
                                                        strokeWidth={7}
                                                        className="w-7 h-7"
                                                    />
                                                </div>
                                            ) : isEstadistica ? (
                                                <div
                                                    className="w-7 h-7 flex items-center justify-center shrink-0"
                                                    style={{ filter: 'drop-shadow(0 2px 0 #312e81)' }}
                                                >
                                                    <StatisticsParentShapeSvg
                                                        shape="histogram"
                                                        state="available"
                                                        isGirlGrade={isGirlGrade}
                                                        strokeWidth={6}
                                                        className="w-7 h-6"
                                                    />
                                                </div>
                                            ) : (
                                                <div className={cn(
                                                    "w-7 h-7 rounded-xl border-2 flex items-center justify-center shrink-0",
                                                    isGirlGrade
                                                        ? "border-fuchsia-300 bg-gradient-to-b from-fuchsia-500 to-purple-800 shadow-[0_3px_0_#581c87]"
                                                        : isGrade9
                                                        ? "border-indigo-300 bg-gradient-to-b from-indigo-500 to-purple-800 shadow-[0_3px_0_#312e81]"
                                                        : isGrade8
                                                        ? "border-cyan-300 bg-gradient-to-b from-cyan-500 to-sky-800 shadow-[0_3px_0_#155e75]"
                                                        : isGrade7
                                                        ? "border-amber-300 bg-gradient-to-b from-amber-500 to-orange-800 shadow-[0_3px_0_#7c2d12]"
                                                        : isGrade6
                                                        ? "border-violet-300 bg-gradient-to-b from-violet-500 to-indigo-800 shadow-[0_3px_0_#3b0764]"
                                                        : isGrade4
                                                        ? "border-emerald-300 bg-gradient-to-b from-emerald-500 to-teal-700 shadow-[0_3px_0_#064e3b]"
                                                        : isGrade3
                                                        ? "border-cyan-300 bg-gradient-to-b from-cyan-500 to-blue-700 shadow-[0_3px_0_#0e7490]"
                                                        : isGrade2
                                                        ? "border-indigo-300 bg-gradient-to-b from-indigo-500 to-purple-700 shadow-[0_3px_0_#312e81]"
                                                        : "border-amber-300 bg-gradient-to-b from-amber-400 to-orange-500 shadow-[0_3px_0_#7c2d12]"
                                                )}>
                                                    {isGirlGrade ? <Flower2 className="w-3.5 h-3.5 text-pink-200" /> : isGrade9 ? <Sparkles className="w-3.5 h-3.5 text-white" /> : isGrade8 ? <Layers className="w-3.5 h-3.5 text-white" /> : isGrade7 ? <Shield className="w-3.5 h-3.5 text-white" /> : isGrade6 ? <Zap className="w-3.5 h-3.5 text-white" /> : isGrade4 ? <Landmark className="w-3.5 h-3.5 text-white" /> : isGrade3 || isGrade2 ? <Compass className="w-3.5 h-3.5 text-white" /> : <BookOpen className="w-3.5 h-3.5 text-white" />}
                                                </div>
                                            )}
                                            <span className={cn(
                                                "leading-snug break-words",
                                                isGeometria ? (isGirlGrade ? "text-pink-300 font-extrabold" : "text-orange-300 font-extrabold") : isEstadistica ? "text-violet-300 font-extrabold" : isGirlGrade ? "text-pink-300 font-extrabold" : isGrade9 ? "text-indigo-300 font-extrabold" : isGrade8 ? "text-cyan-300 font-extrabold" : isGrade7 ? "text-amber-300 font-extrabold" : isGrade6 ? "text-violet-300 font-extrabold" : isGrade4 ? "text-emerald-300 font-extrabold" : isGrade3 ? "text-cyan-300 font-extrabold" : isGrade2 ? "text-indigo-300 font-extrabold" : "text-amber-300 font-extrabold"
                                            )}>
                                                {gradeThemeMeta ? gradeThemeMeta.legend.unit : (isGrade9 || isGrade8 ? "🌀 Dominio / Bloque Algebraico" : isGrade7 ? "🛡️ Bastión / Fortaleza Titánica" : isGrade6 ? "⚡ Núcleo / Bastión Cuántico" : isGrade4 ? "🏛️ Templo / Santuario" : isGrade3 ? "🫧 Arrecife / Base Marina" : isGrade2 ? "🪐 Base Espacial / Sector" : "🏰 Unidad Temática")}
                                            </span>
                                        </div>

                                        {/* Rocket / Explorer / Terminal / Flame / Sparkles - Ready to play */}
                                        <div className="flex items-center gap-3">
                                            {isGeometria ? (
                                                renderGeoSwatch(
                                                    isGirlGrade ? '#99f6e4' : '#67e8f9',
                                                    isGirlGrade ? 'linear-gradient(180deg, #2dd4bf, #9d174d)' : 'linear-gradient(180deg, #2dd4bf, #0e7490)',
                                                    isGirlGrade ? '#831843' : '#155e75',
                                                    false,
                                                    <GeoReadyIcon className="w-3.5 h-3.5 text-white" />
                                                )
                                            ) : isEstadistica ? (
                                                <div className={cn(
                                                    "w-7 h-7 rounded-full border-2 ring-1 ring-inset ring-white/25 flex items-center justify-center shrink-0",
                                                    isGirlGrade
                                                        ? "border-amber-200 bg-gradient-to-b from-amber-400 to-pink-600 shadow-[0_3px_0_#701a75]"
                                                        : "border-amber-200 bg-gradient-to-b from-amber-400 to-amber-600 shadow-[0_3px_0_#78350f]"
                                                )}>
                                                    <StatReadyIcon className="w-3.5 h-3.5 text-white" />
                                                </div>
                                            ) : (
                                                <div className={cn(
                                                    "w-7 h-7 rounded-xl border-2 flex items-center justify-center shrink-0",
                                                    isGirlGrade
                                                        ? "border-pink-300 bg-gradient-to-b from-pink-400 to-rose-600 shadow-[0_3px_0_#9f1239]"
                                                        : isGrade9
                                                        ? "border-indigo-300 bg-gradient-to-b from-indigo-400 to-purple-600 shadow-[0_3px_0_#4338ca]"
                                                        : isGrade8
                                                        ? "border-cyan-300 bg-gradient-to-b from-cyan-400 to-sky-600 shadow-[0_3px_0_#0284c7]"
                                                        : isGrade7
                                                        ? "border-amber-300 bg-gradient-to-b from-amber-400 to-orange-600 shadow-[0_3px_0_#9a3412]"
                                                        : isGrade6
                                                        ? "border-violet-300 bg-gradient-to-b from-violet-400 to-indigo-600 shadow-[0_3px_0_#312e81]"
                                                        : isGrade4
                                                        ? "border-emerald-300 bg-gradient-to-b from-emerald-400 to-green-600 shadow-[0_3px_0_#14532d]"
                                                        : isGrade3
                                                        ? "border-cyan-300 bg-gradient-to-b from-cyan-400 to-teal-600 shadow-[0_3px_0_#0f766e]"
                                                        : "border-sky-300 bg-gradient-to-b from-sky-400 to-blue-600 shadow-[0_3px_0_#1e3a8a]"
                                                )}>
                                                    {isGirlGrade ? <Flower2 className="w-3.5 h-3.5 text-white" /> : isGrade9 ? <Sparkles className="w-3.5 h-3.5 text-white" /> : isGrade8 ? <Sparkles className="w-3.5 h-3.5 text-white" /> : isGrade7 ? <Flame className="w-3.5 h-3.5 text-white" /> : isGrade6 ? <Terminal className="w-3.5 h-3.5 text-white" /> : isGrade4 ? <Compass className="w-3.5 h-3.5 text-white" /> : <Rocket className="w-3.5 h-3.5 text-white" />}
                                                </div>
                                            )}
                                            <span className={cn(
                                                "leading-snug break-words",
                                                isGeometria ? "text-teal-300 font-bold" : isEstadistica ? "text-amber-300 font-bold" : isGirlGrade ? "text-pink-300 font-bold" : isGrade9 ? "text-indigo-300 font-bold" : isGrade8 ? "text-cyan-300 font-bold" : isGrade7 ? "text-amber-300 font-bold" : isGrade6 ? "text-violet-300 font-bold" : isGrade4 ? "text-emerald-300 font-bold" : "text-sky-300 font-bold"
                                            )}>{gradeThemeMeta ? gradeThemeMeta.legend.ready : (isGeometria ? "📐 Desafío Geométrico" : isEstadistica ? "📈 Misión Estadística" : isGrade9 ? "⚔️ Misión de Álgebra Superior" : isGrade8 ? "⚔️ Misión Algebraica" : isGrade7 ? "⚔️ Misión Forjada" : isGrade6 ? "🔋 Misión en Línea" : isGrade4 ? "🧭 Misión Lista" : isGrade3 ? "🐬 Explorador en Marcha" : isGrade2 ? "🚀 Nave Lista" : "🚀 Listo para Jugar")}</span>
                                        </div>

                                        {/* Target - In progress */}
                                        <div className="flex items-center gap-3">
                                            {isGeometria ? (
                                                renderGeoSwatch(
                                                    isGirlGrade ? '#e9d5ff' : '#c4b5fd',
                                                    isGirlGrade ? 'linear-gradient(180deg, #d946ef, #9333ea)' : 'linear-gradient(180deg, #a78bfa, #6d28d9)',
                                                    '#4c1d95',
                                                    false,
                                                    <PencilRuler className="w-3.5 h-3.5 text-white" />
                                                )
                                            ) : isEstadistica ? (
                                                <div className={cn(
                                                    "w-7 h-7 rounded-full border-2 ring-1 ring-inset ring-white/25 flex items-center justify-center shrink-0",
                                                    isGirlGrade
                                                        ? "border-purple-200 bg-gradient-to-b from-purple-400 to-fuchsia-600 shadow-[0_3px_0_#581c87]"
                                                        : "border-teal-200 bg-gradient-to-b from-teal-300 to-emerald-600 shadow-[0_3px_0_#064e3b]"
                                                )}>
                                                    <TrendingUp className="w-3.5 h-3.5 text-white" />
                                                </div>
                                            ) : (
                                                <div className={cn(
                                                    "w-7 h-7 rounded-xl border-2 flex items-center justify-center shrink-0",
                                                    isGirlGrade
                                                        ? "border-purple-200 bg-gradient-to-b from-purple-400 to-fuchsia-600 shadow-[0_3px_0_#581c87]"
                                                        : "border-teal-200 bg-gradient-to-b from-teal-300 to-emerald-600 shadow-[0_3px_0_#064e3b]"
                                                )}>
                                                    {isGirlGrade ? <Wand2 className="w-3.5 h-3.5 text-white" /> : <Target className="w-3.5 h-3.5 text-white" />}
                                                </div>
                                            )}
                                            <span className={cn("leading-snug break-words", isGeometria ? "text-violet-300 font-bold" : isGirlGrade ? "text-purple-300 font-bold" : "text-teal-300 font-bold")}>{gradeThemeMeta ? gradeThemeMeta.legend.inProgress : (isGrade9 || isGrade8 ? "🔮 En Resolución" : isGrade7 ? "🌋 En Fundición" : isGrade6 ? "⚙️ En Decodificación" : isGrade4 ? "🏺 En Exploración" : isGrade3 ? "🌊 En Inmersión" : isGrade2 ? "🛸 En Órbita" : "🎯 En Progreso")}</span>
                                        </div>

                                        {/* Star - Completed */}
                                        <div className="flex items-center gap-3">
                                            {isGeometria ? (
                                                renderGeoSwatch(
                                                    isGirlGrade ? '#fbcfe8' : '#a7f3d0',
                                                    isGirlGrade ? 'linear-gradient(180deg, #fb7185, #e11d48)' : 'linear-gradient(180deg, #34d399, #059669)',
                                                    isGirlGrade ? '#9f1239' : '#14532d',
                                                    false,
                                                    isGirlGrade ? <Flower2 className="w-4 h-4 text-pink-100 fill-pink-200" /> : <Star className="w-4 h-4 text-yellow-300 fill-yellow-400" />
                                                )
                                            ) : isEstadistica ? (
                                                <div className={cn(
                                                    "w-7 h-7 rounded-full border-2 ring-1 ring-inset ring-white/25 flex items-center justify-center shrink-0",
                                                    isGirlGrade
                                                        ? "border-pink-200 bg-gradient-to-b from-pink-400 to-rose-600 shadow-[0_3px_0_#9f1239]"
                                                        : "border-emerald-200 bg-gradient-to-b from-emerald-400 to-green-600 shadow-[0_3px_0_#14532d]"
                                                )}>
                                                    {isGirlGrade ? <Flower2 className="w-4 h-4 text-pink-100 fill-pink-200" /> : <Star className="w-4 h-4 text-yellow-300 fill-yellow-400" />}
                                                </div>
                                            ) : (
                                                <div className={cn(
                                                    "w-7 h-7 rounded-xl border-2 flex items-center justify-center shrink-0",
                                                    isGirlGrade
                                                        ? "border-pink-200 bg-gradient-to-b from-pink-400 to-rose-600 shadow-[0_3px_0_#9f1239]"
                                                        : "border-emerald-200 bg-gradient-to-b from-emerald-400 to-green-600 shadow-[0_3px_0_#14532d]"
                                                )}>
                                                    {isGirlGrade ? <Flower2 className="w-4 h-4 text-pink-100 fill-pink-200" /> : <Star className="w-4 h-4 text-yellow-300 fill-yellow-400" />}
                                                </div>
                                            )}
                                            <span className={cn("leading-snug break-words", isGirlGrade ? "text-pink-300 font-bold" : "text-emerald-300 font-bold")}>{gradeThemeMeta ? gradeThemeMeta.legend.completed : (isGrade9 || isGrade8 ? "🏆 Desafío Conquistado" : isGrade7 ? "🏆 Reliquia Conquistada" : isGrade6 ? "💎 Algoritmo Conquistado" : isGrade4 ? "🏆 Reliquia Conquistada" : isGrade3 ? "💎 Perla Conquistada" : isGrade2 ? "🌟 Estrella Conquistada" : "⭐ ¡Misión Cumplida!")}</span>
                                        </div>

                                        {/* Lock - Locked */}
                                        <div className="flex items-center gap-3">
                                            {isGeometria ? (
                                                renderGeoSwatch(
                                                    '#64748b',
                                                    'linear-gradient(180deg, #475569, #1e293b)',
                                                    '#0f172a',
                                                    false,
                                                    <Lock className="w-3.5 h-3.5 text-amber-400" />
                                                )
                                            ) : isEstadistica ? (
                                                <div className="w-7 h-7 rounded-full border-2 border-slate-600 bg-gradient-to-b from-slate-700 to-slate-800 flex items-center justify-center shadow-[0_3px_0_#0f172a] shrink-0">
                                                    <Lock className="w-3.5 h-3.5 text-amber-400" />
                                                </div>
                                            ) : (
                                                <div className="w-7 h-7 rounded-xl border-2 border-slate-600 bg-gradient-to-b from-slate-700 to-slate-800 flex items-center justify-center shadow-[0_3px_0_#0f172a] shrink-0">
                                                    <Lock className="w-3.5 h-3.5 text-amber-400" />
                                                </div>
                                            )}
                                            <span className="leading-snug break-words text-slate-400">{gradeThemeMeta ? gradeThemeMeta.legend.locked : (isGrade9 || isGrade8 ? "🔒 Dominio Bloqueado" : isGrade7 ? "🔒 Sello Rúnico Bloqueado" : isGrade6 ? "🔒 Cortafuegos Bloqueado" : isGrade4 ? "🔒 Cámara Bloqueada" : isGrade3 ? "🔒 Gruta Cerrada" : isGrade2 ? "🔒 Sector Bloqueado" : "🔒 Nivel Bloqueado")}</span>
                                        </div>

                                        {/* Crown - Mastery */}
                                        <div className="flex items-center gap-3">
                                            <div className="w-7 h-7 rounded-xl border-2 border-yellow-300 bg-gradient-to-b from-yellow-400 to-purple-600 flex items-center justify-center shadow-[0_3px_0_#581c87] shrink-0">
                                                <Crown className="w-4 h-4 text-yellow-200 fill-yellow-300" />
                                            </div>
                                            <span className="leading-snug break-words text-yellow-300 font-extrabold">{gradeThemeMeta ? gradeThemeMeta.legend.mastery : (isGrade9 ? "👑 Gran Vórtice del Álgebra Superior de 9°" : isGrade8 ? "👑 Gran Vórtice de Maestría de 8°" : isGrade7 ? "👑 Gran Emblema Titánico de 7°" : isGrade6 ? "👑 Gran Orbe Cuántico de 6°" : isGrade1 ? "👑 Maestría de 1°" : isGrade2 ? "👑 Gran Trofeo Cósmico de 2°" : isGrade3 ? "🔱 Gran Tridente de 3°" : isGrade4 ? "👑 Gran Cetro de Maestría de 4°" : "👑 Maestría de 5°")}</span>
                                        </div>
                                                </>
                                            );
                                        })()}
                                    </div>

                                    {/* Total Counter */}
                                    {totalVisibleQuizzes > 0 && (
                                        <div className="mt-3 pt-2.5 border-t border-white/10 flex items-center justify-between text-xs text-slate-300">
                                            <span className="flex items-center gap-1.5 text-cyan-300 font-bold">
                                                <Award className="w-3.5 h-3.5" /> Misiones Totales:
                                            </span>
                                            <span className="font-mono font-bold text-yellow-400 text-sm">{totalVisibleQuizzes}</span>
                                        </div>
                                    )}
                                </>
                            )}
                        </div>
                    ) : (
                        <div className={cn(
                            "pointer-events-auto relative z-20 mx-auto md:mx-0 w-fit md:w-full bg-slate-900/90 backdrop-blur border p-3.5 rounded-xl shadow-xl min-w-[200px] transition-all duration-200",
                            isGeometria ? "border-teal-500/40" : isEstadistica ? "border-amber-500/40" : superMapTheme ? superMapTheme.legendBorderClass : "border-slate-700"
                        )}>
                            <button
                                type="button"
                                onClick={() => setIsLegendCollapsed(!isLegendCollapsed)}
                                className={cn(
                                    "w-full flex items-center justify-between font-bold text-xs uppercase tracking-wider select-none hover:text-white transition-colors",
                                    isGeometria ? "text-teal-300" : isEstadistica ? "text-amber-300" : superMapTheme ? superMapTheme.legendTitleClass : "text-slate-300",
                                    !isLegendCollapsed && "border-b border-slate-700 pb-2 mb-3"
                                )}
                                title={isLegendCollapsed ? "Expandir leyenda" : "Minimizar leyenda"}
                            >
                                <span>{isGeometria ? "Códice de Geometría" : isEstadistica ? "Códice de Estadística" : superMapTheme ? superMapTheme.codiceTitle : "Leyenda"}</span>
                                <div className="text-slate-400 hover:text-white p-0.5 shrink-0">
                                    {isLegendCollapsed ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
                                </div>
                            </button>

                            {!isLegendCollapsed && (
                                <div className="flex flex-col gap-3 text-[11px] text-slate-400 font-medium">
                                    {/* Parent Nodes */}
                                    <div className="flex items-center gap-3">
                                        {isGeometria ? (
                                            <div className="w-7 h-7 flex items-center justify-center shrink-0" style={{ filter: 'drop-shadow(0 2px 0 #7c2d12)' }}>
                                                <GeometryParentShapeSvg
                                                    shape="star"
                                                    state="available"
                                                    isGirlGrade={false}
                                                    strokeWidth={7}
                                                    className="w-7 h-7"
                                                />
                                            </div>
                                        ) : isEstadistica ? (
                                            <div className="w-7 h-7 flex items-center justify-center shrink-0" style={{ filter: 'drop-shadow(0 2px 0 #312e81)' }}>
                                                <StatisticsParentShapeSvg
                                                    shape="gauss"
                                                    state="available"
                                                    isGirlGrade={false}
                                                    strokeWidth={6}
                                                    className="w-7 h-6"
                                                />
                                            </div>
                                        ) : superMapTheme ? (
                                            <div className="w-7 h-7 flex items-center justify-center shrink-0" style={{ filter: `drop-shadow(0 2px 0 ${superMapTheme.parentPalette.lip})` }}>
                                                <SuperMapParentShapeSvg
                                                    theme={superMapTheme}
                                                    shape={superMapTheme.parentShapes[0]}
                                                    state="available"
                                                    strokeWidth={6}
                                                    className="w-7 h-6"
                                                />
                                            </div>
                                        ) : (
                                            <div className="w-7 h-7 rounded-2xl rotate-45 border-2 border-orange-500 bg-gradient-to-br from-orange-800 to-orange-500 flex items-center justify-center shadow-[0_0_10px_rgba(251,146,60,0.4)] shrink-0">
                                                <BookOpen className="w-3.5 h-3.5 -rotate-45 text-white" />
                                            </div>
                                        )}
                                        <span className={cn("font-bold", isGeometria ? "text-orange-300" : isEstadistica ? "text-violet-300" : superMapTheme ? superMapTheme.legendParentTextClass : "text-orange-300")}>
                                            {isGeometria ? "Macro-Dominios Geométricos" : isEstadistica ? "Macro-Dominios Estadísticos" : superMapTheme ? superMapTheme.macroDomainLabel : "Unidades / Temas Principales"}
                                        </span>
                                    </div>

                                    {/* Available - Not Started */}
                                    <div className="flex items-center gap-3">
                                        {isGeometria ? (
                                            <div className="w-7 h-7 flex items-center justify-center shrink-0" style={{ filter: 'drop-shadow(0 2px 0 #155e75)' }}>
                                                <span className="w-full h-full p-[2px] flex items-center justify-center" style={{ clipPath: OCTAGON_CLIP, background: '#67e8f9' }}>
                                                    <span className="w-full h-full flex items-center justify-center" style={{ clipPath: OCTAGON_CLIP, background: 'linear-gradient(180deg, #2dd4bf, #0e7490)' }}>
                                                        <Shapes className="w-3.5 h-3.5 text-white" />
                                                    </span>
                                                </span>
                                            </div>
                                        ) : isEstadistica ? (
                                            <div className="w-7 h-7 rounded-lg border-2 border-amber-200 ring-1 ring-inset ring-white/25 flex items-center justify-center shadow-[0_2px_0_#78350f] shrink-0" style={{ background: 'linear-gradient(180deg, #fbbf24, #d97706)' }}>
                                                <BarChart2 className="w-3.5 h-3.5 text-white" />
                                            </div>
                                        ) : superMapTheme ? (
                                            <SuperMapLegendBadge theme={superMapTheme} state="available" />
                                        ) : (
                                            <div className="w-7 h-7 rounded-full bg-slate-900 border-2 border-blue-500 shadow-[0_0_10px_rgba(59,130,246,0.3)] flex items-center justify-center shrink-0">
                                                <Play className="w-3.5 h-3.5 text-white fill-white ml-0.5" />
                                            </div>
                                        )}
                                        <span>Disponible sin iniciar</span>
                                    </div>

                                    {/* In Progress */}
                                    <div className="flex items-center gap-3">
                                        {isGeometria ? (
                                            <div className="w-7 h-7 flex items-center justify-center shrink-0" style={{ filter: 'drop-shadow(0 2px 0 #4c1d95)' }}>
                                                <span className="w-full h-full p-[2px] flex items-center justify-center" style={{ clipPath: OCTAGON_CLIP, background: '#c4b5fd' }}>
                                                    <span className="w-full h-full flex items-center justify-center" style={{ clipPath: OCTAGON_CLIP, background: 'linear-gradient(180deg, #a78bfa, #6d28d9)' }}>
                                                        <PencilRuler className="w-3.5 h-3.5 text-white" />
                                                    </span>
                                                </span>
                                            </div>
                                        ) : isEstadistica ? (
                                            <div className="w-7 h-7 rounded-lg border-2 border-teal-200 ring-1 ring-inset ring-white/25 flex items-center justify-center shadow-[0_2px_0_#064e3b] shrink-0" style={{ background: 'linear-gradient(180deg, #2dd4bf, #0d9488)' }}>
                                                <TrendingUp className="w-3.5 h-3.5 text-white" />
                                            </div>
                                        ) : superMapTheme ? (
                                            <SuperMapLegendBadge theme={superMapTheme} state="inProgress" />
                                        ) : (
                                            <div className="w-7 h-7 rounded-full bg-slate-900 border-2 border-[#5eead4] shadow-[0_0_10px_rgba(45,212,191,0.3)] flex items-center justify-center shrink-0">
                                                <Play className="w-3.5 h-3.5 text-[#2dd4bf] fill-[#2dd4bf] ml-0.5" />
                                            </div>
                                        )}
                                        <span>Disponible iniciado</span>
                                    </div>

                                    {/* Completed */}
                                    <div className="flex items-center gap-3">
                                        {isGeometria ? (
                                            <div className="w-7 h-7 flex items-center justify-center shrink-0" style={{ filter: 'drop-shadow(0 2px 0 #14532d)' }}>
                                                <span className="w-full h-full p-[2px] flex items-center justify-center" style={{ clipPath: OCTAGON_CLIP, background: '#a7f3d0' }}>
                                                    <span className="w-full h-full flex items-center justify-center" style={{ clipPath: OCTAGON_CLIP, background: 'linear-gradient(180deg, #34d399, #059669)' }}>
                                                        <Star className="w-3.5 h-3.5 text-yellow-300 fill-yellow-400" />
                                                    </span>
                                                </span>
                                            </div>
                                        ) : isEstadistica ? (
                                            <div className="w-7 h-7 rounded-lg border-2 border-emerald-200 ring-1 ring-inset ring-white/25 flex items-center justify-center shadow-[0_2px_0_#14532d] shrink-0" style={{ background: 'linear-gradient(180deg, #34d399, #059669)' }}>
                                                <Star className="w-3.5 h-3.5 text-yellow-300 fill-yellow-400" />
                                            </div>
                                        ) : superMapTheme ? (
                                            <SuperMapLegendBadge theme={superMapTheme} state="completed" />
                                        ) : (
                                            <div className="w-7 h-7 rounded-full bg-slate-900 border-2 border-green-500 shadow-[0_0_10px_rgba(34,197,94,0.3)] flex items-center justify-center shrink-0">
                                                <CheckCircle className="w-4 h-4 text-green-500" />
                                            </div>
                                        )}
                                        <span>Completado</span>
                                    </div>

                                    {/* Critical - Hexagon */}
                                    <div className="flex items-center gap-3">
                                        <div className="w-7 h-7 hexagon-mask border-2 border-red-400 bg-red-900/20 flex items-center justify-center shrink-0">
                                            <Hexagon className="w-3.5 h-3.5 text-red-400" />
                                        </div>
                                        <span>Crítico</span>
                                    </div>

                                    {/* Featured - Star */}
                                    <div className="flex items-center gap-3">
                                        <div className="w-7 h-7 rounded-full bg-slate-800 border-2 border-yellow-400 flex items-center justify-center shrink-0">
                                            <Star className="w-3.5 h-3.5 text-yellow-400 fill-yellow-400/20" />
                                        </div>
                                        <span>Destacado</span>
                                    </div>

                                    {/* Locked - Under Construction */}
                                    <div className="flex items-center gap-3">
                                        {isGeometria ? (
                                            <div className="w-7 h-7 flex items-center justify-center shrink-0" style={{ filter: 'drop-shadow(0 2px 0 #0f172a)' }}>
                                                <span className="w-full h-full p-[2px] flex items-center justify-center" style={{ clipPath: OCTAGON_CLIP, background: '#f59e0b' }}>
                                                    <span className="w-full h-full flex items-center justify-center" style={{ clipPath: OCTAGON_CLIP, background: 'linear-gradient(180deg, #475569, #1e293b)' }}>
                                                        <Lock className="w-3.5 h-3.5 text-amber-400" />
                                                    </span>
                                                </span>
                                            </div>
                                        ) : isEstadistica ? (
                                            <div className="w-7 h-7 rounded-lg border-2 border-slate-600 bg-gradient-to-b from-slate-700 to-slate-800 flex items-center justify-center shrink-0">
                                                <Lock className="w-3.5 h-3.5 text-amber-400" />
                                            </div>
                                        ) : superMapTheme ? (
                                            <SuperMapLegendBadge theme={superMapTheme} state="locked" />
                                        ) : (
                                            <div className="w-7 h-7 rounded-full bg-slate-900 border-2 border-amber-500 shadow-[0_0_10px_rgba(245,158,11,0.3)] flex items-center justify-center shrink-0">
                                                <Construction className="w-3.5 h-3.5 text-amber-500" />
                                            </div>
                                        )}
                                        <span>Próximamente</span>
                                    </div>

                                    {/* Total Counter */}
                                    {totalVisibleQuizzes > 0 && (
                                        <>
                                            <div className="h-px bg-slate-700 my-1" />
                                            <div className="flex items-center gap-2 text-indigo-300 font-medium justify-center pt-1">
                                                <BookOpen className="w-4 h-4" />
                                                <span>Total: {totalVisibleQuizzes} Cuestionarios</span>
                                            </div>
                                        </>
                                    )}
                                </div>
                            )}
                        </div>
                    )}
                </div>

                <div
                    className="w-full relative"
                >
                    {/* Fixed Reload Button - Appears on interaction */}
                    <AnimatePresence>
                        {showReloadButton && (
                            <motion.div
                                initial={{ opacity: 0, x: -20, y: 0 }}
                                animate={{ opacity: 1, x: 0, y: 0 }}
                                exit={{ opacity: 0, x: -20, y: 0 }}
                                className="fixed left-6 bottom-8 z-30 pointer-events-auto"
                            >
                                <Button
                                    onClick={() => window.location.reload()}
                                    variant="secondary"
                                    className="w-14 h-14 rounded-full bg-slate-900/90 border-2 border-blue-500/40 text-blue-100 shadow-[0_0_25px_rgba(59,130,246,0.5)] hover:bg-blue-600 hover:text-white transition-all backdrop-blur-xl flex items-center justify-center p-0 group"
                                    title="Recargar página"
                                >
                                    <RotateCcw className="w-7 h-7 group-hover:rotate-[-45deg] transition-transform duration-300" />
                                </Button>
                            </motion.div>
                        )}
                    </AnimatePresence>

                    <TransformWrapper
                        key={`${categoryId}-${INITIAL_SCALE}`} // Stable key: only re-init when category or responsive scale breakpoint changes
                        ref={transformRef}
                        initialScale={INITIAL_SCALE}
                        initialPositionX={initialX}
                        initialPositionY={50}
                        minScale={0.4}
                        maxScale={2}
                        centerOnInit={false} // Disable auto-center to use our calculated initialX
                        limitToBounds={false}
                        wheel={{ step: 0.1, disabled: !isInteractive }}
                        panning={{ disabled: !isInteractive }}
                        doubleClick={{ disabled: !isInteractive }}
                        onPanning={triggerReloadButton}
                        onZoom={triggerReloadButton}
                    >
                        {({ zoomIn, zoomOut, resetTransform }) => (
                            <>
                                {/* Floating Controls */}
                                <div className="absolute bottom-4 right-4 z-30 flex flex-col gap-2 pointer-events-auto">
                                    <div className="flex items-center gap-3 justify-end group/hint">
                                        {!isInteractive && (
                                            <div className="hidden md:block bg-slate-900/90 text-blue-300 text-[11px] font-bold px-3 py-1.5 rounded-lg border border-blue-500/30 shadow-xl backdrop-blur-sm animate-in fade-in slide-in-from-right-2 duration-500 pointer-events-none whitespace-nowrap">
                                                Click derecho para interactuar ↗
                                            </div>
                                        )}
                                        <Button
                                            size="icon"
                                            variant="secondary"
                                            onClick={() => setIsInteractive(!isInteractive)}
                                            className={cn(
                                                "rounded-full border shadow-xl transition-all duration-300 shrink-0",
                                                isInteractive
                                                    ? "bg-blue-600 border-blue-400 text-white hover:bg-blue-500"
                                                    : "bg-slate-900/80 border-slate-700 text-slate-400 hover:bg-slate-800"
                                            )}
                                            title={isInteractive ? "Desactivar Zoom/Pan (Usar Scroll página)" : "Activar Zoom/Pan Interactivo"}
                                        >
                                            {isInteractive ? <MousePointerClick className="h-5 w-5" /> : <Lock className="h-5 w-5" />}
                                        </Button>
                                    </div>

                                    <div className={cn(
                                        "flex flex-col gap-2 transition-all duration-300",
                                        !isInteractive && "opacity-0 pointer-events-none scale-90 translate-y-4"
                                    )}>
                                        <Button
                                            size="icon"
                                            variant="secondary"
                                            onClick={() => zoomIn()}
                                            className="rounded-full bg-slate-900/80 border border-slate-700 text-white hover:bg-slate-800 shadow-xl"
                                            title="Acercar"
                                        >
                                            <ZoomIn className="h-4 w-4" />
                                        </Button>
                                        <Button
                                            size="icon"
                                            variant="secondary"
                                            onClick={() => zoomOut()}
                                            className="rounded-full bg-slate-900/80 border border-slate-700 text-white hover:bg-slate-800 shadow-xl"
                                            title="Alejar"
                                        >
                                            <ZoomOut className="h-4 w-4" />
                                        </Button>
                                        <Button
                                            size="icon"
                                            variant="secondary"
                                            onClick={() => resetTransform()}
                                            className="rounded-full bg-slate-900/80 border border-slate-700 text-white hover:bg-slate-800 shadow-xl"
                                            title="Restablecer vista"
                                        >
                                            <RotateCcw className="h-4 w-4" />
                                        </Button>
                                    </div>
                                </div>

                                <TransformComponent
                                    wrapperClass="!w-full !max-w-none !h-auto !min-h-[600px] cursor-grab active:cursor-grabbing"
                                    contentClass="!w-full min-w-full"
                                >
                                    <div
                                        className={cn(
                                            "relative overflow-visible pb-10 transition-all duration-300",
                                            !isInteractive ? "opacity-90" : "opacity-100"
                                        )}
                                        style={{ width: MAP_WIDTH, height: totalHeight }}
                                        onContextMenu={(e) => {
                                            e.preventDefault();
                                            setIsInteractive(!isInteractive);
                                        }}
                                    >

                                        {/* Silver / Gold Medal Node Overlays (Positioned directly on top of target node in map) */}
                                        {celebratingNodeId && (() => {
                                            const targetNode = displayNodes.find(n => n.id === celebratingNodeId);
                                            if (!targetNode) return null;
                                            const pos = getNodePos(targetNode);

                                            return (
                                                <>
                                                    {/* Silver Medal Overlay */}
                                                    <AnimatePresence>
                                                        {showSilverMedal && (
                                                            <div 
                                                                className="absolute z-[10000] pointer-events-none flex items-center justify-center"
                                                                style={{
                                                                    left: pos.x,
                                                                    top: pos.y,
                                                                    transform: 'translate(-50%, -50%)'
                                                                }}
                                                            >
                                                                <motion.div
                                                                    initial={{ opacity: 0, scale: 0.4, rotate: -25 }}
                                                                    animate={{
                                                                        opacity: [0, 1, 1, 0],
                                                                        scale: [0.4, 1.25, 1.1, 0.7],
                                                                        rotate: [-25, 0, 0, 15]
                                                                    }}
                                                                    transition={{
                                                                        duration: 3.8,
                                                                        times: [0, 0.2, 0.8, 1],
                                                                        ease: "easeOut"
                                                                    }}
                                                                    className="flex flex-col items-center"
                                                                >
                                                                    <div className="relative">
                                                                        {/* Outer Glow */}
                                                                        <div className="absolute inset-0 bg-slate-300/40 blur-3xl rounded-full scale-150 animate-pulse" />

                                                                        {/* Medal Circular Disc Badge */}
                                                                        <div className="relative w-48 h-48 rounded-full overflow-hidden border-4 border-slate-200/50 bg-slate-950/90 flex items-center justify-center shadow-[0_0_60px_rgba(203,213,225,0.6)] backdrop-blur-md">
                                                                            <Medal className="w-28 h-28 text-slate-100 drop-shadow-[0_0_20px_rgba(255,255,255,0.7)]" />
                                                                        </div>

                                                                        {/* Particle Burst Effects */}
                                                                        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-48 border-2 border-white/40 rounded-full animate-ping scale-150" />
                                                                    </div>
                                                                </motion.div>
                                                            </div>
                                                        )}
                                                    </AnimatePresence>

                                                    {/* Gold Medal Overlay */}
                                                    <AnimatePresence>
                                                        {showGoldMedal && (
                                                            <div 
                                                                className="absolute z-[10000] pointer-events-none flex items-center justify-center"
                                                                style={{
                                                                    left: pos.x,
                                                                    top: pos.y,
                                                                    transform: 'translate(-50%, -50%)'
                                                                }}
                                                            >
                                                                <motion.div
                                                                    initial={{ opacity: 0, scale: 0.4, rotate: -25 }}
                                                                    animate={{
                                                                        opacity: [0, 1, 1, 0],
                                                                        scale: [0.4, 1.25, 1.1, 0.7],
                                                                        rotate: [-25, 0, 0, 15]
                                                                    }}
                                                                    transition={{
                                                                        duration: 3.8,
                                                                        times: [0, 0.2, 0.8, 1],
                                                                        ease: "easeOut"
                                                                    }}
                                                                    className="flex flex-col items-center"
                                                                >
                                                                    <div className="relative">
                                                                        {/* Outer Gold Glow */}
                                                                        <div className="absolute inset-0 bg-yellow-500/50 blur-3xl rounded-full scale-150 animate-pulse" />

                                                                        {/* Medal Circular Disc Badge */}
                                                                        <div className="relative w-48 h-48 rounded-full overflow-hidden border-4 border-yellow-400/60 bg-slate-950/90 flex items-center justify-center shadow-[0_0_70px_rgba(234,179,8,0.7)] backdrop-blur-md">
                                                                            <Award className="w-28 h-28 text-yellow-400 fill-yellow-400/20 drop-shadow-[0_0_30px_rgba(234,179,8,0.9)]" />
                                                                        </div>

                                                                        {/* Particle Burst Effects */}
                                                                        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-48 border-2 border-yellow-400/50 rounded-full animate-ping scale-150" />
                                                                    </div>
                                                                </motion.div>
                                                            </div>
                                                        )}
                                                    </AnimatePresence>
                                                </>
                                            );
                                        })()}

                                        {/* SVG Connections Layer */}
                                        <svg
                                            width={MAP_WIDTH}
                                            height={totalHeight}
                                            className="absolute top-0 left-0 pointer-events-none z-0 overflow-visible"
                                            viewBox={`0 0 ${MAP_WIDTH} ${totalHeight}`}
                                        >
                                            <defs>
                                                <linearGradient id="lineGradient" x1="0%" y1="0%" x2="0%" y2="100%">
                                                    <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.4" />
                                                    <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0.4" />
                                                </linearGradient>
                                                <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
                                                    <feGaussianBlur stdDeviation="4" result="coloredBlur" />
                                                    <feMerge>
                                                        <feMergeNode in="coloredBlur" />
                                                        <feMergeNode in="SourceGraphic" />
                                                    </feMerge>
                                                </filter>
                                            </defs>

                                            {displayNodes.map(node => {
                                                if (node.id.endsWith('mastery')) return null;
                                                return node.requires.map(reqId => {
                                                    const parent = displayNodes.find(n => n.id === reqId);
                                                    if (!parent) return null;

                                                    const pPos = getNodePos(parent);
                                                    const cPos = getNodePos(node);
                                                    const midY = (pPos.y + cPos.y) / 2;
                                                    const isUnlocked = progressMap[parent.id] === 'completed';

                                                    // Highlight connection if both parent and child are in the highlight set
                                                    const isHighlighted = highlightedSet.has(parent.id) && highlightedSet.has(node.id);

                                                    return (
                                                        <motion.path
                                                            key={`${parent.id}-${node.id}`}
                                                            d={`M ${pPos.x} ${pPos.y} C ${pPos.x} ${midY}, ${cPos.x} ${midY}, ${cPos.x} ${cPos.y}`}
                                                            fill="none"
                                                            stroke={
                                                                isHighlighted ? "#fbbf24" :
                                                                (isGeometria || isEstadistica)
                                                                    ? (isUnlocked ? (isGirlGrade ? "#ec4899" : (subjectSpec?.unlockedLineColor || (isGeometria ? "#2dd4bf" : "#f59e0b"))) : (isGirlGrade ? "rgba(244, 114, 182, 0.3)" : "rgba(100, 116, 139, 0.45)"))
                                                                    : superMapTheme
                                                                        ? (isUnlocked ? superMapTheme.unlockedLineColor : "rgba(100, 116, 139, 0.45)")
                                                                        : isKidsGrade
                                                                            ? (isUnlocked ? (isGirlGrade ? "#ec4899" : isGrade9 ? "#6366f1" : isGrade8 ? "#06b6d4" : isGrade7 ? "#f59e0b" : isGrade6 ? "#8b5cf6" : isGrade4 ? "#10b981" : isGrade3 ? "#06b6d4" : isGrade2 ? "#818cf8" : "#38bdf8") : (isGirlGrade ? "rgba(244, 114, 182, 0.3)" : "rgba(100, 116, 139, 0.4)"))
                                                                            : (isUnlocked ? "var(--node-line-unlocked, #3b82f6)" : "rgba(71, 85, 105, 0.5)")
                                                            }
                                                            strokeWidth={isHighlighted ? "5" : isKidsGrade ? "4" : "3"}
                                                            strokeLinecap="round"
                                                            strokeDasharray={isHighlighted ? "none" : isKidsGrade ? "8 6" : "6 4"}
                                                            filter={isHighlighted || (isKidsGrade && isUnlocked) || (!isKidsGrade && isUnlocked) ? "url(#glow)" : undefined}
                                                            initial={{ pathLength: 0, opacity: 0 }}
                                                            animate={{ pathLength: 1, opacity: 1 }}
                                                            transition={{ duration: 1.5, ease: "easeInOut" }}
                                                        />
                                                    );
                                                });
                                            })}
                                        </svg>

                                        {/* Nodes Layer */}
                                        {displayNodes.map((node, index) => {
                                            const pos = getNodePos(node);
                                            let status = progressMap[node.id] || 'locked';

                                            const isAvailable = status === 'available';
                                            const isCompleted = status === 'completed';
                                            const isInProgress = status === 'in_progress';
                                            const isLocked = status === 'locked' && !node.id.endsWith('mastery');

                                            const isHighlighted = highlightedSet.has(node.id);
                                            const isOverlayHidden = !shouldCompactHidden && effectiveHiddenIds.includes(node.id);
                                            const isOverlayRequired = effectiveRequiredIds.includes(node.id);
                                            const isEditingCustomize = isCustomizeMode && !customizePreviewAsStudent && !node.id.endsWith('mastery');
                                            const isCoveredBySelectedContainer =
                                                isExamBuilderMode &&
                                                node.behavior !== 'container' &&
                                                !node.id.endsWith('mastery') &&
                                                (nodeTotalQuizzes[node.id] || 0) > 0 &&
                                                !selectedExamNodeIds.includes(node.id) &&
                                                Boolean(
                                                    nodeDomainMap.get(node.id)?.id &&
                                                    selectedExamNodeIds.includes(nodeDomainMap.get(node.id)!.id)
                                                );

                                            return (
                                                <Tooltip key={node.id}>
                                                    <TooltipTrigger asChild>
                                                        <div
                                                            id={`node-container-${node.id}`}
                                                            style={{
                                                                position: 'absolute',
                                                                left: pos.x,
                                                                top: pos.y,
                                                                transform: 'translate(-50%, -50%)',
                                                                zIndex: isHighlighted ? 30 : 10
                                                            }}
                                                        >
                                                            <motion.div
                                                        initial={{ opacity: 0, scale: 0.8, y: 20 }}
                                                        whileInView={isCompleted ? {
                                                            opacity: 1,
                                                            scale: [1, 1.4, 1],
                                                            y: 0,
                                                            filter: ["brightness(1)", "brightness(2.5)", "brightness(1)"],
                                                        } : {
                                                            opacity: 1,
                                                            scale: 1,
                                                            y: 0,
                                                            filter: "brightness(1)"
                                                        }}
                                                        viewport={{ once: true, amount: 0.1 }}
                                                        onViewportEnter={() => {
                                                            if (node.behavior === 'container' && isCompleted && !triggeredFamilies.has(node.id)) {
                                                                // Delayed trigger to ensure user is looking at the screen after scroll
                                                                setTimeout(() => fireFamilyFireworks(), 400);
                                                                setTriggeredFamilies(prev => new Set(prev).add(node.id));
                                                            }
                                                        }}
                                                        transition={{
                                                            duration: 1.5,
                                                            ease: "easeInOut",
                                                            times: [0, 0.5, 1],
                                                            opacity: { duration: 0.6 },
                                                            y: { type: 'spring', damping: 20 }
                                                        }}
                                                        className="flex flex-col items-center justify-center p-4 relative" // Use padding to avoid cropping shadows
                                                    >
                                                        {/* Tooltip for Locked Items ("Próximamente") */}
                                                        <div
                                                            className={cn(
                                                                "relative group rounded-3xl transition-all duration-200",
                                                                isOverlayHidden && !isEditingCustomize && "opacity-30 grayscale",
                                                                isOverlayHidden && isEditingCustomize && "opacity-35 grayscale ring-2 ring-rose-500/80 ring-offset-2 ring-offset-slate-950/90",
                                                                isOverlayRequired && "ring-2 ring-amber-400 ring-offset-2 ring-offset-slate-950/80 shadow-[0_0_24px_rgba(251,191,36,0.45)]",
                                                                isExamBuilderMode && selectedExamNodeIds.includes(node.id) && "ring-4 ring-amber-400 ring-offset-4 ring-offset-slate-950/90 shadow-[0_0_30px_rgba(245,158,11,0.65)] scale-105",
                                                                isCoveredBySelectedContainer && "ring-2 ring-amber-400/75 ring-offset-2 ring-offset-slate-950/90 shadow-[0_0_18px_rgba(245,158,11,0.35)]",
                                                                isExamBuilderMode && !selectedExamNodeIds.includes(node.id) && !isCoveredBySelectedContainer && selectedExamQuizzes.some((q) => q.nodeId === node.id) && "ring-4 ring-violet-400 ring-offset-4 ring-offset-slate-950/90 shadow-[0_0_26px_rgba(167,139,250,0.6)] scale-[1.03]",
                                                                selectedClassNodes.some((cnItem) => cnItem.nodeId === node.id) && "ring-4 ring-indigo-400 ring-offset-4 ring-offset-slate-950/90 shadow-[0_0_30px_rgba(99,102,241,0.7)] scale-105"
                                                            )}
                                                        >
                                                            {isOverlayRequired && (
                                                                <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 z-40 whitespace-nowrap px-2 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[9px] font-black shadow-lg pointer-events-none">
                                                                    ★ Meta del Profe
                                                                </div>
                                                            )}
                                                            {isOverlayHidden && !isOverlayRequired && (
                                                                <div className={cn(
                                                                    "absolute -top-3.5 left-1/2 -translate-x-1/2 z-40 whitespace-nowrap px-2 py-0.5 rounded-full text-[9px] font-bold shadow pointer-events-none flex items-center gap-1",
                                                                    isEditingCustomize
                                                                        ? "bg-rose-600 text-white border border-rose-300/70"
                                                                        : "bg-slate-800/95 border border-white/20 text-slate-300"
                                                                )}>
                                                                    {isEditingCustomize && <EyeOff className="w-2.5 h-2.5" />}
                                                                    {isEditingCustomize ? "Oculto" : "No requerido"}
                                                                </div>
                                                            )}
                                                            {isEditingCustomize && !isOverlayHidden && !isOverlayRequired && (
                                                                <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 z-40 whitespace-nowrap px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 text-[9px] font-bold shadow pointer-events-none flex items-center gap-1">
                                                                    <Eye className="w-2.5 h-2.5" />
                                                                    Visible
                                                                </div>
                                                            )}
                                                            {isCoveredBySelectedContainer && (
                                                                <div className="absolute -top-3 -left-3 z-40 px-2 py-0.5 rounded-full bg-amber-400/90 text-slate-950 border-2 border-slate-950 text-[9px] font-black flex items-center gap-1 shadow-lg pointer-events-none">
                                                                    <CheckCircle2 className="w-2.5 h-2.5 stroke-[2.8]" />
                                                                    En unidad
                                                                </div>
                                                            )}
                                                            {isExamBuilderMode && selectedExamNodeIds.includes(node.id) && (
                                                                <div className="absolute -top-3 -left-3 z-40 px-2 py-0.5 rounded-full bg-amber-400 text-slate-950 border-2 border-slate-950 text-[9px] font-black flex items-center gap-1 shadow-lg pointer-events-none">
                                                                    <CheckCircle2 className="w-3 h-3 stroke-[2.8]" />
                                                                    Completo
                                                                </div>
                                                            )}
                                                            {isExamBuilderMode && !selectedExamNodeIds.includes(node.id) && (() => {
                                                                const partialCount = selectedExamQuizzes.filter((q) => q.nodeId === node.id).length;
                                                                if (partialCount === 0) return null;
                                                                const totalInNode = nodeTotalQuizzes[node.id] || 0;
                                                                return (
                                                                    <div className="absolute -top-3 -left-3 z-40 px-2 py-0.5 rounded-full bg-violet-500 text-white border-2 border-slate-950 text-[9px] font-black flex items-center gap-1 shadow-lg pointer-events-none">
                                                                        {totalInNode > 0 ? `${partialCount}/${totalInNode}` : `${partialCount} quiz`}
                                                                    </div>
                                                                );
                                                            })()}
                                                            {selectedClassNodes.some((cnItem) => cnItem.nodeId === node.id) && (
                                                                <div className="absolute -top-3 -right-3 z-40 px-2 py-0.5 rounded-full bg-indigo-500 text-white border-2 border-slate-950 text-[9px] font-black flex items-center gap-1 shadow-lg pointer-events-none">
                                                                    <GraduationCap className="w-3 h-3" />
                                                                    Clase
                                                                </div>
                                                            )}
                                                            {(() => {
                                                                const mapping = nodeMappings?.find(m => m.nodeId === node.id);
                                                                const isSpecial = mapping ? mapping.isSpecial : (node.type === 'critical');
                                                                const isMasteryNode = node.id.endsWith('mastery');
                                                                const isContainerNode = node.behavior === 'container';
                                                                const nodeState: NodeState = isCompleted ? 'completed' : isInProgress ? 'inProgress' : isAvailable ? 'available' : 'locked';

                                                                const renderSubjectIcon = (areaKind: 'geometry' | 'statistics') => {
                                                                    if (isCompleted) {
                                                                        return (
                                                                            <motion.div animate={{ rotate: [0, 8, -8, 0] }} transition={{ repeat: Infinity, duration: 3.5 }}>
                                                                                {isGirlGrade ? (
                                                                                    <Flower2 className="w-10 h-10 text-pink-100 fill-pink-200 drop-shadow-[0_0_12px_rgba(244,114,182,0.95)]" />
                                                                                ) : (
                                                                                    <Star className="w-10 h-10 text-yellow-300 fill-yellow-400 drop-shadow-[0_0_10px_rgba(253,224,71,0.9)]" />
                                                                                )}
                                                                            </motion.div>
                                                                        );
                                                                    }
                                                                    if (isLocked) {
                                                                        return (
                                                                            <Lock className={cn("w-8 h-8", isGirlGrade ? "text-pink-300/90 drop-shadow-[0_0_6px_rgba(244,114,182,0.5)]" : "text-amber-300/90 drop-shadow-[0_0_6px_rgba(245,158,11,0.5)]")} />
                                                                        );
                                                                    }
                                                                    const SubjectIcon = getSubjectNodeIcon(areaKind, currentGradeKey, {
                                                                        isContainer: isContainerNode,
                                                                        isInProgress,
                                                                        isSpecial,
                                                                        isKidsGrade,
                                                                        isGirlGrade,
                                                                    });
                                                                    return <SubjectIcon className="w-9 h-9 text-white drop-shadow-md" />;
                                                                };

                                                                if (isGeometria && !isMasteryNode) {
                                                                    if (isContainerNode) {
                                                                        const cIdx = containerIndexMap.get(node.id) ?? 0;
                                                                        const parentShape = getGeometryParentShape(cIdx);
                                                                        const iconOffset = getGeometryParentIconOffsetClass(parentShape);
                                                                        const ContainerIcon = getSubjectNodeIcon('geometry', currentGradeKey, {
                                                                            isContainer: true,
                                                                            isInProgress,
                                                                            isSpecial,
                                                                            isKidsGrade,
                                                                            isGirlGrade,
                                                                        });
                                                                        const lip = isGirlGrade ? '#831843' : '#7c2d12';
                                                                        const glow = isHighlighted
                                                                            ? 'rgba(251, 191, 36, 0.7)'
                                                                            : isGirlGrade
                                                                            ? 'rgba(244, 114, 182, 0.5)'
                                                                            : 'rgba(249, 115, 22, 0.55)';
                                                                        return (
                                                                            <motion.button
                                                                                layoutId={`node-${node.id}`}
                                                                                whileHover={{ scale: 1.1 }}
                                                                                whileTap={{ scale: 0.95 }}
                                                                                onClick={(e) => handleNodeInteraction(e, node, isLocked)}
                                                                                className={cn(
                                                                                    "relative w-[96px] h-[96px] flex items-center justify-center transition-all duration-300 hover:brightness-115 active:translate-y-1 cursor-pointer",
                                                                                    isHighlighted && "scale-110"
                                                                                )}
                                                                                style={{
                                                                                    filter: `drop-shadow(0 5px 0 ${lip}) drop-shadow(0 10px 18px ${glow})`,
                                                                                }}
                                                                            >
                                                                                <GeometryParentShapeSvg
                                                                                    shape={parentShape}
                                                                                    state={nodeState}
                                                                                    isGirlGrade={isGirlGrade}
                                                                                    isHighlighted={isHighlighted}
                                                                                />
                                                                                <div className={cn("absolute inset-0 flex items-center justify-center pointer-events-none", iconOffset)}>
                                                                                    {isCompleted ? (
                                                                                        <motion.div animate={{ rotate: [0, 8, -8, 0] }} transition={{ repeat: Infinity, duration: 3.5 }}>
                                                                                            <Star className="w-7 h-7 text-yellow-300 fill-yellow-400 drop-shadow-[0_0_8px_rgba(253,224,71,0.9)]" />
                                                                                        </motion.div>
                                                                                    ) : (
                                                                                        <ContainerIcon className="w-7 h-7 text-white drop-shadow-md" />
                                                                                    )}
                                                                                </div>
                                                                            </motion.button>
                                                                        );
                                                                    }

                                                                    const poly = getGeometryPolygonPalette({
                                                                        area: 'geometry',
                                                                        gradeKey: currentGradeKey,
                                                                        isKidsGrade,
                                                                        isGirlGrade,
                                                                        isContainer: false,
                                                                        isMastery: false,
                                                                        isSpecial,
                                                                        isHighlighted,
                                                                        state: nodeState,
                                                                    });
                                                                    return (
                                                                        <motion.button
                                                                            layoutId={`node-${node.id}`}
                                                                            whileHover={isAvailable || isInProgress || isCompleted ? { scale: 1.12 } : {}}
                                                                            whileTap={isAvailable || isInProgress || isCompleted ? { scale: 0.95 } : {}}
                                                                            onClick={(e) => handleNodeInteraction(e, node, isLocked)}
                                                                            disabled={isLocked && !isAdmin && !canExploreAllNodes}
                                                                            className={cn(
                                                                                "relative flex items-center justify-center transition-all duration-300 hover:brightness-125 active:translate-y-1",
                                                                                poly.sizeClass,
                                                                                (isLocked && !canExploreAllNodes && !isAdmin) ? "opacity-85 cursor-not-allowed" : "cursor-pointer",
                                                                                isHighlighted && "scale-110"
                                                                            )}
                                                                            style={{
                                                                                filter: `drop-shadow(0 5px 0 ${poly.lipColor}) drop-shadow(0 10px 18px ${poly.glowColor})`,
                                                                            }}
                                                                        >
                                                                            <span
                                                                                className="w-full h-full p-[3.5px] flex items-center justify-center"
                                                                                style={{ clipPath: poly.clipPath, background: poly.borderColor }}
                                                                            >
                                                                                <span
                                                                                    className="w-full h-full flex items-center justify-center"
                                                                                    style={{ clipPath: poly.clipPath, background: poly.faceGradient }}
                                                                                >
                                                                                    {renderSubjectIcon('geometry')}
                                                                                </span>
                                                                            </span>
                                                                        </motion.button>
                                                                    );
                                                                }

                                                                if (isEstadistica && !isMasteryNode) {
                                                                    if (isContainerNode) {
                                                                        const cIdx = containerIndexMap.get(node.id) ?? 0;
                                                                        const statShape = getStatisticsParentShape(cIdx, node.id, node.label);
                                                                        const ContainerIcon = getSubjectNodeIcon('statistics', currentGradeKey, {
                                                                            isContainer: true,
                                                                            isInProgress,
                                                                            isSpecial,
                                                                            isKidsGrade,
                                                                            isGirlGrade,
                                                                        });
                                                                        const lip = isGirlGrade ? '#581c87' : '#312e81';
                                                                        const glow = isHighlighted
                                                                            ? 'rgba(251, 191, 36, 0.7)'
                                                                            : 'rgba(139, 92, 246, 0.55)';
                                                                        return (
                                                                            <motion.button
                                                                                layoutId={`node-${node.id}`}
                                                                                whileHover={{ scale: 1.1 }}
                                                                                whileTap={{ scale: 0.95 }}
                                                                                onClick={(e) => handleNodeInteraction(e, node, isLocked)}
                                                                                className={cn(
                                                                                    "relative w-[108px] h-[90px] flex items-center justify-center transition-all duration-300 hover:brightness-115 active:translate-y-1 cursor-pointer",
                                                                                    isHighlighted && "scale-110"
                                                                                )}
                                                                                style={{
                                                                                    filter: `drop-shadow(0 5px 0 ${lip}) drop-shadow(0 10px 18px ${glow})`,
                                                                                }}
                                                                            >
                                                                                <StatisticsParentShapeSvg
                                                                                    shape={statShape}
                                                                                    state={nodeState}
                                                                                    isGirlGrade={isGirlGrade}
                                                                                    isHighlighted={isHighlighted}
                                                                                />
                                                                                <div className="absolute inset-0 flex items-center justify-center pointer-events-none pt-5">
                                                                                    {isCompleted ? (
                                                                                        <motion.div animate={{ rotate: [0, 8, -8, 0] }} transition={{ repeat: Infinity, duration: 3.5 }}>
                                                                                            <Star className="w-7 h-7 text-yellow-300 fill-yellow-400 drop-shadow-[0_0_8px_rgba(253,224,71,0.9)]" />
                                                                                        </motion.div>
                                                                                    ) : (
                                                                                        <ContainerIcon className="w-7 h-7 text-white drop-shadow-md" />
                                                                                    )}
                                                                                </div>
                                                                            </motion.button>
                                                                        );
                                                                    }

                                                                    const statStyle = getStatisticsNodeStyle({
                                                                        area: 'statistics',
                                                                        gradeKey: currentGradeKey,
                                                                        isKidsGrade,
                                                                        isGirlGrade,
                                                                        isContainer: false,
                                                                        isMastery: false,
                                                                        isSpecial,
                                                                        isHighlighted,
                                                                        state: nodeState,
                                                                    });
                                                                    return (
                                                                        <motion.button
                                                                            layoutId={`node-${node.id}`}
                                                                            whileHover={isAvailable || isInProgress || isCompleted ? { scale: 1.12 } : {}}
                                                                            whileTap={isAvailable || isInProgress || isCompleted ? { scale: 0.95 } : {}}
                                                                            onClick={(e) => handleNodeInteraction(e, node, isLocked)}
                                                                            disabled={isLocked && !isAdmin && !canExploreAllNodes}
                                                                            className={cn(
                                                                                "relative flex items-center justify-center shadow-lg transition-all duration-300 hover:brightness-125 active:translate-y-1",
                                                                                statStyle.shapeClass,
                                                                                (!isLocked || canExploreAllNodes || isAdmin) && "cursor-pointer",
                                                                                isHighlighted && "ring-4 ring-yellow-400 ring-offset-4 ring-offset-slate-950 scale-110"
                                                                            )}
                                                                            style={{ background: statStyle.background }}
                                                                        >
                                                                            {renderSubjectIcon('statistics')}
                                                                        </motion.button>
                                                                    );
                                                                }

                                                                if (superMapTheme && !isMasteryNode) {
                                                                    const ownerDomain = nodeDomainMap.get(node.id);
                                                                    const symbolId = resolveDomainSymbol(
                                                                        superMapTheme.id,
                                                                        ownerDomain?.id ?? node.id,
                                                                        ownerDomain?.label ?? node.label
                                                                    );

                                                                    if (isContainerNode) {
                                                                        const cIdx = containerIndexMap.get(node.id) ?? 0;
                                                                        const parentShape = superMapTheme.parentShapes[cIdx % superMapTheme.parentShapes.length];
                                                                        const lip = superMapTheme.parentPalette.lip;
                                                                        const glow = isHighlighted
                                                                            ? 'rgba(251, 191, 36, 0.7)'
                                                                            : superMapTheme.parentPalette.glow;
                                                                        return (
                                                                            <motion.button
                                                                                layoutId={`node-${node.id}`}
                                                                                whileHover={{ scale: 1.1 }}
                                                                                whileTap={{ scale: 0.95 }}
                                                                                onClick={(e) => handleNodeInteraction(e, node, isLocked)}
                                                                                className={cn(
                                                                                    "relative w-[104px] h-[92px] flex items-center justify-center transition-all duration-300 hover:brightness-115 active:translate-y-1 cursor-pointer",
                                                                                    isHighlighted && "scale-110"
                                                                                )}
                                                                                style={{
                                                                                    filter: `drop-shadow(0 5px 0 ${lip}) drop-shadow(0 10px 18px ${glow})`,
                                                                                }}
                                                                            >
                                                                                <SuperMapParentShapeSvg
                                                                                    theme={superMapTheme}
                                                                                    shape={parentShape}
                                                                                    state={nodeState}
                                                                                    isHighlighted={isHighlighted}
                                                                                />
                                                                                <div className={cn("absolute inset-0 flex items-center justify-center pointer-events-none", superMapTheme.parentIconOffsetClass)}>
                                                                                    {isCompleted ? (
                                                                                        <motion.div animate={{ rotate: [0, 8, -8, 0] }} transition={{ repeat: Infinity, duration: 3.5 }}>
                                                                                            <Star className="w-8 h-8 text-yellow-300 fill-yellow-400 drop-shadow-[0_0_8px_rgba(253,224,71,0.9)]" />
                                                                                        </motion.div>
                                                                                    ) : (
                                                                                        <SubjectSymbolSvg symbol={symbolId} className="w-8 h-8 text-white drop-shadow-md" />
                                                                                    )}
                                                                                </div>
                                                                            </motion.button>
                                                                        );
                                                                    }

                                                                    const palette = getSuperMapChildPalette(superMapTheme, {
                                                                        state: nodeState,
                                                                        isSpecial,
                                                                        isHighlighted,
                                                                    });
                                                                    return (
                                                                        <motion.button
                                                                            layoutId={`node-${node.id}`}
                                                                            whileHover={isAvailable || isInProgress || isCompleted ? { scale: 1.12 } : {}}
                                                                            whileTap={isAvailable || isInProgress || isCompleted ? { scale: 0.95 } : {}}
                                                                            onClick={(e) => handleNodeInteraction(e, node, isLocked)}
                                                                            disabled={isLocked && !isAdmin && !canExploreAllNodes}
                                                                            className={cn(
                                                                                "relative w-20 h-20 flex items-center justify-center transition-all duration-300 hover:brightness-120 active:translate-y-1",
                                                                                (isLocked && !canExploreAllNodes && !isAdmin) ? "opacity-85 cursor-not-allowed" : "cursor-pointer",
                                                                                isHighlighted && "scale-110"
                                                                            )}
                                                                            style={{
                                                                                filter: `drop-shadow(0 5px 0 ${palette.lip}) drop-shadow(0 10px 18px ${palette.glow})`,
                                                                            }}
                                                                        >
                                                                            <SuperMapChildNodeContent
                                                                                theme={superMapTheme}
                                                                                palette={palette}
                                                                                state={nodeState}
                                                                                symbolId={symbolId}
                                                                            />
                                                                        </motion.button>
                                                                    );
                                                                }

                                                                return (
                                                                    <motion.button
                                                                        layoutId={`node-${node.id}`}
                                                                        whileHover={isAvailable ? { scale: 1.15 } : {}}
                                                                        whileTap={isAvailable ? { scale: 0.95 } : {}}
                                                                        onClick={(e) => handleNodeInteraction(e, node, isLocked)}
                                                                        disabled={isLocked && !isAdmin && !canExploreAllNodes}
                                                                        className={cn(
                                                                            "relative flex items-center justify-center shadow-lg transition-all duration-300 hover:brightness-125",
                                                                            isKidsGrade ? (
                                                                                node.id.endsWith('mastery')
                                                                                    ? (isGirlGrade
                                                                                        ? "w-28 h-28 rounded-full border-4 border-pink-200 border-b-[8px] border-b-purple-950 shadow-[0_8px_0_#581c87,0_15px_35px_rgba(244,114,182,0.8)] animate-pulse"
                                                                                        : "w-28 h-28 rounded-full border-4 border-yellow-200 border-b-[8px] border-b-purple-950 shadow-[0_8px_0_#581c87,0_15px_35px_rgba(234,179,8,0.7)] animate-pulse")
                                                                                    : node.behavior === 'container'
                                                                                        ? (isGirlGrade
                                                                                            ? "w-22 h-22 rounded-[38px_14px_38px_14px] border-4 border-pink-300 border-b-[6px] border-b-purple-950 shadow-[0_6px_0_#581c87,0_14px_28px_rgba(217,70,239,0.55)]"
                                                                                            : isGrade9
                                                                                            ? "w-22 h-22 rounded-3xl border-4 border-indigo-300 border-b-[6px] border-b-indigo-950 shadow-[0_6px_0_#312e81,0_12px_25px_rgba(99,102,241,0.55)]"
                                                                                            : isGrade8
                                                                                            ? "w-22 h-22 rounded-3xl border-4 border-cyan-300 border-b-[6px] border-b-cyan-950 shadow-[0_6px_0_#155e75,0_12px_25px_rgba(6,182,212,0.55)]"
                                                                                            : isGrade7
                                                                                            ? "w-22 h-22 rounded-3xl border-4 border-amber-300 border-b-[6px] border-b-amber-950 shadow-[0_6px_0_#7c2d12,0_12px_25px_rgba(245,158,11,0.55)]"
                                                                                            : isGrade6
                                                                                            ? "w-22 h-22 rounded-3xl border-4 border-violet-300 border-b-[6px] border-b-purple-950 shadow-[0_6px_0_#3b0764,0_12px_25px_rgba(139,92,246,0.55)]"
                                                                                            : isGrade4
                                                                                            ? "w-22 h-22 rounded-3xl border-4 border-emerald-300 border-b-[6px] border-b-emerald-950 shadow-[0_6px_0_#064e3b,0_12px_25px_rgba(16,185,129,0.5)]"
                                                                                            : isGrade3
                                                                                            ? "w-22 h-22 rounded-3xl border-4 border-cyan-200 border-b-[6px] border-b-cyan-950 shadow-[0_6px_0_#0e7490,0_12px_25px_rgba(6,182,212,0.5)]"
                                                                                            : isGrade2
                                                                                            ? "w-22 h-22 rounded-3xl border-4 border-indigo-200 border-b-[6px] border-b-indigo-950 shadow-[0_6px_0_#312e81,0_12px_25px_rgba(99,102,241,0.5)]"
                                                                                            : "w-22 h-22 rounded-3xl border-4 border-amber-200 border-b-[6px] border-b-amber-950 shadow-[0_6px_0_#7c2d12,0_12px_25px_rgba(245,158,11,0.5)]")
                                                                                        : isGirlGrade
                                                                                            ? cn(
                                                                                                "w-20 h-20 rounded-[34px_12px_34px_12px] border-4 border-b-[6px] active:translate-y-1 transition-transform",
                                                                                                isCompleted ? "border-pink-200 border-b-rose-950 shadow-[0_6px_0_#9f1239,0_12px_25px_rgba(244,63,94,0.45)]" :
                                                                                                isInProgress ? "border-purple-200 border-b-purple-950 shadow-[0_6px_0_#581c87,0_10px_20px_rgba(168,85,247,0.4)]" :
                                                                                                isAvailable ? "border-rose-200 border-b-fuchsia-950 shadow-[0_6px_0_#701a75,0_12px_25px_rgba(236,72,153,0.45)]" :
                                                                                                "border-slate-600 border-b-slate-900 shadow-[0_4px_0_#0f172a] opacity-80 cursor-not-allowed"
                                                                                            )
                                                                                            : cn(
                                                                                                "w-20 h-20 rounded-[28px] border-4 border-b-[6px] active:translate-y-1 transition-transform",
                                                                                                isCompleted ? "border-emerald-200 border-b-green-950 shadow-[0_6px_0_#14532d,0_12px_25px_rgba(34,197,94,0.45)]" :
                                                                                                isInProgress ? "border-teal-200 border-b-emerald-950 shadow-[0_6px_0_#064e3b,0_10px_20px_rgba(45,212,191,0.4)]" :
                                                                                                isAvailable ? "border-sky-200 border-b-blue-950 shadow-[0_6px_0_#1e3a8a,0_12px_25px_rgba(56,189,248,0.45)]" :
                                                                                                "border-slate-600 border-b-slate-900 shadow-[0_4px_0_#0f172a] opacity-80 cursor-not-allowed"
                                                                                            )
                                                                            ) : cn(
                                                                                node.id.endsWith('mastery')
                                                                                    ? "w-28 h-28 hover:shadow-[0_0_35px_rgba(192,38,211,0.6)]"
                                                                                    : node.behavior === 'container'
                                                                                        ? "w-20 h-20 hover:shadow-[0_0_30px_rgba(251,146,60,0.7)]"
                                                                                        : "w-20 h-20 hover:shadow-[0_0_20px_rgba(255,255,255,0.4)]",
                                                                                (isSpecial && node.behavior === 'container') ? 'hexagon-mask' :
                                                                                    node.behavior === 'container' ? 'rotate-45 rounded-2xl' : 'rounded-full',
                                                                                (!node.id.endsWith('mastery') && isLocked) && "cursor-not-allowed shadow-[0_0_20px_rgba(245,158,11,0.3)]",
                                                                                (node.id.endsWith('mastery') || !isLocked) && "cursor-pointer",
                                                                                isHighlighted ? "ring-4 ring-yellow-400 ring-offset-4 ring-offset-slate-950 shadow-[0_0_40px_rgba(251,191,36,0.6)] scale-110" : "",
                                                                                node.id.endsWith('mastery') ? "shadow-[0_0_50px_rgba(192,38,211,0.8)] animate-pulse" :
                                                                                    !isHighlighted && isCompleted ? "shadow-[0_0_30px_#22c55e] node-glow-completed" :
                                                                                        !isHighlighted && isInProgress ? "shadow-[0_0_30px_#2dd4bf] node-glow-inprogress" :
                                                                                            !isHighlighted && isAvailable ? (
                                                                                                node.behavior === 'container' ? "shadow-[0_0_30px_rgba(251,146,60,0.7)] animate-pulse-slow node-glow-container" :
                                                                                                    isSpecial ? "shadow-[0_0_40px_rgba(244,63,94,0.6)] animate-pulse-slow" :
                                                                                                        "shadow-[0_0_30px_#3b82f6] node-glow-available"
                                                                                            ) : ""
                                                                            )
                                                                        )}
                                                                        style={isKidsGrade ? {
                                                                            background: isHighlighted ? 'linear-gradient(180deg, #f59e0b, #b45309)' :
                                                                                node.id.endsWith('mastery') ? (isGirlGrade ? 'linear-gradient(180deg, #f472b6, #d946ef 50%, #7e22ce)' : 'linear-gradient(180deg, #facc15, #f59e0b 50%, #7e22ce)') :
                                                                                node.behavior === 'container' ? (
                                                                                    isGirlGrade ? 'linear-gradient(180deg, #c026d3, #7e22ce)' :
                                                                                    isGrade9 ? 'linear-gradient(180deg, #6366f1, #4338ca)' :
                                                                                    isGrade8 ? 'linear-gradient(180deg, #06b6d4, #0284c7)' :
                                                                                    isGrade7 ? 'linear-gradient(180deg, #f59e0b, #c2410c)' :
                                                                                    isGrade6 ? 'linear-gradient(180deg, #a855f7, #4c1d95)' :
                                                                                    isGrade4 ? 'linear-gradient(180deg, #34d399, #047857)' :
                                                                                    isGrade3 ? 'linear-gradient(180deg, #22d3ee, #0284c7)' :
                                                                                    isGrade2 ? 'linear-gradient(180deg, #818cf8, #4338ca)' :
                                                                                    'linear-gradient(180deg, #fbbf24, #ea580c)'
                                                                                ) :
                                                                                isCompleted ? (isGirlGrade ? 'linear-gradient(180deg, #fb7185, #e11d48)' : 'linear-gradient(180deg, #34d399, #059669)') :
                                                                                isInProgress ? (isGirlGrade ? 'linear-gradient(180deg, #d946ef, #9333ea)' : 'linear-gradient(180deg, #2dd4bf, #0d9488)') :
                                                                                isAvailable ? (isGirlGrade ? 'linear-gradient(180deg, #f472b6, #db2777)' : 'linear-gradient(180deg, #38bdf8, #2563eb)') :
                                                                                'linear-gradient(180deg, #475569, #1e293b)'
                                                                        } : {
                                                                            background: isHighlighted ? 'linear-gradient(135deg, #b45309, #f59e0b)' :
                                                                                node.id.endsWith('mastery') ? 'linear-gradient(135deg, #4c1d95, #701a75, #db2777)' :
                                                                                    isCompleted
                                                                                        ? (node.behavior === 'container'
                                                                                            ? 'var(--node-container-bg, linear-gradient(135deg, #1c1007, #78350f))'
                                                                                            : 'var(--node-completed-bg, linear-gradient(135deg, #1f2937, #064e3b))')
                                                                                        : isInProgress
                                                                                            ? (node.behavior === 'container'
                                                                                                ? 'var(--node-container-bg, linear-gradient(135deg, #431407, #c2410c))'
                                                                                                : 'var(--node-inprogress-bg, linear-gradient(135deg, #134e4a, #2dd4bf))')
                                                                                            : isAvailable
                                                                                                ? (node.behavior === 'container'
                                                                                                    ? 'var(--node-container-bg, linear-gradient(135deg, #7c2d12, #f97316))'
                                                                                                    : isSpecial
                                                                                                        ? 'linear-gradient(135deg, #881337, #f43f5e)'
                                                                                                        : 'var(--node-available-bg, linear-gradient(135deg, #1e3a8a, #3b82f6))')
                                                                                                : isLocked ? 'linear-gradient(135deg, #1e293b, #451a03)' : '#1e293b',

                                                                            border: `3px solid ${isHighlighted ? '#fbbf24' :
                                                                                node.id.endsWith('mastery') ? '#fbbf24' :
                                                                                    isCompleted
                                                                                        ? (node.behavior === 'container' ? 'var(--node-container-border, #fb923c)' : 'var(--node-completed-border, #4ade80)')
                                                                                        : isInProgress
                                                                                            ? (node.behavior === 'container' ? 'var(--node-container-border, #f97316)' : 'var(--node-inprogress-border, #5eead4)')
                                                                                            : isAvailable
                                                                                                ? (node.behavior === 'container' ? 'var(--node-container-border, #f97316)' : (isSpecial ? '#fb7185' : 'var(--node-available-border, #3b82f6)'))
                                                                                                : isLocked ? '#f59e0b' : '#475569'
                                                                            }`
                                                                        }}
                                                                    >
                                                                        <div className={cn("flex items-center justify-center", !isKidsGrade && node.behavior === 'container' && !isSpecial && "-rotate-45")}>
                                                                            {isKidsGrade ? (
                                                                                isCompleted && !node.id.endsWith('mastery') ? (
                                                                                    <motion.div animate={{ rotate: [0, 8, -8, 0] }} transition={{ repeat: Infinity, duration: 3.5 }}>
                                                                                        {isGirlGrade ? (
                                                                                            <Flower2 className="w-10 h-10 text-pink-100 fill-pink-200 drop-shadow-[0_0_12px_rgba(244,114,182,0.95)]" />
                                                                                        ) : (
                                                                                            <Star className="w-10 h-10 text-yellow-300 fill-yellow-400 drop-shadow-[0_0_10px_rgba(253,224,71,0.9)]" />
                                                                                        )}
                                                                                    </motion.div>
                                                                                ) : node.id.endsWith('mastery') ? (
                                                                                    <motion.div
                                                                                        animate={{ rotate: [0, 10, -10, 0], scale: [1, 1.1, 1] }}
                                                                                        transition={{ repeat: Infinity, duration: 2.5 }}
                                                                                    >
                                                                                        <Crown className={cn("w-16 h-16 drop-shadow-[0_0_16px_rgba(253,224,71,1)]", isGirlGrade ? "text-pink-100 fill-yellow-300" : "text-yellow-200 fill-yellow-300")} />
                                                                                    </motion.div>
                                                                                ) : isLocked ? (
                                                                                    <Lock className={cn("w-8 h-8", isGirlGrade ? "text-pink-300/90 drop-shadow-[0_0_6px_rgba(244,114,182,0.5)]" : "text-amber-300/90 drop-shadow-[0_0_6px_rgba(245,158,11,0.5)]")} />
                                                                                ) : (
                                                                                    node.behavior === 'container' ? (
                                                                                        isGirlGrade ? (
                                                                                            <Flower2 className="w-9 h-9 text-pink-100 drop-shadow-md animate-pulse-slow" />
                                                                                        ) : isGrade9 ? (
                                                                                            <Sparkles className="w-9 h-9 text-white drop-shadow-md" />
                                                                                        ) : isGrade8 ? (
                                                                                            <Layers className="w-9 h-9 text-white drop-shadow-md" />
                                                                                        ) : isGrade7 ? (
                                                                                            <Shield className="w-9 h-9 text-white drop-shadow-md" />
                                                                                        ) : isGrade6 ? (
                                                                                            <Zap className="w-9 h-9 text-white drop-shadow-md" />
                                                                                        ) : isGrade4 ? (
                                                                                            <Landmark className="w-9 h-9 text-white drop-shadow-md" />
                                                                                        ) : isGrade3 || isGrade2 ? (
                                                                                            <Compass className="w-9 h-9 text-white drop-shadow-md" />
                                                                                        ) : (
                                                                                            <BookOpen className="w-9 h-9 text-white drop-shadow-md" />
                                                                                        )
                                                                                    ) : isInProgress ? (
                                                                                        isGirlGrade ? (
                                                                                            <Wand2 className="w-9 h-9 text-pink-100 drop-shadow-md animate-pulse" />
                                                                                        ) : (
                                                                                            <Target className="w-9 h-9 text-white drop-shadow-md" />
                                                                                        )
                                                                                    ) : (
                                                                                        isGirlGrade ? (
                                                                                            <Flower2 className="w-9 h-9 text-white drop-shadow-md animate-pulse-slow" />
                                                                                        ) : isGrade9 || isGrade8 ? (
                                                                                            <Sparkles className="w-9 h-9 text-white drop-shadow-md" />
                                                                                        ) : isGrade7 ? (
                                                                                            <Flame className="w-9 h-9 text-white drop-shadow-md" />
                                                                                        ) : isGrade6 ? (
                                                                                            <Terminal className="w-9 h-9 text-white drop-shadow-md" />
                                                                                        ) : isGrade4 ? (
                                                                                            <Compass className="w-9 h-9 text-white drop-shadow-md" />
                                                                                        ) : (
                                                                                            <Rocket className="w-9 h-9 text-white drop-shadow-md" />
                                                                                        )
                                                                                    )
                                                                                )
                                                                            ) : (
                                                                                isCompleted && !node.id.endsWith('mastery') ? (
                                                                                    <CheckCircle className="w-8 h-8 text-green-400 node-completed-icon" />
                                                                                ) : node.id.endsWith('mastery') ? (
                                                                                    <motion.div
                                                                                        animate={{ rotate: [0, 10, -10, 0] }}
                                                                                        transition={{ repeat: Infinity, duration: 2 }}
                                                                                    >
                                                                                        <Crown className="w-14 h-14 text-yellow-300 drop-shadow-[0_0_12px_rgba(253,224,71,0.9)]" />
                                                                                    </motion.div>
                                                                                ) : isLocked ? (
                                                                                    <Construction className="w-8 h-8 text-amber-500" />
                                                                                ) : (
                                                                                    isSpecial ? <Star className="w-8 h-8 text-white fill-white/20" /> :
                                                                                        node.type === 'evaluation' ? <Trophy className="w-8 h-8 text-purple-400 fill-purple-400/20" /> :
                                                                                            node.behavior === 'container' ? <BookOpen className="w-8 h-8 text-white fill-white/10" /> :
                                                                                                <Play className="w-8 h-8 text-white fill-white" />
                                                                                )
                                                                            )}
                                                                        </div>
                                                                    </motion.button>
                                                                );
                                                            })()}

                                                            {isLocked && !node.id.endsWith('mastery') && (
                                                                <div className="absolute bottom-full mb-3 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity bg-slate-800 text-slate-300 text-xs px-2.5 py-1 rounded-lg whitespace-nowrap pointer-events-none border border-slate-700 z-50 shadow-lg font-bold">
                                                                    {isKidsGrade ? "🔒 Misión Bloqueada" : "Próximamente"}
                                                                </div>
                                                            )}

                                                            {/* Admin Subcategory Tooltip */}
                                                            {isAdmin && (() => {
                                                                const mapping = nodeMappings?.find(m => m.nodeId === node.id);
                                                                const subId = mapping ? mapping.subcategoryId : node.subcategoryId;
                                                                const additionalSubs = mapping?.additionalSubcategories || node.additionalSubcategories || [];
                                                                const guestQuizzes = (mapping?.additionalQuizzes && mapping.additionalQuizzes.length > 0)
                                                                    ? mapping.additionalQuizzes
                                                                    : (node.additionalQuizzes || []);
                                                                
                                                                if (!subId && additionalSubs.length === 0 && guestQuizzes.length === 0) return null;

                                                                return (
                                                                    <div className="absolute top-full mt-3 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity bg-blue-900/95 text-white text-[10px] p-2 rounded-lg whitespace-nowrap pointer-events-none border border-blue-500/50 z-[100] shadow-xl backdrop-blur-sm">
                                                                        <div className="font-bold border-b border-blue-400/30 mb-1 pb-1 flex items-center gap-1 text-blue-300">
                                                                            <Shield className="w-3 h-3" /> Contenido Vinculado
                                                                        </div>
                                                                        <div className="space-y-1">
                                                                            {[subId, ...additionalSubs].filter(Boolean).map(id => {
                                                                                const sub = subcategories.find(s => Number(s.id) === Number(id));
                                                                                return (
                                                                                    <div key={id} className="flex items-center gap-2">
                                                                                        <span className="bg-blue-500/30 px-1 rounded text-[9px] font-mono">SUB: {id}</span>
                                                                                        <span className="text-blue-100">{sub?.name || 'ID no encontrado'}</span>
                                                                                    </div>
                                                                                );
                                                                            })}
                                                                            {Array.isArray(guestQuizzes) && guestQuizzes.length > 0 && (
                                                                                <div className="pt-1 mt-1 border-t border-blue-400/20">
                                                                                    {guestQuizzes.map((guestId: any) => {
                                                                                        const quiz = (allQuizzesForAdmin || []).find((q: any) => Number(q.id) === Number(guestId));
                                                                                        return (
                                                                                            <div key={guestId} className="flex items-center gap-2">
                                                                                                <span className="bg-pink-500/30 px-1 rounded text-[9px] font-mono text-pink-200">GUEST: {guestId}</span>
                                                                                                <span className="text-pink-100 max-w-[120px] truncate">{quiz?.title || 'Invitado'}</span>
                                                                                            </div>
                                                                                        );
                                                                                    })}
                                                                                </div>
                                                                            )}
                                                                        </div>
                                                                    </div>
                                                                );
                                                            })()}

                                                            {/* Admin Config Button */}
                                                            {isAdmin && (
                                                                <motion.button
                                                                    whileHover={{ scale: 1.2, rotate: 90 }}
                                                                    whileTap={{ scale: 0.8 }}
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        setConfigNode(node);
                                                                    }}
                                                                    className="absolute -top-2 -right-2 z-[110] bg-slate-900 border border-slate-700 text-blue-400 p-1.5 rounded-full shadow-lg hover:bg-slate-800 transition-colors"
                                                                    title="Configurar Contenido del Nodo"
                                                                >
                                                                    <Settings className="w-4 h-4" />
                                                                </motion.button>
                                                            )}

                                                            {/* New Content Badge for Previously Completed Maps (Students only) */}
                                                            {(() => {
                                                                const isUserAdmin = isAdmin || session?.role === 'admin';
                                                                if (isUserAdmin) return null;

                                                                const isMapPreviouslyCompleted = !!(
                                                                    (session?.tourStatus as any)?.completedMaps?.[categoryId] ||
                                                                    (session?.tourStatus as any)?.completedMaps?.[String(categoryId)]
                                                                );
                                                                const total = nodeTotalQuizzes[node.id] || 0;
                                                                const done = nodeCompletedCount[node.id] || 0;
                                                                const isNodeNewContent = isMapPreviouslyCompleted && node.behavior !== 'container' && !node.id.endsWith('mastery') && total > 0 && done < total;

                                                                if (!isNodeNewContent) return null;

                                                                return (
                                                                    <motion.div
                                                                        animate={{ scale: [1, 1.15, 1] }}
                                                                        transition={{ duration: 1.5, repeat: Infinity }}
                                                                        className="absolute -top-2 -left-2 z-[110] bg-gradient-to-r from-red-600 to-orange-500 text-white text-[9px] font-black px-2 py-0.5 rounded-full shadow-[0_0_12px_rgba(239,68,68,0.8)] border border-white/30 flex items-center gap-1 uppercase tracking-wider pointer-events-none"
                                                                    >
                                                                        <AlertTriangle className="w-2.5 h-2.5" />
                                                                        <span>NUEVO</span>
                                                                    </motion.div>
                                                                );
                                                            })()}

                                                            {/* Friendly "Last Worked" Hint */}
                                                            <AnimatePresence>
                                                                {showLastWorkedHint === node.id && (
                                                                    <motion.div
                                                                        initial={{ opacity: 0, scale: 0.5, y: 10, x: "-50%" }}
                                                                        animate={{ 
                                                                            opacity: 1, 
                                                                            scale: [1, 1.06, 1], 
                                                                            y: 0, 
                                                                            x: "-50%" 
                                                                        }}
                                                                        transition={{ 
                                                                            scale: { repeat: Infinity, duration: 1.5, ease: "easeInOut" },
                                                                            opacity: { duration: 0.3 }
                                                                        }}
                                                                        exit={{ opacity: 0, scale: 0.5, y: 10, x: "-50%" }}
                                                                        className="absolute bottom-full mb-2 left-1/2 z-[1000] pointer-events-none flex flex-col items-center"
                                                                    >
                                                                        <div className="bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 text-slate-950 text-[11px] md:text-[12px] font-extrabold px-3.5 py-1.5 md:px-4.5 md:py-2 rounded-full shadow-[0_0_22px_rgba(245,158,11,0.75)] flex items-center gap-2 whitespace-nowrap border-2 border-yellow-200">
                                                                            <Box className="w-3.5 md:w-4 h-3.5 md:h-4 text-slate-950 stroke-[2.5]" />
                                                                            <span>¡Aquí estuviste la última vez!</span>
                                                                        </div>
                                                                        {/* The "Punta" (Arrow) - Centered naturally by the flex-col parent */}
                                                                        <div className="w-0 h-0 border-[6px] border-transparent border-t-amber-400 -mt-[1px]" />
                                                                    </motion.div>
                                                                )}

                                                                {showNewContentHint === node.id && (
                                                                    <motion.div
                                                                        initial={{ opacity: 0, scale: 0.5, y: 10, x: "-50%" }}
                                                                        animate={{ 
                                                                            opacity: 1, 
                                                                            scale: [1, 1.06, 1], 
                                                                            y: 0, 
                                                                            x: "-50%" 
                                                                        }}
                                                                        transition={{ 
                                                                            scale: { repeat: Infinity, duration: 1.5, ease: "easeInOut" },
                                                                            opacity: { duration: 0.3 }
                                                                        }}
                                                                        exit={{ opacity: 0, scale: 0.5, y: 10, x: "-50%" }}
                                                                        className="absolute bottom-full mb-2 left-1/2 z-[1000] pointer-events-none flex flex-col items-center"
                                                                    >
                                                                        <div className="bg-gradient-to-r from-red-500 via-orange-500 to-red-600 text-white text-[11px] md:text-[12px] font-extrabold px-3.5 py-1.5 md:px-4.5 md:py-2 rounded-full shadow-[0_0_22px_rgba(239,68,68,0.75)] flex items-center gap-2 whitespace-nowrap border-2 border-red-200">
                                                                            <AlertTriangle className="w-3.5 md:w-4 h-3.5 md:h-4 text-white stroke-[2.5]" />
                                                                            <span>¡Nuevo cuestionario disponible aquí!</span>
                                                                        </div>
                                                                        <div className="w-0 h-0 border-[6px] border-transparent border-t-red-500 -mt-[1px]" />
                                                                    </motion.div>
                                                                )}
                                                            </AnimatePresence>
                                                        </div>

                                                        {/* Progress Bar */}
                                                        {nodeProgress[node.id] > 0 && !isLocked && (
                                                            <div className="w-16 h-1.5 bg-slate-900/60 rounded-full mt-2 overflow-hidden border border-white/10 shadow-inner z-20">
                                                                <motion.div
                                                                    initial={{ width: 0 }}
                                                                    animate={{ width: `${nodeProgress[node.id]}%` }}
                                                                    transition={{ duration: 1, ease: "easeOut" }}
                                                                    className={cn(
                                                                        "h-full rounded-full",
                                                                        isCompleted ? "bg-gradient-to-r from-green-500 to-emerald-400" :
                                                                            isInProgress ? "bg-gradient-to-r from-teal-400 to-cyan-400" :
                                                                                "bg-gradient-to-r from-blue-500 to-indigo-500"
                                                                    )}
                                                                />
                                                            </div>
                                                        )}

                                                        <div className={cn(
                                                            "text-center pointer-events-none flex flex-col items-center",
                                                            isKidsGrade ? "mt-2 w-36 md:w-44" : "mt-1 w-32 md:w-40"
                                                        )}>
                                                            <div className={cn(
                                                                "inline-flex flex-col items-center px-3 py-1 rounded-xl border backdrop-blur-md shadow-sm transition-colors duration-300 leading-tight",
                                                                isKidsGrade ? (
                                                                    node.behavior === 'container'
                                                                        ? (isGeometria
                                                                            ? (isGirlGrade ? "bg-gradient-to-b from-purple-950/95 to-slate-900/95 border-2 border-pink-400/80 text-pink-200 shadow-[0_4px_14px_rgba(244,114,182,0.35)] rounded-2xl py-1.5" : "bg-gradient-to-b from-orange-950/95 to-slate-900/95 border-2 border-orange-400/85 text-orange-100 shadow-[0_4px_14px_rgba(249,115,22,0.35)] rounded-2xl py-1.5")
                                                                            : isEstadistica
                                                                            ? (isGirlGrade ? "bg-gradient-to-b from-purple-950/95 to-slate-900/95 border-2 border-fuchsia-400/80 text-fuchsia-200 shadow-[0_4px_14px_rgba(217,70,239,0.35)] rounded-2xl py-1.5" : "bg-gradient-to-b from-violet-950/95 to-slate-900/95 border-2 border-violet-400/85 text-violet-100 shadow-[0_4px_14px_rgba(139,92,246,0.35)] rounded-2xl py-1.5")
                                                                            : isGrade9
                                                                            ? "bg-gradient-to-b from-indigo-950/95 to-slate-900/95 border-2 border-indigo-400/80 text-indigo-200 shadow-[0_4px_14px_rgba(99,102,241,0.35)] rounded-2xl py-1.5"
                                                                            : isGrade8
                                                                            ? "bg-gradient-to-b from-cyan-950/95 to-slate-900/95 border-2 border-cyan-400/80 text-cyan-200 shadow-[0_4px_14px_rgba(6,182,212,0.35)] rounded-2xl py-1.5"
                                                                            : isGrade7
                                                                            ? "bg-gradient-to-b from-amber-950/95 to-slate-900/95 border-2 border-amber-400/80 text-amber-200 shadow-[0_4px_14px_rgba(245,158,11,0.35)] rounded-2xl py-1.5"
                                                                            : isGrade6
                                                                            ? "bg-gradient-to-b from-purple-950/95 to-slate-900/95 border-2 border-violet-400/80 text-violet-200 shadow-[0_4px_14px_rgba(139,92,246,0.35)] rounded-2xl py-1.5"
                                                                            : isGrade4
                                                                            ? (isGirlGrade ? "bg-gradient-to-b from-purple-950/95 to-slate-900/95 border-2 border-fuchsia-400/80 text-fuchsia-200 shadow-[0_4px_14px_rgba(217,70,239,0.35)] rounded-2xl py-1.5" : "bg-gradient-to-b from-emerald-950/95 to-slate-900/95 border-2 border-emerald-400/80 text-emerald-200 shadow-[0_4px_14px_rgba(16,185,129,0.3)] rounded-2xl py-1.5")
                                                                            : isGrade3
                                                                            ? (isGirlGrade ? "bg-gradient-to-b from-purple-950/95 to-slate-900/95 border-2 border-fuchsia-400/80 text-fuchsia-200 shadow-[0_4px_14px_rgba(217,70,239,0.35)] rounded-2xl py-1.5" : "bg-gradient-to-b from-cyan-950/95 to-slate-900/95 border-2 border-cyan-400/80 text-cyan-200 shadow-[0_4px_14px_rgba(6,182,212,0.3)] rounded-2xl py-1.5")
                                                                            : isGrade2
                                                                            ? (isGirlGrade ? "bg-gradient-to-b from-purple-950/95 to-slate-900/95 border-2 border-fuchsia-400/80 text-fuchsia-200 shadow-[0_4px_14px_rgba(217,70,239,0.35)] rounded-2xl py-1.5" : "bg-gradient-to-b from-indigo-950/95 to-slate-900/95 border-2 border-indigo-400/80 text-indigo-200 shadow-[0_4px_14px_rgba(99,102,241,0.3)] rounded-2xl py-1.5")
                                                                            : (isGirlGrade ? "bg-gradient-to-b from-purple-950/95 to-slate-900/95 border-2 border-fuchsia-400/80 text-fuchsia-200 shadow-[0_4px_14px_rgba(217,70,239,0.35)] rounded-2xl py-1.5" : "bg-gradient-to-b from-amber-950/95 to-slate-900/95 border-2 border-amber-400/80 text-amber-200 shadow-[0_4px_14px_rgba(245,158,11,0.3)] rounded-2xl py-1.5"))
                                                                        : isCompleted
                                                                            ? (isGirlGrade ? "bg-slate-900/95 border-2 border-pink-400/80 text-pink-200 shadow-[0_4px_14px_rgba(244,114,182,0.35)] rounded-2xl py-1.5" : "bg-slate-900/95 border-2 border-emerald-400/80 text-emerald-200 shadow-[0_4px_14px_rgba(34,197,94,0.3)] rounded-2xl py-1.5")
                                                                            : isAvailable
                                                                                ? (isGeometria
                                                                                    ? (isGirlGrade ? "bg-slate-900/95 border-2 border-teal-400/80 text-teal-100 shadow-[0_4px_14px_rgba(45,212,191,0.3)] rounded-2xl py-1.5" : "bg-slate-900/95 border-2 border-cyan-400/80 text-cyan-50 shadow-[0_4px_14px_rgba(34,211,238,0.3)] rounded-2xl py-1.5")
                                                                                    : isEstadistica
                                                                                    ? "bg-slate-900/95 border-2 border-amber-400/80 text-amber-50 shadow-[0_4px_14px_rgba(245,158,11,0.3)] rounded-2xl py-1.5"
                                                                                    : isGirlGrade ? "bg-slate-900/95 border-2 border-rose-400/80 text-rose-100 shadow-[0_4px_14px_rgba(244,63,94,0.35)] rounded-2xl py-1.5" : "bg-slate-900/95 border-2 border-sky-400/80 text-sky-100 shadow-[0_4px_14px_rgba(56,189,248,0.3)] rounded-2xl py-1.5")
                                                                                : isInProgress
                                                                                    ? (isGeometria
                                                                                        ? "bg-slate-900/95 border-2 border-violet-400/80 text-violet-100 shadow-[0_4px_14px_rgba(139,92,246,0.3)] rounded-2xl py-1.5"
                                                                                        : isGirlGrade ? "bg-slate-900/95 border-2 border-purple-400/80 text-purple-100 shadow-[0_4px_14px_rgba(168,85,247,0.35)] rounded-2xl py-1.5" : "bg-slate-900/95 border-2 border-teal-400/80 text-teal-100 shadow-[0_4px_14px_rgba(45,212,191,0.3)] rounded-2xl py-1.5")
                                                                                    : "bg-slate-900/80 border-2 border-slate-700/60 text-slate-400 rounded-2xl py-1.5"
                                                                ) : (
                                                                    node.behavior === 'container'
                                                                        ? cn(
                                                                            "text-[11px] md:text-[13px] font-extrabold uppercase tracking-wide",
                                                                            isHighlighted ? "bg-yellow-950/60 border-yellow-500/60 text-yellow-200" :
                                                                            isGeometria ? "bg-orange-950/80 border-orange-400/75 text-orange-100" :
                                                                            isEstadistica ? "bg-violet-950/80 border-violet-400/75 text-violet-100" :
                                                                            superMapTheme ? superMapTheme.containerLabelClass :
                                                                            isCompleted ? "bg-orange-950/60 border-orange-500/60 text-orange-200" :
                                                                            isAvailable || isInProgress ? "bg-orange-950/70 border-orange-500/70 text-orange-300" :
                                                                            "bg-amber-950/50 border-amber-600/50 text-amber-400"
                                                                        )
                                                                        : cn(
                                                                            "text-[10px] md:text-xs font-bold",
                                                                            isHighlighted ? "bg-yellow-950/50 border-yellow-500/50 text-yellow-200" :
                                                                            isCompleted ? "bg-green-950/50 border-green-500/50 text-green-300" :
                                                                            isAvailable ? (
                                                                                isGeometria ? "bg-teal-950/60 border-teal-400/60 text-teal-200" :
                                                                                isEstadistica ? "bg-amber-950/60 border-amber-400/60 text-amber-200" :
                                                                                superMapTheme ? superMapTheme.availableLabelClass :
                                                                                "bg-blue-950/50 border-blue-500/50 text-blue-200"
                                                                            ) :
                                                                            isInProgress ? (
                                                                                isGeometria ? "bg-violet-950/60 border-violet-400/60 text-violet-200" :
                                                                                superMapTheme ? superMapTheme.inProgressLabelClass :
                                                                                "bg-teal-950/60 border-teal-400/60 text-teal-200"
                                                                            ) :
                                                                            isLocked ? "bg-amber-950/50 border-amber-600/50 text-amber-400" :
                                                                            "bg-slate-900/50 border-slate-700 text-slate-500"
                                                                        )
                                                                )
                                                            )}>
                                                                {isKidsGrade ? (
                                                                    node.behavior === 'container' ? (
                                                                        <span className={cn(
                                                                            "text-[8.5px] font-black uppercase tracking-wider mb-0.5 flex items-center gap-1",
                                                                            (isGeometria || isEstadistica) && subjectSpec
                                                                                ? (isGirlGrade ? "text-fuchsia-300" : subjectSpec.containerTagClass)
                                                                                : isGirlGrade ? "text-fuchsia-300" :
                                                                                  isGrade9 ? "text-indigo-300" : isGrade8 ? "text-cyan-300" : isGrade7 ? "text-amber-300" : isGrade6 ? "text-violet-300" : isGrade4 ? "text-emerald-300" : isGrade3 ? "text-cyan-300" : isGrade2 ? "text-indigo-300" : "text-amber-300"
                                                                        )}>
                                                                            {(isGeometria || isEstadistica) && subjectSpec
                                                                                ? (isGirlGrade ? `🌸 ${subjectSpec.containerPrefix.replace(/^[^\w\sÁÉÍÓÚáéíóúÑñ]+\s*/, '')}` : subjectSpec.containerPrefix)
                                                                                : (isGirlGrade ? "🌸 UNIDAD" : (isGrade9 || isGrade8 ? "🌀 DOMINIO" : isGrade7 ? "🛡️ BASTIÓN" : isGrade6 ? "⚡ NÚCLEO" : isGrade4 ? "🏛️ TEMPLO" : isGrade3 ? "🫧 ARRECIFE" : isGrade2 ? "🪐 SECTOR" : "🏰 UNIDAD"))}
                                                                        </span>
                                                                    ) : isCompleted ? (
                                                                        <span className={cn("text-[8px] font-black uppercase tracking-wider mb-0.5 flex items-center gap-1", isGirlGrade ? "text-pink-300" : "text-emerald-400")}>
                                                                            {isGirlGrade ? "🌸 ¡SUPERADA!" : "⭐ ¡SUPERADO!"}
                                                                        </span>
                                                                    ) : isInProgress ? (
                                                                        <span className={cn("text-[8px] font-black uppercase tracking-wider mb-0.5 flex items-center gap-1", isGeometria ? "text-violet-300" : isGirlGrade ? "text-purple-300" : "text-teal-300")}>
                                                                            {isGeometria ? "✏️ EN TRAZO" : isEstadistica ? "🔍 EN ANÁLISIS" : "🎯 EN PROGRESO"}
                                                                        </span>
                                                                    ) : isAvailable ? (
                                                                        <span className={cn(
                                                                            "text-[8px] font-black uppercase tracking-wider mb-0.5 flex items-center gap-1",
                                                                            isGeometria ? "text-teal-300" : isEstadistica ? "text-amber-300" : isGirlGrade ? "text-pink-300" : "text-sky-400"
                                                                        )}>
                                                                            {isGeometria
                                                                                ? (isGrade8 || isGrade9 ? "📐 ¡A DEMOSTRAR!" : "📐 ¡A EXPLORAR!")
                                                                                : isEstadistica
                                                                                ? (isGrade10 || isGrade11 ? "📈 ¡A INFERIR!" : "📊 ¡A ANALIZAR!")
                                                                                : isGirlGrade ? "✨ ¡A JUGAR!" : (isGrade9 || isGrade8 ? "⚔️ ¡A CONQUISTAR!" : "🚀 ¡A JUGAR!")}
                                                                        </span>
                                                                    ) : isLocked ? (
                                                                        <span className="text-[8px] font-black uppercase tracking-wider text-slate-500 mb-0.5 flex items-center gap-1">
                                                                            🔒 BLOQUEADO
                                                                        </span>
                                                                    ) : null
                                                                ) : (
                                                                    node.behavior === 'container' && (
                                                                        <span className={cn(
                                                                            "text-[8px] font-black uppercase tracking-widest mb-0.5 block",
                                                                            isGeometria ? "text-orange-300" : isEstadistica ? "text-violet-300" : superMapTheme ? superMapTheme.domainBadgeClass : "text-orange-400/80"
                                                                        )}>
                                                                            {isGeometria ? "📐 Dominio Geométrico" : isEstadistica ? "📊 Dominio Estadístico" : superMapTheme ? superMapTheme.domainBadgeLabel : "📚 Unidad"}
                                                                        </span>
                                                                    )
                                                                )}
                                                                <span className={cn(
                                                                    "whitespace-pre-line",
                                                                    isKidsGrade ? "text-[11px] md:text-xs font-black text-white" : ""
                                                                )}>
                                                                    {nodeMappings?.find(m => m.nodeId === node.id)?.overrideLabel || node.label}
                                                                </span>
                                                                
                                                                {nodeAverages[node.id] !== undefined && (isCompleted || (node.behavior === 'container' && nodeProgress[node.id] > 0)) && (
                                                                    <span className={cn(
                                                                        "mt-1 pb-0.5 font-black",
                                                                        isKidsGrade
                                                                            ? "text-[11px] text-yellow-300 drop-shadow-[0_0_8px_rgba(253,224,71,0.6)]"
                                                                            : "text-[11px] md:text-[12px] text-yellow-400 drop-shadow-[0_0_8px_rgba(234,179,8,0.4)]"
                                                                    )}>
                                                                        {isKidsGrade ? `⭐ ${nodeAverages[node.id].toFixed(1)}` : nodeAverages[node.id].toFixed(1)}
                                                                    </span>
                                                                )}
                                                            </div>
                                                        </div>

                                                        {highlightedNodeId === node.id && node.behavior === 'container' && (
                                                            <motion.div
                                                                initial={{ opacity: 0, y: -10 }}
                                                                animate={{ opacity: 1, y: 0 }}
                                                                className="absolute -top-12 bg-yellow-900/80 text-yellow-200 text-[10px] px-2 py-1 rounded border border-yellow-700 whitespace-nowrap pointer-events-none"
                                                            >
                                                                Selecciona un tema abajo 👇
                                                            </motion.div>
                                                        )}
                                                    </motion.div>
                                                        </div>
                                                    </TooltipTrigger>
                                                    <TooltipContent
                                                        side="top"
                                                        className="bg-slate-900/95 border border-slate-700 text-white p-3 rounded-xl shadow-2xl backdrop-blur-md z-[1001]"
                                                    >
                                                        <div className="flex flex-col gap-1 min-w-[140px]">
                                                            <p className="font-bold text-sm text-blue-400 border-b border-white/10 pb-1 mb-1">{nodeMappings?.find(m => m.nodeId === node.id)?.overrideLabel || node.label}</p>
                                                            <div className="flex items-center justify-between text-xs">
                                                                <span className="text-slate-400">Promedio:</span>
                                                                <span className="font-mono font-bold text-white text-sm">
                                                                    {nodeAverages[node.id] ? nodeAverages[node.id].toFixed(1) : '---'}
                                                                </span>
                                                            </div>
                                                            <div className="flex items-center justify-between text-xs">
                                                                <span className="text-slate-400">Completados:</span>
                                                                <span className="font-mono text-white">
                                                                    {nodeCompletedCount[node.id] || 0} / {nodeTotalQuizzes[node.id] || 0}
                                                                </span>
                                                            </div>
                                                            {nodeProgress[node.id] > 0 && (
                                                                <div className="mt-2 w-full h-1 bg-slate-800 rounded-full overflow-hidden">
                                                                    <div 
                                                                        className="h-full bg-blue-500" 
                                                                        style={{ width: `${nodeProgress[node.id]}%` }}
                                                                    />
                                                                </div>
                                                            )}
                                                        </div>
                                                    </TooltipContent>
                                                </Tooltip>
                                            );
                                        })}

                                    </div>
                                </TransformComponent>
                            </>
                        )}
                    </TransformWrapper>
                </div>
            </div>
            </div>

            {/* Single unified floating dock for Customize Mode & Student Preview (Teacher / Admin) */}
            <AnimatePresence>
                {(isTeacher || isAdmin) && !isExamBuilderMode && isCustomizeMode && customizeClassroom && (() => {
                    const editableCount = nodes.filter((n) => !n.id.endsWith('mastery')).length;
                    const hiddenCount = customizeHiddenIds.filter((id) => nodes.some((n) => n.id === id && !n.id.endsWith('mastery'))).length;
                    const visibleCount = Math.max(0, editableCount - hiddenCount);
                    const requiredCount = customizeRequiredIds.filter((id) => nodes.some((n) => n.id === id && !n.id.endsWith('mastery'))).length;
                    return (
                        <div className="fixed bottom-4 inset-x-0 z-40 flex justify-center px-3 pointer-events-none">
                            <motion.div
                                initial={{ opacity: 0, y: 24 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: 24 }}
                                className={cn(
                                    "pointer-events-auto w-full max-w-4xl bg-slate-950/95 border rounded-2xl shadow-[0_12px_40px_rgba(0,0,0,0.75)] backdrop-blur-xl px-4 py-3 flex flex-col gap-2.5",
                                    customizePreviewAsStudent ? "border-cyan-400/55" : "border-teal-400/55"
                                )}
                            >
                                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                                        {customizePreviewAsStudent ? (
                                            <span className="inline-flex items-center gap-1.5 font-extrabold uppercase tracking-wider text-cyan-300">
                                                <Eye className="w-4 h-4 shrink-0" />
                                                Vista Estudiante: <strong className="text-white">{customizeClassroom.name}</strong>
                                            </span>
                                        ) : (
                                            <span className="inline-flex items-center gap-1.5 font-extrabold uppercase tracking-wider text-teal-300">
                                                <SlidersHorizontal className="w-4 h-4 shrink-0" />
                                                Personalizando: <strong className="text-white">{customizeClassroom.name}</strong>
                                            </span>
                                        )}
                                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10.5px] font-bold bg-emerald-500/15 text-emerald-200 border border-emerald-400/35">
                                            {customizeMapLabel || title}
                                        </span>
                                        {!customizePreviewAsStudent && onChangeCustomizeGroup && (
                                            <button
                                                type="button"
                                                onClick={onChangeCustomizeGroup}
                                                className="text-[11px] font-bold text-cyan-300 hover:text-cyan-200 underline cursor-pointer"
                                            >
                                                Cambiar grupo
                                            </button>
                                        )}
                                        {onBackToCustomizeClassroom ? (
                                            <button
                                                type="button"
                                                onClick={onBackToCustomizeClassroom}
                                                className="text-[11px] font-semibold text-slate-400 hover:text-white inline-flex items-center gap-0.5 cursor-pointer"
                                            >
                                                <ArrowLeft className="w-3 h-3" /> Volver al grupo
                                            </button>
                                        ) : (
                                            <Link
                                                href={`/teacher/classrooms/${customizeClassroom.id}?tab=map`}
                                                className="text-[11px] font-semibold text-slate-400 hover:text-white inline-flex items-center gap-0.5"
                                            >
                                                <ArrowLeft className="w-3 h-3" /> Volver al grupo
                                            </Link>
                                        )}
                                    </div>
                                    <div className="flex items-center gap-2 text-[11px] font-bold">
                                        <span className="text-emerald-300">{visibleCount} visibles</span>
                                        <span className="text-slate-600">·</span>
                                        <span className="text-rose-300">{hiddenCount} ocultos</span>
                                        {requiredCount > 0 && (
                                            <>
                                                <span className="text-slate-600">·</span>
                                                <span className="text-amber-300">★ {requiredCount} metas</span>
                                            </>
                                        )}
                                    </div>
                                </div>

                                {customizeGroupExpectedGrade && onSwitchCustomizeToExpectedGrade && (
                                    <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-amber-950/45 border border-amber-500/40 text-[11px] text-amber-200">
                                        <span>
                                            <strong>Aviso:</strong> <strong>{customizeClassroom.name}</strong> es <strong>Grado {customizeGroupExpectedGrade}°</strong> — estás viendo otro mapa.
                                        </span>
                                        <button
                                            type="button"
                                            onClick={onSwitchCustomizeToExpectedGrade}
                                            className="px-2.5 py-0.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold transition cursor-pointer shrink-0"
                                        >
                                            Ir a Grado {customizeGroupExpectedGrade}°
                                        </button>
                                    </div>
                                )}

                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                    {!customizePreviewAsStudent ? (
                                        <div className="flex items-center gap-1.5 flex-wrap">
                                            <button
                                                type="button"
                                                onClick={() => onChangeCustomizeTool?.('visibility')}
                                                className={cn(
                                                    "h-8 px-3 rounded-lg text-[11px] font-bold border transition-all flex items-center gap-1.5 cursor-pointer",
                                                    customizeTool === 'visibility'
                                                        ? "bg-rose-600/30 border-rose-400 text-rose-100"
                                                        : "bg-slate-900 border-white/10 text-slate-400 hover:text-white"
                                                )}
                                            >
                                                <EyeOff className="w-3.5 h-3.5" />
                                                Ocultar / Mostrar
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => onChangeCustomizeTool?.('required')}
                                                className={cn(
                                                    "h-8 px-3 rounded-lg text-[11px] font-bold border transition-all flex items-center gap-1.5 cursor-pointer",
                                                    customizeTool === 'required'
                                                        ? "bg-amber-500/25 border-amber-400 text-amber-100"
                                                        : "bg-slate-900 border-white/10 text-slate-400 hover:text-white"
                                                )}
                                            >
                                                <Star className="w-3.5 h-3.5" />
                                                Marcar Meta
                                            </button>
                                            <span className="text-[11px] text-slate-400 hidden md:inline ml-1">
                                                Toca cualquier nodo en el mapa
                                            </span>
                                        </div>
                                    ) : (
                                        <span className="text-xs text-cyan-100/90 font-medium">
                                            Así ven este mapa los alumnos de <strong>{customizeClassroom.name}</strong> (el Mapa Oficial no se modifica).
                                        </span>
                                    )}

                                    <div className="flex items-center gap-2 shrink-0 justify-end flex-wrap">
                                        {customizePreviewAsStudent ? (
                                            <>
                                                <Button
                                                    type="button"
                                                    size="sm"
                                                    onClick={onToggleCustomizePreview}
                                                    className="h-8 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-extrabold text-xs px-3 gap-1.5"
                                                >
                                                    <SlidersHorizontal className="w-3.5 h-3.5" />
                                                    Editar mapa
                                                </Button>
                                                <Button
                                                    type="button"
                                                    size="sm"
                                                    variant="outline"
                                                    onClick={onExitCustomizeMode}
                                                    className="h-8 border-white/20 text-slate-200 hover:bg-white/10 text-xs font-bold px-3"
                                                >
                                                    Ver mapa oficial
                                                </Button>
                                                {isSavingCustomize || customizeHasChanges ? (
                                                    <Button
                                                        type="button"
                                                        size="sm"
                                                        disabled={isSavingCustomize}
                                                        onClick={onSaveCustomize}
                                                        className="h-8 bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs px-4 gap-1.5"
                                                    >
                                                        {isSavingCustomize ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                                                        Guardar cambios
                                                    </Button>
                                                ) : (
                                                    <span className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg bg-emerald-500/15 border border-emerald-400/40 text-emerald-200 text-xs font-bold">
                                                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300" />
                                                        Guardado
                                                    </span>
                                                )}
                                            </>
                                        ) : (
                                            <>
                                                <Button
                                                    type="button"
                                                    size="sm"
                                                    variant="outline"
                                                    onClick={onToggleCustomizePreview}
                                                    className="h-8 border-cyan-400/40 text-cyan-200 hover:bg-cyan-500/20 text-xs font-bold gap-1.5"
                                                >
                                                    <Eye className="w-3.5 h-3.5" />
                                                    Vista Estudiante
                                                </Button>
                                                {(hiddenCount > 0 || requiredCount > 0) && (
                                                    <Button
                                                        type="button"
                                                        size="sm"
                                                        variant="ghost"
                                                        onClick={onResetCustomize}
                                                        className="h-8 text-slate-400 hover:text-white text-xs"
                                                    >
                                                        Restaurar
                                                    </Button>
                                                )}
                                                {isSavingCustomize || customizeHasChanges ? (
                                                    <Button
                                                        type="button"
                                                        size="sm"
                                                        disabled={isSavingCustomize}
                                                        onClick={onSaveCustomize}
                                                        className="h-8 bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs px-4 gap-1.5"
                                                    >
                                                        {isSavingCustomize ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                                                        Guardar cambios
                                                    </Button>
                                                ) : (
                                                    <div className="flex items-center gap-2">
                                                        <span className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg bg-emerald-500/15 border border-emerald-400/40 text-emerald-200 text-xs font-bold">
                                                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300" />
                                                            Guardado
                                                        </span>
                                                        <Button
                                                            type="button"
                                                            size="sm"
                                                            variant="outline"
                                                            onClick={onExitCustomizeMode}
                                                            className="h-8 border-white/20 text-white hover:bg-white/10 font-bold text-xs px-3"
                                                        >
                                                            Listo
                                                        </Button>
                                                    </div>
                                                )}
                                            </>
                                        )}
                                    </div>
                                </div>
                            </motion.div>
                        </div>
                    );
                })()}
            </AnimatePresence>

            {/* Floating dock for Assign Mode (Teacher / Admin) */}
            <AnimatePresence>
                {(isTeacher || isAdmin) && !isExamBuilderMode && isAssignMode && assignTargetClassroom && (
                    <div className="fixed bottom-4 inset-x-0 z-40 flex justify-center px-3 pointer-events-none">
                        <motion.div
                            initial={{ opacity: 0, y: 24 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: 24 }}
                            className="pointer-events-auto w-full max-w-3xl bg-slate-950/95 border border-emerald-400/55 rounded-2xl shadow-[0_12px_40px_rgba(0,0,0,0.7)] backdrop-blur-xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                            <div className="min-w-0 flex-1 space-y-1.5">
                                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                                    <span className="inline-flex items-center gap-1.5 font-extrabold uppercase tracking-wider text-emerald-300">
                                        <Users className="w-4 h-4 shrink-0" />
                                        Asignando a: <strong className="text-white">{assignTargetClassroom.name}</strong>
                                    </span>
                                    {onChangeAssignGroup && (
                                        <button
                                            type="button"
                                            onClick={onChangeAssignGroup}
                                            className="text-[11px] font-bold text-cyan-300 hover:text-cyan-200 underline cursor-pointer"
                                        >
                                            Cambiar grupo
                                        </button>
                                    )}
                                    <Link
                                        href={`/teacher/classrooms/${assignTargetClassroom.id}`}
                                        className="text-[11px] font-semibold text-slate-400 hover:text-white inline-flex items-center gap-0.5"
                                    >
                                        <ArrowLeft className="w-3 h-3" /> Volver al grupo
                                    </Link>
                                </div>
                                {queuedAssignQuizzes.length === 0 ? (
                                    <p className="text-[11px] text-slate-400">
                                        Toca cualquier nodo o usa el buscador arriba para elegir actividades y asignarlas.
                                    </p>
                                ) : (
                                    <div className="flex flex-wrap gap-1.5 max-h-20 overflow-y-auto">
                                        {queuedAssignQuizzes.map((q) => (
                                            <span
                                                key={`aq-${q.id}`}
                                                className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/45 text-emerald-100"
                                            >
                                                <span className="truncate max-w-[160px]">{q.title}</span>
                                                <button
                                                    type="button"
                                                    onClick={() => onRemoveQueuedAssignQuiz?.(q.id)}
                                                    className="hover:text-white cursor-pointer"
                                                >
                                                    <X className="w-2.5 h-2.5" />
                                                </button>
                                            </span>
                                        ))}
                                    </div>
                                )}
                            </div>
                            <div className="flex items-center gap-2 shrink-0 justify-end">
                                {queuedAssignQuizzes.length > 0 && (
                                    <Button
                                        type="button"
                                        size="sm"
                                        variant="ghost"
                                        onClick={onClearQueuedAssignQuizzes}
                                        className="text-slate-400 hover:text-white text-xs"
                                    >
                                        Limpiar
                                    </Button>
                                )}
                                <Button
                                    type="button"
                                    size="sm"
                                    disabled={queuedAssignQuizzes.length === 0}
                                    onClick={onConfirmQueuedAssignments}
                                    className="bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs px-4 gap-1.5"
                                >
                                    <UserPlus className="w-3.5 h-3.5" />
                                    Asignar ({queuedAssignQuizzes.length}) →
                                </Button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            {/* Floating dock for Class Assistant selection mode (Teacher / Admin) */}
            <AnimatePresence>
                {(isTeacher || isAdmin) &&
                    !isExamBuilderMode &&
                    !isCustomizeMode &&
                    !isAssignMode &&
                    (isClassBuilderMode || selectedClassNodes.length > 0 || selectedClassQuizzes.length > 0) && (
                        <div className="fixed bottom-4 inset-x-0 z-40 flex justify-center px-3 pointer-events-none">
                            <motion.div
                                initial={{ opacity: 0, y: 24 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: 24 }}
                                className="pointer-events-auto w-full max-w-3xl bg-slate-950/95 border border-indigo-400/55 rounded-2xl shadow-[0_12px_40px_rgba(0,0,0,0.7)] backdrop-blur-xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                            >
                                <div className="min-w-0 flex-1 space-y-1.5">
                                    <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-indigo-300">
                                        <GraduationCap className="w-4 h-4 shrink-0" />
                                        <span>
                                            {selectedClassNodes.length === 0 && selectedClassQuizzes.length === 0
                                                ? "Toca nodos completos en el mapa o entra a un nodo para añadir temas específicos"
                                                : `${selectedClassNodes.length} nodo(s) · ${selectedClassQuizzes.length} tema(s) específico(s)`}
                                        </span>
                                    </div>
                                    {(selectedClassNodes.length > 0 || selectedClassQuizzes.length > 0) && (
                                        <div className="flex flex-wrap gap-1.5 max-h-20 overflow-y-auto">
                                            {selectedClassNodes.map((n) => (
                                                <span
                                                    key={`cn-${n.nodeId}`}
                                                    className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-indigo-500/25 border border-indigo-400/45 text-indigo-100"
                                                >
                                                    <span className="text-[9px] uppercase text-indigo-300 font-bold">Nodo:</span>
                                                    <span className="truncate max-w-[140px]">{n.label}</span>
                                                    <button
                                                        type="button"
                                                        onClick={() => onToggleClassNode?.(n.nodeId, n.label)}
                                                        className="hover:text-white"
                                                    >
                                                        <X className="w-2.5 h-2.5" />
                                                    </button>
                                                </span>
                                            ))}
                                            {selectedClassQuizzes.map((q) => (
                                                <span
                                                    key={`cq-${q.id}`}
                                                    className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-cyan-500/20 border border-cyan-400/40 text-cyan-100"
                                                >
                                                    <span className="text-[9px] uppercase text-cyan-300 font-bold">Tema:</span>
                                                    <span className="truncate max-w-[150px]">{q.title}</span>
                                                    <button
                                                        type="button"
                                                        onClick={() => onRemoveClassQuiz?.(q.id)}
                                                        className="hover:text-white"
                                                    >
                                                        <X className="w-2.5 h-2.5" />
                                                    </button>
                                                </span>
                                            ))}
                                        </div>
                                    )}
                                </div>
                                <div className="flex items-center gap-2 shrink-0 justify-end">
                                    {(selectedClassNodes.length > 0 || selectedClassQuizzes.length > 0) && (
                                        <Button
                                            type="button"
                                            size="sm"
                                            variant="ghost"
                                            onClick={onClearClassSelection}
                                            className="text-slate-400 hover:text-white text-xs"
                                        >
                                            Limpiar
                                        </Button>
                                    )}
                                    <Button
                                        type="button"
                                        size="sm"
                                        disabled={selectedClassNodes.length === 0 && selectedClassQuizzes.length === 0}
                                        onClick={onLaunchClassAssistant}
                                        className="bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold text-xs px-4 gap-1.5"
                                    >
                                        <Sparkles className="w-3.5 h-3.5" />
                                        Generar Asistencia de Clase →
                                    </Button>
                                </div>
                            </motion.div>
                        </div>
                    )}
            </AnimatePresence>

            {/* Floating dock for Exam Builder selection mode */}
            <AnimatePresence>
                {isExamBuilderMode && !showExamBuilderDialog && (
                    <div className="fixed bottom-4 inset-x-0 z-40 flex justify-center px-3 pointer-events-none">
                        <motion.div
                            initial={{ opacity: 0, y: 24 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: 24 }}
                            className="pointer-events-auto w-full max-w-2xl bg-slate-950/95 border border-amber-400/50 rounded-2xl shadow-[0_12px_40px_rgba(0,0,0,0.65)] backdrop-blur-xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                            <div className="min-w-0 flex-1 space-y-1">
                                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-extrabold uppercase tracking-wider text-amber-300">
                                    <Layers className="w-4 h-4 shrink-0" />
                                    <span>
                                        {examTargetClassroom
                                            ? `Armando parcial para: ${examTargetClassroom.name}`
                                            : (isTeacher || isAdmin)
                                                ? "Armando Parcial"
                                                : "Simulando Parcial"}
                                    </span>
                                    {examTargetClassroom && onChangeExamClassroom && (
                                        <button
                                            type="button"
                                            onClick={onChangeExamClassroom}
                                            className="text-[11px] normal-case font-bold text-cyan-300 hover:text-cyan-200 underline cursor-pointer"
                                        >
                                            Cambiar grupo
                                        </button>
                                    )}
                                    {examTargetClassroom && onBackToExamClassroom && (
                                        <button
                                            type="button"
                                            onClick={onBackToExamClassroom}
                                            className="text-[11px] normal-case font-semibold text-slate-400 hover:text-white inline-flex items-center gap-0.5 cursor-pointer"
                                        >
                                            <ArrowLeft className="w-3 h-3" /> Volver al grupo
                                        </button>
                                    )}
                                    {examTargetClassroom && Array.isArray(mapOverlay?.hiddenNodeIds) && mapOverlay.hiddenNodeIds.length > 0 && (
                                        <span className="text-[10px] normal-case font-semibold px-2 py-0.5 rounded-full bg-teal-500/15 border border-teal-400/35 text-teal-200">
                                            Mapa activo del grupo
                                        </span>
                                    )}
                                </div>
                                {selectedExamTopics.length === 0 && (
                                    <p className="text-[11px] text-slate-300">
                                        Toca un nodo en el mapa para elegir cuestionarios específicos o incluir todo el tema.
                                    </p>
                                )}
                                {selectedExamTopics.length > 0 && (
                                    <div className="text-[10.5px] font-semibold text-slate-300">
                                        {(() => {
                                            const nCount = selectedExamTopics.filter((t) => t.kind === 'node').length;
                                            const qCount = selectedExamTopics.filter((t) => t.kind === 'quiz').length;
                                            const parts: string[] = [];
                                            if (nCount > 0) parts.push(`${nCount} tema${nCount === 1 ? '' : 's'} completo${nCount === 1 ? '' : 's'}`);
                                            if (qCount > 0) parts.push(`${qCount} cuestionario${qCount === 1 ? '' : 's'}`);
                                            return parts.join(' · ');
                                        })()}
                                    </div>
                                )}
                                {selectedExamTopics.length > 0 && (
                                    <div className="flex flex-wrap gap-1.5 max-h-16 overflow-y-auto">
                                        {selectedExamTopics.map((t) => {
                                            const isQuiz = t.kind === 'quiz';
                                            return (
                                                <span
                                                    key={t.nodeId}
                                                    className={cn(
                                                        "inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full border",
                                                        isQuiz
                                                            ? "bg-violet-500/20 border-violet-400/45 text-violet-100"
                                                            : "bg-amber-500/15 border-amber-400/45 text-amber-100"
                                                    )}
                                                    title={isQuiz && t.nodeLabel ? `${t.label} (${t.nodeLabel})` : t.label}
                                                >
                                                    <span className={cn("text-[8.5px] font-black uppercase", isQuiz ? "text-violet-300" : "text-amber-300")}>
                                                        {isQuiz ? "QUIZ:" : "TEMA:"}
                                                    </span>
                                                    <span className="truncate max-w-[140px]">{t.label}</span>
                                                    <button
                                                        type="button"
                                                        onClick={() => removeExamTopicByKey(t.nodeId)}
                                                        className="hover:text-white cursor-pointer"
                                                    >
                                                        <X className="w-2.5 h-2.5" />
                                                    </button>
                                                </span>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                            <div className="flex items-center gap-2 shrink-0 justify-end">
                                {selectedExamTopics.length > 0 && (
                                    <Button
                                        type="button"
                                        size="sm"
                                        variant="ghost"
                                        onClick={clearExamSelectionAll}
                                        className="text-slate-400 hover:text-white text-xs"
                                    >
                                        Limpiar
                                    </Button>
                                )}
                                <Button
                                    type="button"
                                    size="sm"
                                    disabled={selectedExamTopics.length === 0}
                                    onClick={() => setShowExamBuilderDialog(true)}
                                    className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs px-4"
                                >
                                    {examTargetClassroom
                                        ? `Configurar Parcial (${selectedExamTopics.length}) →`
                                        : (isTeacher || isAdmin)
                                            ? `Configurar Parcial (${selectedExamTopics.length})`
                                            : `Simular Parcial (${selectedExamTopics.length})`}
                                </Button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            <MapExamBuilderDialog
                isOpen={showExamBuilderDialog}
                onClose={() => setShowExamBuilderDialog(false)}
                categoryId={categoryId}
                categoryTitle={title}
                selectedTopics={selectedExamTopics}
                onRemoveTopic={removeExamTopicByKey}
                onClearSelection={() => {
                    clearExamSelectionAll();
                }}
                onExamCreated={() => {
                    setIsExamBuilderMode(false);
                }}
                canUseAi={Boolean(session?.canCreateAiQuizzes)}
                credits={Number((session as any)?.hintCredits ?? 0)}
                userId={session?.userId}
                userRole={(session as any)?.role}
                targetClassroom={examTargetClassroom}
                availableClassrooms={teacherClassroomsForExam}
                onExamAssignedToClassroom={onExamAssignedToClassroom}
            />

            {!isTeacher && (
                <ErrorNotebookDialog
                    isOpen={showMapErrorNotebook}
                    onClose={() => setShowMapErrorNotebook(false)}
                    initialCategoryId={categoryId}
                    categoryName={title}
                />
            )}
            
            {isAdmin && configNode && (
                <NodeConfigDialog
                    key={configNode.id}
                    node={configNode}
                    categoryId={categoryId}
                    mapping={nodeMappings?.find(m => m.nodeId === configNode.id)}
                    allQuizzes={allQuizzesForAdmin?.length > 0 ? allQuizzesForAdmin : allQuizzes}
                    subcategories={subcategories}
                    onClose={() => setConfigNode(null)}
                    onSave={(data) => upsertMappingMutation.mutate(data)}
                    isLoading={upsertMappingMutation.isPending}
                />
            )}
        </TooltipProvider>
    );
});

function NodeConfigDialog({
    node,
    categoryId,
    mapping,
    allQuizzes,
    subcategories,
    onClose,
    onSave,
    isLoading
}: {
    node: ArithmeticNode,
    categoryId: number,
    mapping?: any,
    allQuizzes: any[],
    subcategories: any[],
    onClose: () => void,
    onSave: (data: any) => void,
    isLoading: boolean
}) {
    const [overrideLabel, setOverrideLabel] = useState(mapping?.overrideLabel || node.label);
    const [isSpecial, setIsSpecial] = useState<boolean>(mapping?.isSpecial ?? false);
    const [subId, setSubId] = useState(() => {
        if (mapping?.subcategoryId != null) return mapping.subcategoryId.toString();
        return node.subcategoryId?.toString() || "";
    });
    const [subSearch, setSubSearch] = useState("");
    const [quizSearch, setQuizSearch] = useState("");
    const [additionalSubs, setAdditionalSubs] = useState<number[]>(
        (mapping?.additionalSubcategories && mapping.additionalSubcategories.length > 0)
            ? mapping.additionalSubcategories
            : (node.additionalSubcategories || [])
    );
    const [additionalQuizzes, setAdditionalQuizzes] = useState<number[]>(
        (mapping?.additionalQuizzes && mapping.additionalQuizzes.length > 0)
            ? mapping.additionalQuizzes
            : (node.additionalQuizzes || [])
    );
    const { toast } = useToast();

    const filteredQuizzes = useMemo(() => {
        const search = quizSearch.trim().toLowerCase();
        if (!search) return [];
        
        const source = Array.isArray(allQuizzes) ? allQuizzes : [];
        
        return source.filter(q => {
            if (!q) return false;
            const title = (q.title || "").toLowerCase();
            const idStr = (q.id || "").toString();
            
            const categoryName = (q.category?.name || q.categoryName || "").toLowerCase();
            const matches = title.includes(search) || idStr.includes(search) || categoryName.includes(search);
            const alreadyAdded = (additionalQuizzes || []).some((qid: any) => Number(qid) === Number(q.id));
            
            return matches && !alreadyAdded;
        }).slice(0, 15);
    }, [quizSearch, allQuizzes, additionalQuizzes]);

    const filteredSubs = useMemo(() => {
        if (!subSearch.trim()) return [];
        const lowerSearch = subSearch.toLowerCase();
        return subcategories.filter(s =>
            (s.name.toLowerCase().includes(lowerSearch) || s.id.toString() === subSearch) &&
            !additionalSubs.some((sid: any) => Number(sid) === Number(s.id)) &&
            s.id.toString() !== subId
        ).slice(0, 10);
    }, [subSearch, subcategories, additionalSubs, subId]);

    const handleSave = () => {
        onSave({
            mapId: categoryId,
            nodeId: node.id,
            subcategoryId: subId ? parseInt(subId) : null,
            additionalSubcategories: additionalSubs,
            additionalQuizzes: additionalQuizzes,
            overrideLabel: overrideLabel,
            isSpecial: isSpecial
        });
    };

    return (
        <Dialog open={!!node} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-[600px] w-[95vw] h-[85vh] bg-slate-900 border-slate-700 text-white flex flex-col p-0 overflow-hidden">
                <DialogHeader className="px-6 pt-6 pb-4 shrink-0 border-b border-white/5">
                    <DialogTitle className="text-xl font-bold flex items-center gap-2">
                        <Settings className="w-6 h-6 text-blue-400 animate-spin-slow" />
                        Configurar Nodo: {overrideLabel || node.label}
                    </DialogTitle>
                    <DialogDescription className="text-slate-400">
                        Gestiona qué contenido y apariencia tiene este nodo.
                    </DialogDescription>
                </DialogHeader>

                <ScrollArea className="flex-1 px-6">
                    <div className="space-y-8 py-4 pb-12">
                        {/* Configuración de Nodo Especial (Estrella) */}
                        <div className="flex items-center justify-between bg-rose-500/10 p-4 rounded-2xl border border-rose-500/20">
                            <div className="space-y-1 pr-4">
                                <Label className="text-rose-300 font-black uppercase text-[10px] tracking-widest flex items-center gap-2">
                                    <Star className="w-3.5 h-3.5 text-rose-400 fill-rose-400/30" />
                                    Nodo Especial (Estrella / Importancia Mayor)
                                </Label>
                                <p className="text-[11px] text-slate-400 leading-tight">
                                    Destaca este nodo con resplandor especial rosado e ícono de estrella en el mapa.
                                </p>
                            </div>
                            <Switch
                                checked={isSpecial}
                                onCheckedChange={setIsSpecial}
                                className="data-[state=checked]:bg-rose-500 data-[state=unchecked]:bg-slate-950 hover:data-[state=unchecked]:bg-slate-800 border-2 border-slate-700 transition-colors"
                            />
                        </div>

                        {/* Edición de Nombre del Nodo */}
                        <div className="space-y-3 bg-blue-500/5 p-4 rounded-2xl border border-blue-500/20">
                            <Label className="text-blue-400 font-black uppercase text-[10px] tracking-widest flex items-center gap-2">
                                <Box className="w-3 h-3" />
                                Nombre del Nodo en el Mapa
                            </Label>
                            <Input
                                value={overrideLabel}
                                onChange={(e) => setOverrideLabel(e.target.value)}
                                placeholder="Nombre personalizado para este nodo..."
                                className="bg-slate-950 border-slate-800 focus:ring-blue-500/50 text-blue-100 font-bold"
                            />
                            <p className="text-[10px] text-slate-500 italic">Este nombre reemplazará al original ("{node.label}") en el mapa.</p>
                        </div>
                        {/* Subcategoría Principal */}
                        <div className="space-y-3 bg-slate-800/30 p-4 rounded-2xl border border-white/5">
                            <Label className="text-blue-300 font-black uppercase text-[10px] tracking-widest flex items-center gap-2">
                                <div className="w-1.5 h-1.5 rounded-full bg-blue-500 shadow-[0_0_5px_rgba(59,130,246,0.5)]" />
                                Subcategoría Principal (ID o Nombre)
                            </Label>
                            <div className="relative">
                                <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                                <Input
                                    value={subId}
                                    onChange={(e) => setSubId(e.target.value)}
                                    placeholder="ID de la subcategoría..."
                                    className="bg-slate-950 border-slate-800 pl-10 focus:ring-blue-500/50"
                                />
                                {subId && (
                                    <div className="absolute right-2 top-1/2 -translate-y-1/2 px-3 py-1 rounded-lg bg-blue-500/10 border border-blue-500/20 text-blue-300 text-[10px] font-medium max-w-[200px] truncate">
                                        {subcategories.find(s => s.id.toString() === subId)?.name || 'ID no encontrado'}
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Subcategorías Adicionales */}
                        <div className="space-y-4 bg-slate-800/30 p-4 rounded-2xl border border-white/5">
                            <Label className="text-purple-300 font-black uppercase text-[10px] tracking-widest flex items-center gap-2">
                                <div className="w-1.5 h-1.5 rounded-full bg-purple-500 shadow-[0_0_5px_rgba(168,85,247,0.5)]" />
                                Subcategorías Adicionales
                            </Label>
                            <div className="relative">
                                <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                                <Input
                                    placeholder="Busca subcategoría por nombre o ID..."
                                    value={subSearch}
                                    onChange={(e) => setSubSearch(e.target.value)}
                                    className="bg-slate-950 border-slate-800 pl-10 focus:ring-purple-500/50"
                                />
                            </div>

                            {subSearch && (
                                <motion.div
                                    initial={{ opacity: 0, y: -5 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    className="bg-slate-950 border border-slate-800 rounded-xl p-1 max-h-40 overflow-y-auto shadow-2xl"
                                >
                                    {filteredSubs.length > 0 ? (
                                        filteredSubs.map(s => (
                                            <div
                                                key={s.id}
                                                className="flex items-center justify-between p-2 hover:bg-slate-900 rounded-lg cursor-pointer transition-colors group"
                                                onClick={() => {
                                                    setAdditionalSubs([...additionalSubs, s.id]);
                                                    setSubSearch("");
                                                }}
                                            >
                                                <div className="flex flex-col">
                                                    <span className="text-xs font-bold text-slate-200 group-hover:text-purple-400 transition-colors">{s.name}</span>
                                                    <span className="text-[9px] text-slate-500">ID: {s.id}</span>
                                                </div>
                                                <Plus className="w-3.5 h-3.5 text-purple-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                                            </div>
                                        ))
                                    ) : (
                                        <div className="p-3 text-center text-slate-600 text-xs italic">
                                            No se encontraron subcategorías
                                        </div>
                                    )}
                                </motion.div>
                            )}

                            <div className="flex flex-wrap gap-2">
                                {additionalSubs.length === 0 && <p className="text-[10px] text-slate-500 italic">No hay subcategorías adicionales.</p>}
                                {additionalSubs.map(id => {
                                    const sub = subcategories.find(s => Number(s.id) === Number(id));
                                    return (
                                        <Badge key={id} variant="secondary" className="bg-purple-500/10 hover:bg-purple-500/20 border-purple-500/30 text-purple-200 flex items-center gap-2 px-3 py-1.5 group transition-all">
                                            <div className="flex flex-col items-start leading-none">
                                                <span className="text-[9px] text-purple-400/70 font-mono font-bold">ID: {id}</span>
                                                <span className="text-xs font-semibold">{sub?.name || 'Cargando...'}</span>
                                            </div>
                                            <X className="w-3.5 h-3.5 cursor-pointer text-purple-500/50 group-hover:text-red-400 transition-colors" onClick={() => setAdditionalSubs(additionalSubs.filter(s => Number(s) !== Number(id)))} />
                                        </Badge>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Invitados (Quizzes Específicos) */}
                        <div className="space-y-4 bg-slate-800/30 p-4 rounded-2xl border border-white/5">
                            <div className="flex items-center justify-between">
                                <Label className="text-pink-300 font-black uppercase text-[10px] tracking-widest flex items-center gap-2">
                                    <div className="w-1.5 h-1.5 rounded-full bg-pink-500 shadow-[0_0_5px_rgba(236,72,153,0.5)]" />
                                    Cuestionarios Invitados
                                </Label>
                                <span className="text-[10px] text-slate-500 bg-slate-900 px-2 py-0.5 rounded-full border border-white/5">
                                    {allQuizzes?.length || 0} disponibles
                                </span>
                            </div>
                            
                            <div className="relative">
                                <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                                <Input
                                    placeholder="Nombre, ID o Materia (ej: Álgebra)..."
                                    value={quizSearch}
                                    onChange={(e) => setQuizSearch(e.target.value)}
                                    className="bg-slate-950 border-slate-800 pl-10 focus:ring-pink-500/50"
                                />
                            </div>

                            {quizSearch && (
                                <motion.div
                                    initial={{ opacity: 0, y: -5 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    className="bg-slate-950 border border-slate-800 rounded-xl p-1 max-h-48 overflow-y-auto shadow-2xl"
                                >
                                    {filteredQuizzes.length > 0 ? (
                                        filteredQuizzes.map(q => (
                                            <div
                                                key={q.id}
                                                className="flex items-center justify-between p-2.5 hover:bg-slate-900 rounded-lg cursor-pointer group"
                                                onClick={() => {
                                                    setAdditionalQuizzes([...additionalQuizzes, q.id]);
                                                    setQuizSearch("");
                                                }}
                                            >
                                                <div className="flex flex-col">
                                                    <span className="text-xs font-bold text-slate-200 group-hover:text-pink-400 transition-colors">{q.title}</span>
                                                    <div className="flex gap-2 items-center text-[10px] text-slate-500 mt-0.5">
                                                        <span className="bg-slate-800 px-1.5 rounded">ID: {q.id}</span>
                                                        <span className="text-slate-400 font-bold uppercase">{q.category?.name || q.categoryName || 'Materia'}</span>
                                                    </div>
                                                </div>
                                                <Plus className="w-3.5 h-3.5 text-pink-400 opacity-0 group-hover:opacity-100" />
                                            </div>
                                        ))
                                    ) : (
                                        <div className="p-4 text-center text-slate-600 text-xs italic">
                                            No se encontraron resultados
                                        </div>
                                    )}
                                </motion.div>
                            )}

                            <div className="flex flex-wrap gap-2">
                                {additionalQuizzes.length === 0 && <p className="text-[10px] text-slate-500 italic">No hay cuestionarios invitados.</p>}
                                {additionalQuizzes.map(id => {
                                    const q = allQuizzes.find(aq => Number(aq.id) === Number(id));
                                    return (
                                        <Badge key={id} variant="outline" className="border-pink-500/30 bg-pink-500/5 text-pink-300 flex items-center gap-2 px-2 py-1 group transition-all">
                                            <div className="flex flex-col items-start leading-none">
                                                <span className="text-[9px] text-pink-500/50 font-mono">ID: {id}</span>
                                                <span className="text-xs truncate max-w-[120px]">{q?.title || `Quiz #${id}`}</span>
                                            </div>
                                            <X className="w-3 h-3 cursor-pointer text-pink-700 group-hover:text-red-400" onClick={() => setAdditionalQuizzes(additionalQuizzes.filter(qid => Number(qid) !== Number(id)))} />
                                        </Badge>
                                    );
                                })}
                            </div>
                        </div>
                    </div>
                </ScrollArea>

                <DialogFooter className="px-6 py-4 bg-slate-950/50 border-t border-white/5 flex items-center justify-between shrink-0">
                    <Button variant="ghost" onClick={onClose} className="text-slate-400 hover:text-white hover:bg-white/5">
                        Cancelar
                    </Button>
                    <Button
                        onClick={handleSave}
                        className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold px-8 shadow-[0_0_20px_rgba(37,99,235,0.3)] border-0"
                        disabled={isLoading}
                    >
                        {isLoading ? (
                            <div className="flex items-center gap-2">
                                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                Guardando...
                            </div>
                        ) : 'Aplicar Vínculos'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
