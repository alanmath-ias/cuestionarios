import { Button } from '@/components/ui/button';
import {
    BrainCircuit,
    Check,
    AlertCircle,
    GraduationCap,
    Layers,
    Star,
    Sparkles,
    ArrowRight,
    ArrowLeft,
    Eye,
    BookOpen,
} from 'lucide-react';
import { UsernameSetupDialog } from '@/components/dialogs/UsernameSetupDialog';
import { useLocation } from 'wouter';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useState, useEffect, useMemo, useRef } from 'react';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';
import { Category } from '@shared/schema';
import { hasActiveSubscription } from '@shared/subscription-utils';
import {
    GRADE_BUNDLES,
    getCategoryGradeRangeLabel,
    formatStarDisplayName,
} from '@shared/subject-grades';
import { cn } from '@/lib/utils';

interface User {
    id: number;
    name: string;
    username: string;
    subscriptionStatus: string;
    subscriptionEndDate?: string | null;
    role: string;
}

const PRIMARIA_GRADES = [
    { id: '1', label: '1°', name: 'Primero' },
    { id: '2', label: '2°', name: 'Segundo' },
    { id: '3', label: '3°', name: 'Tercero' },
    { id: '4', label: '4°', name: 'Cuarto' },
    { id: '5', label: '5°', name: 'Quinto' },
] as const;

const BACHILLERATO_GRADES = [
    { id: '6', label: '6°', name: 'Sexto' },
    { id: '7', label: '7°', name: 'Séptimo' },
    { id: '8', label: '8°', name: 'Octavo' },
    { id: '9', label: '9°', name: 'Noveno' },
    { id: '10', label: '10°', name: 'Décimo' },
    { id: '11', label: '11°', name: 'Undécimo' },
] as const;

const ALL_GRADE_META = [...PRIMARIA_GRADES, ...BACHILLERATO_GRADES];

// Clasificación visual para el filtro de áreas (sin ocultar ninguna opción en "Todas")
const SCHOOL_CATEGORY_IDS = new Set([1, 2, 3, 10, 16, 19, 22]);
const UNIVERSITY_CATEGORY_IDS = new Set([4, 5, 6, 10, 16, 17, 18, 23, 24, 25]);

const LEGACY_COLOR_MAP: Record<string, string> = {
    verde: 'bg-emerald-500',
    azul: 'bg-blue-500',
    púrpura: 'bg-purple-500',
    purpura: 'bg-purple-500',
    morado: 'bg-purple-500',
    rojo: 'bg-rose-500',
    amarillo: 'bg-amber-400',
    naranja: 'bg-orange-500',
    gris: 'bg-slate-400',
    negro: 'bg-slate-300',
    rosa: 'bg-pink-500',
    cian: 'bg-cyan-500',
};

function resolveCategoryDotClass(colorClass?: string | null): string {
    const raw = (colorClass || '').trim();
    if (!raw) return 'bg-blue-500';
    if (raw.startsWith('bg-')) return raw;
    return LEGACY_COLOR_MAP[raw.toLowerCase()] || 'bg-blue-500';
}

export default function WelcomePage() {
    const [_, setLocation] = useLocation();
    const { toast } = useToast();

    const isPreviewMode =
        typeof window !== 'undefined' &&
        new URLSearchParams(window.location.search).get('preview') === '1';

    const [previewPlan, setPreviewPlan] = useState<'free' | 'premium'>('free');
    const [previewRole, setPreviewRole] = useState<'student' | 'teacher'>('student');
    const [selectedGrade, setSelectedGrade] = useState<string | null>(null);
    const [selectedCategories, setSelectedCategories] = useState<number[]>([]);
    const [studyLevel, setStudyLevel] = useState<'primaria' | 'bachillerato' | 'universidad' | null>(null);
    const [areaFilter, setAreaFilter] = useState<'all' | 'school' | 'university'>('all');

    // Lazy initialization for auto-assigning state to prevent flash
    const [isAutoAssigning, setIsAutoAssigning] = useState(() => {
        if (isPreviewMode) return false;
        const pendingCategory = localStorage.getItem('pendingCategoryAssign');
        const publicQuizResults = sessionStorage.getItem('publicQuizResults');
        const pendingSchool = localStorage.getItem('pendingSchoolJoinCode');
        const pendingClass = localStorage.getItem('pendingJoinCode');
        return !!(pendingCategory || publicQuizResults || pendingSchool || pendingClass);
    });

    const { data: user, isError, isFetching: isFetchingUser } = useQuery<User>({
        queryKey: ['/api/user'],
        retry: 2,
    });

    // If session is invalid (401), redirect to auth to prevent hang
    useEffect(() => {
        if (isError && !isFetchingUser && !isPreviewMode) {
            setLocation('/auth');
        }
    }, [isError, isFetchingUser, isPreviewMode, setLocation]);

    // Redirect parents if they land here (except in admin preview mode)
    useEffect(() => {
        if (!isPreviewMode && user && user.role === 'parent') {
            setLocation('/parent-dashboard');
        }
    }, [user, isPreviewMode, setLocation]);

    const { data: categories } = useQuery<Category[]>({
        queryKey: ['/api/categories'],
    });

    const isTeacherMode = isPreviewMode ? previewRole === 'teacher' : user?.role === 'teacher';
    const isFreeUser = isTeacherMode ? true : isPreviewMode ? previewPlan === 'free' : !hasActiveSubscription(user);

    const { data: teacherDashData, isLoading: loadingTeacherDash } = useQuery<any>({
        queryKey: ['/api/teacher/dashboard'],
        enabled: !isPreviewMode && user?.role === 'teacher',
        staleTime: 0,
    });

    // Redirect teachers who do NOT need initial grade/subject onboarding directly to /teacher
    useEffect(() => {
        if (isPreviewMode || !user || user.role !== 'teacher') return;
        if (user.username.startsWith('google_')) return;
        if (localStorage.getItem('pendingSchoolJoinCode')) return;
        if (loadingTeacherDash || !teacherDashData) return;
        if (!teacherDashData?.profile?.needsCategoryOnboarding) {
            setLocation('/teacher');
        }
    }, [isPreviewMode, user, teacherDashData, loadingTeacherDash, setLocation]);

    // Handle auto-assignment from public quiz (disabled in preview mode)
    const autoSetupStartedRef = useRef(false);
    useEffect(() => {
        if (isPreviewMode) return;
        if (autoSetupStartedRef.current) return;

        const pendingCategory = localStorage.getItem('pendingCategoryAssign');
        const publicQuizResults = sessionStorage.getItem('publicQuizResults');

        const processAutoSetup = async () => {
            if (!user) return;
            if (user.role === 'parent') return;

            // Wait until user sets their real username (if they are a Google user)
            if (user.username.startsWith('google_')) return;

            autoSetupStartedRef.current = true;

            // 0. Check pending school invite (teachers) or classroom invite (students)
            const pendingSchoolCode = localStorage.getItem('pendingSchoolJoinCode');
            if (pendingSchoolCode) {
                let linked = false;
                try {
                    await apiRequest('POST', '/api/teacher/join-school', { code: pendingSchoolCode });
                    linked = true;
                    await Promise.all([
                        queryClient.invalidateQueries({ queryKey: ['/api/user'] }),
                        queryClient.invalidateQueries({ queryKey: ['/api/auth/me'] }),
                        queryClient.invalidateQueries({ queryKey: ['/api/teacher/dashboard'] }),
                    ]);
                    toast({
                        title: "¡Vinculado al colegio!",
                        description: "Tu cuenta docente quedó conectada correctamente.",
                    });
                } catch (e: any) {
                    toast({
                        title: "Aviso sobre invitación docente",
                        description: e?.message || "No se pudo completar la vinculación automática.",
                        variant: "destructive",
                    });
                } finally {
                    localStorage.removeItem('pendingSchoolJoinCode');
                }
                if (linked || user.role === 'teacher') {
                    setLocation('/teacher');
                } else {
                    setIsAutoAssigning(false);
                }
                return;
            }

            if (user.role === 'teacher') {
                // Teacher onboarding is handled via needsCategoryOnboarding; clear any stale student keys and stop spinner
                localStorage.removeItem('pendingCategoryAssign');
                sessionStorage.removeItem('publicQuizResults');
                localStorage.removeItem('pendingJoinCode');
                setIsAutoAssigning(false);
                return;
            }

            const pendingJoinCode = localStorage.getItem('pendingJoinCode');
            if (pendingJoinCode) {
                try {
                    const res = await apiRequest('POST', '/api/student/join-classroom', { code: pendingJoinCode });
                    const data = await res.json();
                    await Promise.all([
                        queryClient.invalidateQueries({ queryKey: ['/api/user'] }),
                        queryClient.invalidateQueries({ queryKey: ['/api/auth/me'] }),
                        queryClient.invalidateQueries({ queryKey: ['/api/user/categories'] }),
                    ]);
                    toast({
                        title: data?.status === 'pending' ? "Solicitud enviada" : "¡Te uniste a tu clase!",
                        description: data?.status === 'pending'
                            ? "Tu profesor debe aprobar tu ingreso."
                            : `Bienvenido a ${data?.classroomName || data?.classroom?.name || "tu grupo"}.`,
                    });
                } catch (e: any) {
                    toast({
                        title: "No se pudo unir a la clase",
                        description: e?.message || "Puedes intentarlo desde tu panel con el código.",
                        variant: "destructive",
                    });
                } finally {
                    localStorage.removeItem('pendingJoinCode');
                }
                setLocation('/dashboard');
                return;
            }

            if (publicQuizResults || pendingCategory) {
                setIsAutoAssigning(true);
            }

            const startTime = Date.now();
            let categoryAssigned = false;

            // 1. Import Progress (if available)
            if (publicQuizResults) {
                try {
                    const results = JSON.parse(publicQuizResults);
                    let targetCategoryId = pendingCategory ? parseInt(pendingCategory) : null;

                    await apiRequest('POST', '/api/user/import-progress', {
                        quizId: results.quizId,
                        score: results.score,
                        totalQuestions: results.totalQuestionsCount,
                        answers: results.answers,
                        timeSpent: results.timeSpent
                    });

                    const DIAGNOSTIC_QUIZ_CATEGORY_ID: Record<number, number> = {
                        278: 1,  // Aritmética
                        279: 2,  // Álgebra
                        280: 3,  // Trigonometría
                        281: 4,  // Cálculo Diferencial
                        282: 6,  // Ec. Diferenciales
                        283: 5,  // Cálculo Integral
                        285: 19, // Estadística
                        286: 10, // Física Mecánica
                    };

                    if (!targetCategoryId && results.quizId) {
                        const mappedCategoryId = DIAGNOSTIC_QUIZ_CATEGORY_ID[results.quizId];
                        if (mappedCategoryId && categories?.some(c => c.id === mappedCategoryId)) {
                            targetCategoryId = mappedCategoryId;
                        }

                        if (!targetCategoryId) {
                            try {
                                const quizRes = await apiRequest('GET', `/api/quizzes/${results.quizId}`);
                                const quizData = await quizRes.json();
                                if (quizData && quizData.categoryId) {
                                    targetCategoryId = quizData.categoryId;
                                }
                            } catch (e) {
                                console.error("Could not fetch quiz details for category fallback", e);
                            }
                        }
                    }

                    if (targetCategoryId) {
                        try {
                            await apiRequest('POST', '/api/user/categories', { categoryIds: [targetCategoryId] });
                            categoryAssigned = true;
                        } catch (e) {
                            console.error("Failed to auto-assign category from fallback", e);
                        }
                    }

                    if (results.aiDiagnosis) {
                        const recPayload = {
                            diagnosis: results.aiDiagnosis,
                            categoryId: targetCategoryId,
                            timestamp: Date.now()
                        };
                        localStorage.setItem('pendingRecommendations', JSON.stringify(recPayload));
                        try {
                            await apiRequest('PATCH', '/api/user', {
                                tourStatus: { pendingRecommendations: recPayload }
                            });
                        } catch (e) {
                            console.error("Failed to persist pendingRecommendations in DB", e);
                        }
                    }

                    sessionStorage.removeItem('publicQuizResults');
                    localStorage.removeItem('pendingCategoryAssign');
                } catch (err) {
                    console.error("Failed to import progress", err);
                }
            }

            if (pendingCategory && !categoryAssigned) {
                try {
                    const categoryId = parseInt(pendingCategory);
                    await apiRequest('POST', '/api/user/categories', { categoryIds: [categoryId] });
                    localStorage.removeItem('pendingCategoryAssign');
                    categoryAssigned = true;
                } catch (err) {
                    console.error("Auto-assign failed", err);
                }
            }

            const elapsedTime = Date.now() - startTime;
            const remainingTime = Math.max(0, 1000 - elapsedTime);

            if (categoryAssigned) {
                toast({
                    title: "¡Todo listo!",
                    description: "Hemos guardado tu progreso y asignado tu materia.",
                    className: "bg-green-600 text-white border-none duration-5000"
                });
                setTimeout(() => setLocation('/'), remainingTime);
            } else {
                setIsAutoAssigning(false);
            }
        };

        const pendingSchool = localStorage.getItem('pendingSchoolJoinCode');
        const pendingClass = localStorage.getItem('pendingJoinCode');
        if (user && (pendingCategory || publicQuizResults || pendingSchool || pendingClass)) {
            if (publicQuizResults && !categories) return;
            processAutoSetup();
        }
    }, [user, categories, isPreviewMode, setLocation, toast]);

    const availableCategories = useMemo(
        () =>
            (categories || []).filter(
                (c) =>
                    !c.name.toLowerCase().includes('test') &&
                    !c.name.toLowerCase().includes('lenguaje')
            ),
        [categories]
    );

    const schoolCategories = useMemo(
        () => availableCategories.filter((c) => SCHOOL_CATEGORY_IDS.has(c.id)),
        [availableCategories]
    );

    const universityCategories = useMemo(
        () => availableCategories.filter((c) => UNIVERSITY_CATEGORY_IDS.has(c.id)),
        [availableCategories]
    );

    const filteredCategories = useMemo(() => {
        if (areaFilter === 'school') return schoolCategories;
        if (areaFilter === 'university') return universityCategories;
        return availableCategories;
    }, [areaFilter, availableCategories, schoolCategories, universityCategories]);

    // Preview stars generated from GRADE_BUNDLES[selectedGrade]
    const selectedGradeBundlePreview = useMemo(() => {
        if (!selectedGrade) return [];
        const bundle = GRADE_BUNDLES[selectedGrade] || [];
        return bundle
            .map((item) => {
                const cat = availableCategories.find((c) => c.id === item.categoryId);
                if (!cat) return null;
                return {
                    categoryId: item.categoryId,
                    grade: item.grade,
                    starName: formatStarDisplayName(cat.name, item.grade),
                    colorClass: cat.colorClass,
                };
            })
            .filter(Boolean) as Array<{
            categoryId: number;
            grade: string | null;
            starName: string;
            colorClass: string | null;
        }>;
    }, [selectedGrade, availableCategories]);

    const selectedGradeMeta = useMemo(
        () => ALL_GRADE_META.find((g) => g.id === selectedGrade) || null,
        [selectedGrade]
    );

    const handleSelectGrade = (gradeId: string) => {
        if (selectedGrade === gradeId) {
            setSelectedGrade(null);
            setStudyLevel(null);
            return;
        }
        setSelectedGrade(gradeId);
        setSelectedCategories([]);
        setStudyLevel(Number(gradeId) <= 5 ? 'primaria' : 'bachillerato');
    };

    const handleToggleCategory = (id: number) => {
        setSelectedGrade(null);

        if (isFreeUser) {
            if (selectedCategories.includes(id)) {
                setSelectedCategories([]);
            } else {
                setSelectedCategories([id]);
            }
        } else {
            setSelectedCategories((prev) =>
                prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]
            );
        }

        if (UNIVERSITY_CATEGORY_IDS.has(id) && !SCHOOL_CATEGORY_IDS.has(id)) {
            setStudyLevel('universidad');
        }
    };

    const saveCategoriesMutation = useMutation({
        mutationFn: async () => {
            if (isTeacherMode) {
                const payload = selectedGrade
                    ? { selectedGrade }
                    : { categoryId: selectedCategories[0] };
                await apiRequest('POST', '/api/teacher/onboarding-selection', payload);
                return { isTeacher: true };
            }

            if (selectedGrade) {
                const bundle = GRADE_BUNDLES[selectedGrade] || [];
                const categoryIds: number[] = [];
                const categoryGrades: Record<number, string[]> = {};
                for (const item of bundle) {
                    if (!categoryIds.includes(item.categoryId)) categoryIds.push(item.categoryId);
                    categoryGrades[item.categoryId] = item.grade !== null ? [item.grade] : [];
                }

                await apiRequest('POST', '/api/user/categories', {
                    categoryIds,
                    categoryGrades,
                    selectedGrade,
                });
            } else {
                await apiRequest('POST', '/api/user/categories', {
                    categoryIds: selectedCategories,
                    categoryGrades: {},
                });
            }

            if (studyLevel) {
                try {
                    await apiRequest('PATCH', '/api/user', { tourStatus: { studyLevel } });
                } catch (e) {
                    console.error("Failed to save studyLevel", e);
                }
            }
            return { isTeacher: false };
        },
        onSuccess: async (res) => {
            await Promise.all([
                queryClient.invalidateQueries({ queryKey: ['/api/user'] }),
                queryClient.invalidateQueries({ queryKey: ['/api/auth/me'] }),
                queryClient.invalidateQueries({ queryKey: ['/api/user/categories'] }),
                ...(res?.isTeacher
                    ? [
                          queryClient.invalidateQueries({ queryKey: ['/api/teacher/dashboard'] }),
                          queryClient.invalidateQueries({ queryKey: ['/api/teacher/classrooms'] }),
                      ]
                    : []),
            ]);
            if (res?.isTeacher) {
                toast({
                    title: "¡Cuenta docente activada!",
                    description: "Ya puedes crear tu primer grupo, explorar tu mapa y asignar actividades.",
                });
                setLocation('/teacher');
            } else {
                setLocation('/dashboard');
            }
        },
        onError: (error: any) => {
            toast({
                title: "Límite Alcanzado",
                description: error.message || "Error al guardar materias",
                variant: "destructive"
            });
        }
    });

    const handleConfirm = () => {
        if (!hasSelection) return;

        if (isPreviewMode) {
            if (selectedGrade) {
                const names = selectedGradeBundlePreview.map((s) => s.starName).join(', ');
                toast({
                    title: `Vista previa: Grado ${selectedGrade}° (${selectedGradeMeta?.name || ''})`,
                    description: `Se activarían las estrellas: ${names}. No se modificó tu cuenta.`,
                });
            } else {
                const names = selectedCategories
                    .map((id) => availableCategories.find((c) => c.id === id)?.name)
                    .filter(Boolean)
                    .join(', ');
                toast({
                    title: `Vista previa: ${selectedCategories.length} área(s) seleccionada(s)`,
                    description: `Se activarían: ${names}. No se modificó tu cuenta.`,
                });
            }
            return;
        }

        saveCategoriesMutation.mutate();
    };

    const jumpToUniversity = () => {
        setAreaFilter('university');
        setTimeout(() => {
            document.getElementById('onboarding-areas-panel')?.scrollIntoView({
                behavior: 'smooth',
                block: 'start',
            });
        }, 60);
    };

    const hasSelection = !!selectedGrade || selectedCategories.length > 0;

    if (!isPreviewMode && isAutoAssigning && !user?.username?.startsWith('google_')) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-slate-950 text-white">
                <div className="text-center animate-pulse">
                    <BrainCircuit className="w-12 h-12 mx-auto mb-4 text-purple-500" />
                    <h2 className="text-xl font-bold">Personalizando tu experiencia...</h2>
                    <p className="text-slate-400 text-sm mt-2">Asignando tu materia y guardando resultados...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen w-full flex flex-col items-center justify-center bg-slate-950 px-3 py-5 pb-24 sm:p-6 sm:pb-10 relative overflow-x-hidden">
            {/* Background Glows */}
            <div className="absolute inset-0 pointer-events-none overflow-hidden">
                <div className="absolute top-12 left-6 w-80 h-80 bg-cyan-500/10 rounded-full blur-[110px]" />
                <div className="absolute bottom-12 right-6 w-96 h-96 bg-purple-500/10 rounded-full blur-[110px]" />
            </div>

            {/* Admin Preview Bar */}
            {isPreviewMode && (
                <div className="w-full max-w-6xl mb-3 relative z-20 flex flex-wrap items-center justify-between gap-2 bg-amber-500/10 border border-amber-500/35 rounded-xl px-3.5 py-2.5 backdrop-blur-md">
                    <div className="flex items-center gap-2 text-xs text-amber-200 font-semibold">
                        <Eye className="w-4 h-4 text-amber-400 shrink-0" />
                        <span>Vista previa del registro (no modifica tu cuenta)</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <div className="inline-flex items-center rounded-lg bg-slate-950/70 border border-white/10 p-0.5 text-[11px]">
                            <button
                                type="button"
                                onClick={() => setPreviewRole('student')}
                                className={cn(
                                    "px-2.5 py-1 rounded-md font-bold transition-colors cursor-pointer",
                                    previewRole === 'student'
                                        ? "bg-emerald-600 text-white"
                                        : "text-slate-400 hover:text-white"
                                )}
                            >
                                Estudiante
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setPreviewRole('teacher');
                                    setSelectedCategories((prev) => prev.slice(0, 1));
                                }}
                                className={cn(
                                    "px-2.5 py-1 rounded-md font-bold transition-colors cursor-pointer",
                                    previewRole === 'teacher'
                                        ? "bg-cyan-600 text-white"
                                        : "text-slate-400 hover:text-white"
                                )}
                            >
                                Profesor
                            </button>
                        </div>
                        <div className="inline-flex items-center rounded-lg bg-slate-950/70 border border-white/10 p-0.5 text-[11px]">
                            <button
                                type="button"
                                onClick={() => {
                                    setPreviewPlan('free');
                                    setSelectedCategories((prev) => prev.slice(0, 1));
                                }}
                                className={cn(
                                    "px-2.5 py-1 rounded-md font-bold transition-colors cursor-pointer",
                                    previewPlan === 'free'
                                        ? "bg-blue-600 text-white"
                                        : "text-slate-400 hover:text-white"
                                )}
                            >
                                Plan Gratuito
                            </button>
                            <button
                                type="button"
                                onClick={() => setPreviewPlan('premium')}
                                className={cn(
                                    "px-2.5 py-1 rounded-md font-bold transition-colors cursor-pointer",
                                    previewPlan === 'premium'
                                        ? "bg-purple-600 text-white"
                                        : "text-slate-400 hover:text-white"
                                )}
                            >
                                Premium
                            </button>
                        </div>
                        <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setLocation('/dashboard')}
                            className="h-8 text-xs border-white/15 bg-slate-900/90 text-slate-200 hover:bg-slate-800 hover:text-white"
                        >
                            <ArrowLeft className="w-3.5 h-3.5 mr-1" />
                            Volver al Panel
                        </Button>
                    </div>
                </div>
            )}

            <div className="w-full max-w-6xl bg-slate-900/60 backdrop-blur-xl border border-white/10 rounded-2xl shadow-2xl p-4 sm:p-6 md:p-8 relative z-10 space-y-5 sm:space-y-6">
                {/* Header */}
                <div className="text-center space-y-2">
                    <h1 className="text-2xl sm:text-3xl md:text-4xl font-black text-white tracking-tight">
                        {isTeacherMode ? 'Configura tu Cuenta Docente' : 'Configura tu Aprendizaje'}
                    </h1>
                    <p className="text-xs sm:text-sm md:text-base text-slate-400 max-w-2xl mx-auto">
                        {isTeacherMode ? (
                            <>
                                Elige el <span className="text-cyan-300 font-semibold">grado escolar</span> o el <span className="text-purple-300 font-semibold">área de estudio</span> con la que empezarás a dar clase y asignar actividades.
                            </>
                        ) : (
                            <>
                                Elige tu <span className="text-cyan-300 font-semibold">grado escolar</span> para armar tu ruta automáticamente, o selecciona directamente un <span className="text-purple-300 font-semibold">área de estudio</span>.
                            </>
                        )}
                    </p>

                    {isTeacherMode ? (
                        <div className="inline-flex items-center gap-2 bg-cyan-500/10 border border-cyan-500/30 px-3.5 py-1.5 rounded-full text-[11px] sm:text-xs text-cyan-100 mt-1">
                            <AlertCircle className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                            <span>
                                <strong className="text-cyan-300">Prueba Docente Gratuita (14 días):</strong> elige <strong className="text-white">1 grado escolar o 1 materia</strong> · incluye hasta <strong className="text-white">5 estudiantes y 2 grupos</strong>.
                            </span>
                        </div>
                    ) : isFreeUser ? (
                        <div className="inline-flex items-center gap-2 bg-blue-500/10 border border-blue-500/25 px-3.5 py-1.5 rounded-full text-[11px] sm:text-xs text-blue-200 mt-1">
                            <AlertCircle className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                            <span>
                                <strong className="text-blue-300">Plan Gratuito:</strong> elige <strong className="text-white">1 grado completo</strong> o <strong className="text-white">1 área específica</strong>.
                            </span>
                        </div>
                    ) : null}
                </div>

                {/* Username Setup Dialog (Popup for Google Users) */}
                {!isPreviewMode && (
                    <UsernameSetupDialog
                        isOpen={!!user?.username?.startsWith('google_')}
                        user={user}
                        onSuccess={() => { }}
                    />
                )}

                {/* Two-Path Grid: Grade (Primary / Left) vs Area (Secondary / Right) */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-stretch">
                    {/* CAMINO 1: POR GRADO ESCOLAR */}
                    <section
                        className={cn(
                            "lg:col-span-5 rounded-2xl border p-4 sm:p-5 flex flex-col gap-4 transition-all duration-300",
                            selectedGrade
                                ? "bg-gradient-to-b from-cyan-950/50 to-slate-900/80 border-cyan-400/60 shadow-[0_0_28px_rgba(6,182,212,0.18)]"
                                : "bg-gradient-to-b from-cyan-950/30 to-slate-900/70 border-cyan-500/30 hover:border-cyan-400/50"
                        )}
                    >
                        <div className="space-y-1.5">
                            <div className="flex items-center justify-between gap-2 flex-wrap">
                                <div className="flex items-center gap-2">
                                    <span className="h-6 w-6 rounded-full bg-cyan-500 text-slate-950 text-xs font-black flex items-center justify-center shrink-0">
                                        1
                                    </span>
                                    <h2 className="text-base sm:text-lg font-extrabold text-white flex items-center gap-1.5">
                                        <GraduationCap className="w-4 h-4 text-cyan-400" />
                                        Por Grado Escolar
                                    </h2>
                                </div>
                                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-400/35">
                                    Recomendado
                                </span>
                            </div>
                            <p className="text-xs text-slate-400">
                                Activamos exactamente los mapas y estrellas que ves en tu curso.
                            </p>
                        </div>

                        {/* Primaria */}
                        <div className="space-y-2">
                            <div className="text-[11px] font-bold uppercase tracking-wider text-cyan-300/85 flex items-center justify-between">
                                <span>Primaria</span>
                                <span className="text-slate-500 font-semibold">1° a 5°</span>
                            </div>
                            <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
                                {PRIMARIA_GRADES.map((g) => {
                                    const active = selectedGrade === g.id;
                                    return (
                                        <button
                                            key={g.id}
                                            type="button"
                                            onClick={() => handleSelectGrade(g.id)}
                                            className={cn(
                                                "h-14 sm:h-[60px] rounded-xl border flex flex-col items-center justify-center gap-0.5 transition-all cursor-pointer",
                                                active
                                                    ? "bg-cyan-500 text-slate-950 border-cyan-200 shadow-[0_0_16px_rgba(6,182,212,0.45)] scale-[1.03]"
                                                    : "bg-slate-900/80 text-slate-200 border-white/10 hover:bg-slate-800 hover:border-cyan-400/50"
                                            )}
                                        >
                                            <span className="text-base sm:text-lg font-black leading-none">{g.label}</span>
                                            <span
                                                className={cn(
                                                    "text-[9px] sm:text-[10px] font-semibold truncate max-w-full px-1",
                                                    active ? "text-slate-900/80" : "text-slate-400"
                                                )}
                                            >
                                                {g.name}
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Bachillerato */}
                        <div className="space-y-2">
                            <div className="text-[11px] font-bold uppercase tracking-wider text-blue-300/85 flex items-center justify-between">
                                <span>Bachillerato</span>
                                <span className="text-slate-500 font-semibold">6° a 11°</span>
                            </div>
                            <div className="grid grid-cols-3 sm:grid-cols-6 lg:grid-cols-3 gap-1.5 sm:gap-2">
                                {BACHILLERATO_GRADES.map((g) => {
                                    const active = selectedGrade === g.id;
                                    return (
                                        <button
                                            key={g.id}
                                            type="button"
                                            onClick={() => handleSelectGrade(g.id)}
                                            className={cn(
                                                "h-14 sm:h-[58px] rounded-xl border flex flex-col items-center justify-center gap-0.5 transition-all cursor-pointer",
                                                active
                                                    ? "bg-cyan-500 text-slate-950 border-cyan-200 shadow-[0_0_16px_rgba(6,182,212,0.45)] scale-[1.03]"
                                                    : "bg-slate-900/80 text-slate-200 border-white/10 hover:bg-slate-800 hover:border-cyan-400/50"
                                            )}
                                        >
                                            <span className="text-base sm:text-lg font-black leading-none">{g.label}</span>
                                            <span
                                                className={cn(
                                                    "text-[9.5px] sm:text-[10px] font-semibold truncate max-w-full px-1",
                                                    active ? "text-slate-900/80" : "text-slate-400"
                                                )}
                                            >
                                                {g.name}
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Dynamic preview of stars for the chosen grade */}
                        <div
                            className={cn(
                                "rounded-xl p-3 border transition-all min-h-[78px] flex flex-col justify-center",
                                selectedGrade
                                    ? "bg-slate-950/75 border-cyan-500/40"
                                    : "bg-slate-950/40 border-dashed border-white/15"
                            )}
                        >
                            {selectedGrade && selectedGradeBundlePreview.length > 0 ? (
                                <div className="space-y-2">
                                    <div className="flex items-center justify-between gap-2 text-[11px]">
                                        <span className="font-bold text-cyan-300 flex items-center gap-1">
                                            <Sparkles className="w-3.5 h-3.5" />
                                            Tu ruta de Grado {selectedGrade}° ({selectedGradeMeta?.name}):
                                        </span>
                                    </div>
                                    <div className="flex flex-wrap gap-1.5">
                                        {selectedGradeBundlePreview.map((s) => (
                                            <span
                                                key={`${s.categoryId}-${s.grade ?? 'full'}`}
                                                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-cyan-500/15 text-cyan-100 border border-cyan-400/40"
                                            >
                                                <Star className="w-3 h-3 text-yellow-400 fill-yellow-400 shrink-0" />
                                                {s.starName}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            ) : (
                                <p className="text-[11px] sm:text-xs text-slate-400 text-center">
                                    Selecciona tu grado para ver las <strong className="text-slate-200">estrellas y mapas</strong> que aparecerán en tu panel.
                                </p>
                            )}
                        </div>

                        {/* Bridge to University areas */}
                        <div className="mt-auto pt-1 flex items-center justify-between gap-2 text-[11px] text-slate-400 border-t border-white/5">
                            <span>¿Estás en la universidad o ingeniería?</span>
                            <button
                                type="button"
                                onClick={jumpToUniversity}
                                className="text-purple-300 hover:text-purple-200 font-bold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                            >
                                Ver materias <ArrowRight className="w-3 h-3" />
                            </button>
                        </div>
                    </section>

                    {/* Mobile Divider */}
                    <div className="flex lg:hidden items-center gap-3 -my-1">
                        <div className="flex-1 h-px bg-white/10" />
                        <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400 whitespace-nowrap">
                            o elige por área temática
                        </span>
                        <div className="flex-1 h-px bg-white/10" />
                    </div>

                    {/* CAMINO 2: POR ÁREA O MATERIA */}
                    <section
                        id="onboarding-areas-panel"
                        className={cn(
                            "lg:col-span-7 rounded-2xl border p-4 sm:p-5 flex flex-col gap-3.5 transition-all duration-300 scroll-mt-4",
                            selectedCategories.length > 0 && !selectedGrade
                                ? "bg-slate-900/80 border-purple-400/60 shadow-[0_0_28px_rgba(168,85,247,0.16)]"
                                : "bg-slate-900/55 border-white/10 hover:border-white/20"
                        )}
                    >
                        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
                            <div className="space-y-1">
                                <div className="flex items-center gap-2 flex-wrap">
                                    <span className="h-6 w-6 rounded-full bg-slate-700 text-white text-xs font-black flex items-center justify-center shrink-0">
                                        2
                                    </span>
                                    <h2 className="text-base sm:text-lg font-extrabold text-white flex items-center gap-1.5">
                                        <Layers className="w-4 h-4 text-purple-400" />
                                        Por Área o Materia
                                    </h2>
                                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-500/15 text-purple-300 border border-purple-400/30">
                                        {availableCategories.length} áreas
                                    </span>
                                </div>
                                <p className="text-xs text-slate-400">
                                    Ideal para reforzar un tema puntual, preuniversitario o materias de ingeniería.
                                </p>
                            </div>
                        </div>

                        {/* Clean filter tabs */}
                        <div className="flex flex-wrap gap-1.5">
                            {([
                                { id: 'all', label: `Todas (${availableCategories.length})` },
                                { id: 'school', label: `Escolar (${schoolCategories.length})` },
                                { id: 'university', label: `Universidad e Ing. (${universityCategories.length})` },
                            ] as const).map((tab) => {
                                const active = areaFilter === tab.id;
                                return (
                                    <button
                                        key={tab.id}
                                        type="button"
                                        onClick={() => setAreaFilter(tab.id)}
                                        className={cn(
                                            "px-3 py-1.5 rounded-lg text-[11px] font-bold border transition-all cursor-pointer",
                                            active
                                                ? "bg-purple-600/30 border-purple-400/70 text-white shadow-sm"
                                                : "bg-slate-950/60 border-white/10 text-slate-400 hover:text-slate-200 hover:border-white/25"
                                        )}
                                    >
                                        {tab.label}
                                    </button>
                                );
                            })}
                        </div>

                        {/* Compact 2-column area grid */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[360px] lg:max-h-[410px] overflow-y-auto overscroll-contain pr-1 custom-scrollbar">
                            {filteredCategories.length === 0 ? (
                                <div className="col-span-full py-10 text-center text-slate-500 text-sm flex flex-col items-center gap-2">
                                    <BookOpen className="w-6 h-6 opacity-40" />
                                    Cargando áreas disponibles...
                                </div>
                            ) : (
                                filteredCategories.map((cat) => {
                                    const isSelected = !selectedGrade && selectedCategories.includes(cat.id);
                                    const gradeRange = getCategoryGradeRangeLabel(cat.id);
                                    const isUniOnly = UNIVERSITY_CATEGORY_IDS.has(cat.id) && !SCHOOL_CATEGORY_IDS.has(cat.id);

                                    return (
                                        <button
                                            key={cat.id}
                                            type="button"
                                            onClick={() => handleToggleCategory(cat.id)}
                                            className={cn(
                                                "text-left cursor-pointer relative p-3 rounded-xl border transition-all duration-200 flex items-start justify-between gap-2.5",
                                                isSelected
                                                    ? "bg-purple-600/20 border-purple-400 shadow-[0_0_16px_rgba(168,85,247,0.22)]"
                                                    : "bg-slate-950/55 border-white/10 hover:bg-slate-800/70 hover:border-slate-500/70"
                                            )}
                                        >
                                            <div className="min-w-0 flex-1 space-y-1">
                                                <div className="flex items-center gap-2 min-w-0">
                                                    <span
                                                        className={cn(
                                                            "w-2.5 h-2.5 rounded-full shrink-0 ring-2 ring-white/10",
                                                            resolveCategoryDotClass(cat.colorClass)
                                                        )}
                                                    />
                                                    <h3
                                                        className={cn(
                                                            "font-bold text-sm truncate",
                                                            isSelected ? "text-white" : "text-slate-200"
                                                        )}
                                                    >
                                                        {cat.name}
                                                    </h3>
                                                </div>
                                                <p className="text-[11px] text-slate-400 line-clamp-1 pl-4">
                                                    {cat.description}
                                                </p>
                                                {(gradeRange || isUniOnly) && (
                                                    <div className="pl-4 pt-0.5">
                                                        {gradeRange ? (
                                                            <span className="inline-flex items-center px-1.5 py-0.5 rounded-md text-[9.5px] font-bold bg-cyan-500/10 text-cyan-300 border border-cyan-500/25">
                                                                Grados {gradeRange}
                                                            </span>
                                                        ) : (
                                                            <span className="inline-flex items-center px-1.5 py-0.5 rounded-md text-[9.5px] font-bold bg-indigo-500/15 text-indigo-300 border border-indigo-500/25">
                                                                Universidad / Ing.
                                                            </span>
                                                        )}
                                                    </div>
                                                )}
                                            </div>

                                            <div
                                                className={cn(
                                                    "w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5 transition-all",
                                                    isSelected
                                                        ? "bg-purple-500 text-white shadow-sm"
                                                        : "bg-slate-800 border border-white/15 text-transparent"
                                                )}
                                            >
                                                <Check className="w-3 h-3" />
                                            </div>
                                        </button>
                                    );
                                })
                            )}
                        </div>
                    </section>
                </div>

                {/* Bottom Summary + CTA Bar */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-4 border-t border-white/10">
                    <div className="text-xs sm:text-sm text-slate-400 min-w-0">
                        {selectedGrade && selectedGradeMeta ? (
                            <span className="flex items-center gap-1.5 flex-wrap text-slate-200">
                                <GraduationCap className="w-4 h-4 text-cyan-400 shrink-0" />
                                <span>
                                    Elegiste <strong className="text-cyan-300">Grado {selectedGrade}° ({selectedGradeMeta.name})</strong>
                                    {selectedGradeBundlePreview.length > 0 && (
                                        <>
                                            {" "}· {selectedGradeBundlePreview.length} estrella{selectedGradeBundlePreview.length === 1 ? "" : "s"} lista{selectedGradeBundlePreview.length === 1 ? "" : "s"}
                                        </>
                                    )}
                                </span>
                            </span>
                        ) : selectedCategories.length > 0 ? (
                            <span className="flex items-center gap-1.5 flex-wrap text-slate-200">
                                <Layers className="w-4 h-4 text-purple-400 shrink-0" />
                                <span>
                                    Elegiste{" "}
                                    <strong className="text-purple-300">
                                        {selectedCategories.length === 1
                                            ? availableCategories.find((c) => c.id === selectedCategories[0])?.name || '1 área'
                                            : `${selectedCategories.length} áreas`}
                                    </strong>
                                </span>
                            </span>
                        ) : (
                            <span>
                                Selecciona un <strong className="text-slate-300">grado escolar</strong> o un <strong className="text-slate-300">área de estudio</strong> para comenzar.
                            </span>
                        )}
                    </div>

                    <Button
                        size="lg"
                        className={cn(
                            "w-full sm:w-auto min-w-[220px] font-bold h-12 rounded-xl transition-all shrink-0",
                            !hasSelection
                                ? 'bg-slate-800 text-slate-500 hover:bg-slate-800 cursor-not-allowed'
                                : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-500/25 hover:scale-[1.02]'
                        )}
                        onClick={handleConfirm}
                        disabled={!hasSelection || saveCategoriesMutation.isPending}
                    >
                        {saveCategoriesMutation.isPending ? (
                            'Guardando...'
                        ) : !hasSelection ? (
                            'Elige tu grado o área'
                        ) : (
                            <span className="inline-flex items-center gap-2">
                                {isPreviewMode
                                    ? 'Probar selección'
                                    : isTeacherMode
                                        ? 'Activar mi cuenta docente'
                                        : 'Comenzar mi ruta'}
                                <ArrowRight className="w-4 h-4" />
                            </span>
                        )}
                    </Button>
                </div>
            </div>
        </div>
    );
}
