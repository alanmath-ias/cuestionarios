import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { TooltipProvider } from "@/components/ui/tooltip";
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "@/components/ui/hover-card";
import { TeacherHint, formatGradeLabel, resolveClassroomMaps } from "@/components/teacher/TeacherHint";
import {
  FULL_MAP_TOKEN,
  buildTeacherRestrictedMapHref,
  formatTeacherGradeRestrictionLabel,
} from "@shared/subject-grades";
import {
  Users,
  BookOpen,
  ClipboardCheck,
  AlertTriangle,
  Plus,
  Building2,
  Map,
  Sword,
  FilePlus2,
  Loader2,
  Clock,
  ChevronRight,
  GraduationCap,
  Sparkles,
  CheckCircle2,
  X,
  ArrowRight,
} from "lucide-react";

const QUICKSTART_STORAGE_KEY = "teacher_quickstart_dismissed";

export default function TeacherDashboard() {
  const [, setLocation] = useLocation();
  const [quickstartDismissed, setQuickstartDismissed] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    return localStorage.getItem(QUICKSTART_STORAGE_KEY) === "1";
  });
  const [forceShowQuickstart, setForceShowQuickstart] = useState(false);

  const { data, isLoading, isFetching } = useQuery<any>({
    queryKey: ["/api/teacher/dashboard"],
  });

  const { data: categories = [] } = useQuery<any[]>({
    queryKey: ["/api/categories"],
    staleTime: 5 * 60 * 1000,
  });

  useEffect(() => {
    if (!isFetching && data?.profile?.needsCategoryOnboarding) {
      setLocation("/welcome");
    }
  }, [isFetching, data?.profile?.needsCategoryOnboarding, setLocation]);

  // Allow the header "?" help menu to bring back the quick-start checklist anytime
  useEffect(() => {
    const handleShow = () => {
      localStorage.removeItem(QUICKSTART_STORAGE_KEY);
      setQuickstartDismissed(false);
      setForceShowQuickstart(true);
    };
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("guide") === "1") {
        handleShow();
        params.delete("guide");
        const nextUrl = window.location.pathname + (params.toString() ? `?${params.toString()}` : "");
        window.history.replaceState({}, "", nextUrl);
      }
      window.addEventListener("teacher-show-quickstart", handleShow);
      return () => window.removeEventListener("teacher-show-quickstart", handleShow);
    }
  }, []);

  const profile = data?.profile;
  const unlockedMaps = useMemo(() => {
    if (!Array.isArray(categories) || categories.length === 0) return [];
    const licenseActive = profile ? Boolean(profile.licenseActive) : true;
    const isUnlimited = profile ? Boolean(profile.isUnlimitedCategories) : true;
    const allowedIds: number[] | null = profile?.effectiveAllowedCategoryIds || null;
    const allowedGrades: Record<string, string[]> | null = profile?.effectiveAllowedCategoryGrades || null;
    const usedIds: number[] = profile?.usedCategoryIds || [];

    if (!licenseActive) return [];

    const filtered = isUnlimited
      ? categories
      : allowedIds && allowedIds.length > 0
        ? categories.filter((c: any) => allowedIds.includes(Number(c.id)))
        : profile?.effectiveMaxCategories !== null
          ? usedIds.length < profile.effectiveMaxCategories
            ? categories
            : categories.filter((c: any) => usedIds.includes(Number(c.id)))
          : categories;

    return filtered.map((c: any) => {
      const restrictedMap = !isUnlimited ? allowedGrades : null;
      return {
        id: Number(c.id),
        name: String(c.name),
        gradeLabel: formatTeacherGradeRestrictionLabel(Number(c.id), restrictedMap),
        href: buildTeacherRestrictedMapHref(Number(c.id), restrictedMap),
      };
    });
  }, [categories, profile]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-cyan-400" />
      </div>
    );
  }

  const kpis = data?.kpis || {
    classrooms: 0,
    activeStudents: 0,
    pendingApprovals: 0,
    pendingSubmissions: 0,
    totalCompleted: 0,
    totalAssignments: 0,
  };
  const classrooms: any[] = data?.classrooms || [];
  const recentActivity: any[] = data?.recentActivity || [];
  const atRisk: any[] = data?.atRiskStudents || [];

  const maxStudents = profile?.effectiveMaxStudents ?? null;
  const usedStudents = profile?.usedStudents ?? kpis.activeStudents;
  const studentPct = maxStudents ? Math.min(100, Math.round((usedStudents / maxStudents) * 100)) : 0;

  const trialScopeSummary = (() => {
    const allowedGrades = profile?.effectiveAllowedCategoryGrades as Record<string, string[]> | null | undefined;
    if (allowedGrades && Object.keys(allowedGrades).length > 0) {
      const allTokens = Object.values(allowedGrades).flat().map((t) => String(t).trim()).filter(Boolean);
      const hasFull = allTokens.some((t) => t.toLowerCase() === FULL_MAP_TOKEN);
      const uniqueGrades = Array.from(
        new Set(allTokens.filter((t) => t.toLowerCase() !== FULL_MAP_TOKEN))
      ).sort((a, b) => Number(a) - Number(b));
      const mapCount = profile?.effectiveAllowedCategoryIds?.length || unlockedMaps.length;
      if (uniqueGrades.length > 0) {
        const gLabel = uniqueGrades.map((g) => `${g}°`).join(", ");
        return hasFull
          ? `Súper Mapa + Grado ${gLabel} (${mapCount} mapa${mapCount === 1 ? "" : "s"})`
          : `Grado ${gLabel} (${mapCount} mapa${mapCount === 1 ? "" : "s"})`;
      }
      if (hasFull) return `${mapCount} Súper Mapa${mapCount === 1 ? "" : "s"}`;
    }
    const maxCats = profile?.effectiveMaxCategories;
    if (maxCats === null || maxCats === undefined) return "Todas las materias";
    return `${maxCats} materia${maxCats === 1 ? "" : "s"}`;
  })();

  const quickstartSteps = [
    {
      id: "group",
      done: kpis.classrooms > 0,
      title: "Crea tu primer grupo",
      desc: "Organiza un salón o clase particular y obtén su código o QR.",
      href: "/teacher/classrooms",
      cta: "Ir a Mis Grupos",
    },
    {
      id: "students",
      done: usedStudents > 0,
      title: "Suma a tus estudiantes",
      desc: "Comparte el código/QR o crea cuentas sin correo en segundos.",
      href: classrooms[0]?.id ? `/teacher/classrooms/${classrooms[0].id}` : "/teacher/classrooms",
      cta: classrooms[0]?.id ? "Abrir mi grupo" : "Crear grupo",
    },
    {
      id: "assign",
      done: (kpis.totalAssignments ?? 0) > 0,
      title: "Asigna tu primera actividad desde el mapa",
      desc: "Explora los temas y asigna ejercicios al grupo o a un alumno.",
      href: unlockedMaps[0]?.href || "/teacher/maps",
      cta: unlockedMaps[0] ? `Abrir ${unlockedMaps[0].name}` : "Explorar mapas",
    },
  ];
  const completedSteps = quickstartSteps.filter((s) => s.done).length;
  const showQuickstart = forceShowQuickstart || (!quickstartDismissed && completedSteps < quickstartSteps.length);

  const dismissQuickstart = () => {
    localStorage.setItem(QUICKSTART_STORAGE_KEY, "1");
    setQuickstartDismissed(true);
    setForceShowQuickstart(false);
  };

  return (
    <TooltipProvider delayDuration={450}>
    <div className="min-h-screen bg-slate-950 text-slate-100 p-4 md:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-2xl md:text-3xl font-black text-white flex items-center gap-2">
                <GraduationCap className="h-7 w-7 text-cyan-400" />
                Panel Docente
              </h1>
              {profile?.schoolName && (
                <Badge className="bg-indigo-500/20 text-indigo-300 border-indigo-500/30">
                  <Building2 className="h-3 w-3 mr-1" /> {profile.schoolName}
                </Badge>
              )}
              {profile?.isSchoolCoordinator && (
                <Badge className="bg-amber-500/20 text-amber-300 border-amber-500/30">Coordinador</Badge>
              )}
            </div>
            <p className="text-sm text-slate-400 mt-1">
              Organiza tus grupos, asigna actividades y acompaña el progreso real de tus estudiantes.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {profile?.isSchoolCoordinator && (
              <Link href="/teacher/school">
                <Button variant="outline" className="border-indigo-500/40 text-indigo-300 hover:bg-indigo-500/10">
                  <Building2 className="h-4 w-4 mr-2" /> Mi Colegio
                </Button>
              </Link>
            )}
            <Link href="/teacher/classrooms">
              <Button className="bg-cyan-600 hover:bg-cyan-500 text-white">
                <Plus className="h-4 w-4 mr-2" /> Mis Grupos
              </Button>
            </Link>
          </div>
        </div>

        {/* Trial / License Banner */}
        {profile && !profile.licenseActive && (
          <Card className="bg-red-950/50 border-red-500/40">
            <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3 text-red-200 text-sm">
                <AlertTriangle className="h-5 w-5 text-red-400 shrink-0" />
                <span>Tu licencia docente o periodo de prueba ha vencido. Contacta a soporte para renovarla y mantener activos tus grupos.</span>
              </div>
              <a
                href="https://wa.me/573208056799?text=Hola%2C%20quiero%20renovar%20mi%20plan%20docente%20en%20AlanMath"
                target="_blank"
                rel="noreferrer"
              >
                <Button size="sm" className="bg-red-600 hover:bg-red-500">Renovar plan</Button>
              </a>
            </CardContent>
          </Card>
        )}

        {profile && profile.licenseActive && profile.subscriptionStatus === "trial" && (
          <Card className="bg-amber-950/30 border-amber-500/30">
            <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm">
              <div className="flex items-center gap-3 text-amber-200">
                <Clock className="h-5 w-5 text-amber-400 shrink-0" />
                <span>
                  Estás en <strong>Prueba Gratuita</strong>
                  {profile.daysLeft !== null ? ` (${profile.daysLeft} día${profile.daysLeft === 1 ? "" : "s"} restante${profile.daysLeft === 1 ? "" : "s"})` : ""}.
                  {" "}Cupo: {usedStudents}/{maxStudents ?? "∞"} alumno{maxStudents === 1 ? "" : "s"} · {profile.usedClassrooms}/{profile.effectiveMaxClassrooms ?? "∞"} grupo{profile.effectiveMaxClassrooms === 1 ? "" : "s"} · {trialScopeSummary}.
                </span>
              </div>
              <Link href="/subscription">
                <Button size="sm" variant="outline" className="border-amber-500/40 text-amber-200 hover:bg-amber-500/10">
                  Ver planes
                </Button>
              </Link>
            </CardContent>
          </Card>
        )}

        {/* Auto-hiding First 3 Steps Checklist for New Teachers */}
        {showQuickstart && (
          <Card className="bg-gradient-to-br from-cyan-950/45 via-slate-900/90 to-indigo-950/45 border-cyan-500/30 shadow-xl">
            <CardContent className="p-4 sm:p-5 space-y-3.5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-sm sm:text-base font-extrabold text-white flex items-center gap-1.5">
                      <Sparkles className="h-4 w-4 text-cyan-300" />
                      Primeros pasos para tu clase
                    </h2>
                    <Badge className="bg-cyan-500/20 text-cyan-200 border-cyan-400/35 text-[10px]">
                      {completedSteps}/3 completados
                    </Badge>
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Sigue esta ruta rápida y esta guía desaparecerá sola cuando termines.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={dismissQuickstart}
                  className="text-slate-400 hover:text-white p-1 rounded-md hover:bg-white/5 transition cursor-pointer shrink-0"
                  title="Ocultar guía"
                  aria-label="Ocultar guía"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                {quickstartSteps.map((step, idx) => (
                  <Link key={step.id} href={step.href}>
                    <div
                      className={`h-full p-3 rounded-xl border transition flex flex-col justify-between gap-2 cursor-pointer ${
                        step.done
                          ? "bg-emerald-950/25 border-emerald-500/30 opacity-80"
                          : "bg-slate-950/65 border-white/10 hover:border-cyan-400/50 hover:bg-slate-900/90"
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          {step.done ? (
                            <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                          ) : (
                            <span className="w-4 h-4 rounded-full bg-cyan-500/20 border border-cyan-400/50 text-cyan-200 text-[10px] font-black flex items-center justify-center shrink-0">
                              {idx + 1}
                            </span>
                          )}
                          <span className={`text-xs font-bold ${step.done ? "text-emerald-200 line-through" : "text-white"}`}>
                            {step.title}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 leading-snug pl-6">{step.desc}</p>
                      </div>
                      {!step.done && (
                        <span className="text-[11px] font-semibold text-cyan-300 flex items-center gap-1 pl-6">
                          {step.cta} <ArrowRight className="h-3 w-3" />
                        </span>
                      )}
                    </div>
                  </Link>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Quota Progress Bar (if limited) */}
        {maxStudents !== null && (
          <Card className="bg-slate-900/60 border-white/10">
            <CardContent className="p-4 space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-slate-300 font-medium">Cupo de estudiantes únicos</span>
                <span className="font-bold text-white">{usedStudents} / {maxStudents}</span>
              </div>
              <Progress value={studentPct} className="h-2 bg-slate-800" />
              <p className="text-xs text-slate-400">
                Un mismo estudiante en varios de tus grupos solo ocupa 1 cupo. Al retirarlo de tus grupos se libera automáticamente.
              </p>
            </CardContent>
          </Card>
        )}

        {/* KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Link href="/teacher/classrooms">
            <Card className="bg-slate-900/70 border-white/10 hover:border-cyan-500/40 transition cursor-pointer">
              <CardContent className="p-4 flex items-center justify-between">
                <div>
                  <p className="text-xs uppercase font-bold text-slate-400">Grupos Activos</p>
                  <p className="text-2xl font-black text-white mt-1">{kpis.classrooms}</p>
                </div>
                <BookOpen className="h-8 w-8 text-cyan-400 opacity-80" />
              </CardContent>
            </Card>
          </Link>
          <Link href="/teacher/classrooms">
            <Card className="bg-slate-900/70 border-white/10 hover:border-emerald-500/40 transition cursor-pointer">
              <CardContent className="p-4 flex items-center justify-between">
                <div>
                  <p className="text-xs uppercase font-bold text-slate-400">Estudiantes</p>
                  <p className="text-2xl font-black text-white mt-1">{usedStudents}</p>
                  {kpis.pendingApprovals > 0 && (
                    <Badge className="mt-1 bg-amber-500/20 text-amber-300 text-[10px]">{kpis.pendingApprovals} por aprobar</Badge>
                  )}
                </div>
                <Users className="h-8 w-8 text-emerald-400 opacity-80" />
              </CardContent>
            </Card>
          </Link>
          <Link href="/teacher/grade">
            <Card className="bg-slate-900/70 border-white/10 hover:border-amber-500/40 transition cursor-pointer">
              <CardContent className="p-4 flex items-center justify-between">
                <div>
                  <p className="text-xs uppercase font-bold text-slate-400">Por Calificar</p>
                  <p className="text-2xl font-black text-white mt-1">{kpis.pendingSubmissions}</p>
                </div>
                <ClipboardCheck className="h-8 w-8 text-amber-400 opacity-80" />
              </CardContent>
            </Card>
          </Link>
          <button
            type="button"
            onClick={() =>
              document
                .getElementById("teacher-at-risk-card")
                ?.scrollIntoView({ behavior: "smooth", block: "center" })
            }
            className="text-left"
          >
            <Card className="bg-slate-900/70 border-white/10 hover:border-red-500/40 transition cursor-pointer h-full">
              <CardContent className="p-4 flex items-center justify-between">
                <div>
                  <p className="text-xs uppercase font-bold text-slate-400">En Alerta</p>
                  <p className="text-2xl font-black text-red-400 mt-1">{atRisk.length}</p>
                </div>
                <AlertTriangle className="h-8 w-8 text-red-400 opacity-80" />
              </CardContent>
            </Card>
          </button>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
          <TeacherHint content="Genera la guía de tu próxima clase con fórmulas, ejercicios y recursos de la plataforma." side="bottom">
            <Link href="/teacher/class-assistant">
              <Card className="bg-gradient-to-br from-indigo-950/75 to-slate-900 border-indigo-400/35 hover:border-indigo-300/70 transition cursor-pointer shadow-lg shadow-indigo-950/40 h-full">
                <CardContent className="p-4 flex items-center gap-3">
                  <Sparkles className="h-6 w-6 text-indigo-300 shrink-0" />
                  <div>
                    <div className="font-bold text-sm text-white">Asistente IA</div>
                    <div className="text-[11px] text-indigo-200/80">Preparar clase</div>
                  </div>
                </CardContent>
              </Card>
            </Link>
          </TeacherHint>

          <HoverCard openDelay={350} closeDelay={120}>
            <HoverCardTrigger asChild>
              <Link href="/teacher/maps">
                <Card className="bg-gradient-to-br from-emerald-950/60 to-slate-900 border-emerald-500/20 hover:border-emerald-400/50 transition cursor-pointer h-full">
                  <CardContent className="p-4 flex items-center gap-3">
                    <Map className="h-6 w-6 text-emerald-400 shrink-0" />
                    <div className="min-w-0">
                      <div className="font-bold text-sm text-white">Explorar Mapas</div>
                      <div className="text-[11px] text-slate-400 truncate">
                        {profile?.isUnlimitedCategories
                          ? `${unlockedMaps.length || 15} Súper Mapas`
                          : unlockedMaps.length > 0
                            ? `${unlockedMaps.length} mapa${unlockedMaps.length === 1 ? "" : "s"} incluido${unlockedMaps.length === 1 ? "" : "s"}`
                            : "Tus mapas"}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            </HoverCardTrigger>
            <HoverCardContent
              align="start"
              side="bottom"
              className="w-72 sm:w-80 bg-slate-950/95 border border-emerald-500/30 text-slate-100 p-3 shadow-2xl backdrop-blur-xl z-[80]"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-white/10">
                  <span className="text-xs font-extrabold text-emerald-300 flex items-center gap-1.5">
                    <Map className="h-3.5 w-3.5" />
                    {profile?.isUnlimitedCategories ? "Acceso completo a mapas" : "Tus mapas disponibles"}
                  </span>
                  <Badge className="bg-emerald-500/15 text-emerald-200 border-emerald-500/30 text-[10px]">
                    {unlockedMaps.length}
                  </Badge>
                </div>
                {unlockedMaps.length === 0 ? (
                  <p className="text-xs text-slate-400">
                    Tu plan no tiene mapas activos en este momento.
                  </p>
                ) : unlockedMaps.length <= 6 ? (
                  <div className="space-y-1">
                    {unlockedMaps.map((m) => (
                      <Link key={m.id} href={m.href}>
                        <div className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg bg-slate-900/80 hover:bg-emerald-500/15 border border-white/5 hover:border-emerald-400/40 transition cursor-pointer">
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-white truncate">{m.name}</div>
                            {m.gradeLabel && (
                              <div className="text-[10px] text-cyan-300 font-medium">{m.gradeLabel}</div>
                            )}
                          </div>
                          <ArrowRight className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                        </div>
                      </Link>
                    ))}
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="flex flex-wrap gap-1.5">
                      {unlockedMaps.slice(0, 4).map((m) => (
                        <Link key={m.id} href={m.href}>
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-900 hover:bg-emerald-500/20 border border-white/10 hover:border-emerald-400/40 text-[11px] font-semibold text-slate-200 cursor-pointer transition">
                            {m.name}
                          </span>
                        </Link>
                      ))}
                    </div>
                    <Link href="/teacher/maps">
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-300 hover:text-emerald-200 cursor-pointer">
                        Ver los {unlockedMaps.length} mapas <ArrowRight className="h-3 w-3" />
                      </span>
                    </Link>
                  </div>
                )}
                <p className="text-[10.5px] text-slate-400 leading-snug pt-1 border-t border-white/10">
                  Adentro puedes explorar cuestionarios, asignar actividades o personalizar nodos para un grupo.
                </p>
              </div>
            </HoverCardContent>
          </HoverCard>

          <TeacherHint content="Revisa respuestas abiertas y entregas pendientes de tus estudiantes." side="bottom">
            <Link href="/teacher/grade">
              <Card className="bg-gradient-to-br from-amber-950/60 to-slate-900 border-amber-500/20 hover:border-amber-400/50 transition cursor-pointer h-full">
                <CardContent className="p-4 flex items-center gap-3">
                  <ClipboardCheck className="h-6 w-6 text-amber-400 shrink-0" />
                  <div>
                    <div className="font-bold text-sm text-white">Calificar</div>
                    <div className="text-[11px] text-slate-400">Revisiones pendientes</div>
                  </div>
                </CardContent>
              </Card>
            </Link>
          </TeacherHint>

          <TeacherHint content="Organiza duelos y competencias en tiempo real entre alumnos de tu grupo." side="bottom">
            <Link href="/teacher/challenges">
              <Card className="bg-gradient-to-br from-purple-950/60 to-slate-900 border-purple-500/20 hover:border-purple-400/50 transition cursor-pointer h-full">
                <CardContent className="p-4 flex items-center gap-3">
                  <Sword className="h-6 w-6 text-purple-400 shrink-0" />
                  <div>
                    <div className="font-bold text-sm text-white">Retos en Vivo</div>
                    <div className="text-[11px] text-slate-400">Duelos grupales</div>
                  </div>
                </CardContent>
              </Card>
            </Link>
          </TeacherHint>

          <TeacherHint content="Crea cuestionarios propios manualmente o con IA para asignar a tus grupos." side="bottom">
            <Link href="/teacher/quizzes">
              <Card className="bg-gradient-to-br from-blue-950/60 to-slate-900 border-blue-500/20 hover:border-blue-400/50 transition cursor-pointer h-full">
                <CardContent className="p-4 flex items-center gap-3">
                  <FilePlus2 className="h-6 w-6 text-blue-400 shrink-0" />
                  <div>
                    <div className="font-bold text-sm text-white">Mis Quizzes</div>
                    <div className="text-[11px] text-slate-400">Manual o con IA</div>
                  </div>
                </CardContent>
              </Card>
            </Link>
          </TeacherHint>
        </div>

        {/* Main Columns */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <Card className="bg-slate-900/70 border-white/10">
              <CardHeader className="flex flex-row items-center justify-between pb-3">
                <CardTitle className="text-lg text-white">Tus Grupos</CardTitle>
                <Link href="/teacher/classrooms">
                  <Button variant="ghost" size="sm" className="text-cyan-400">Ver todos</Button>
                </Link>
              </CardHeader>
              <CardContent className="space-y-2">
                {classrooms.length === 0 ? (
                  <div className="text-center py-8 text-slate-400 space-y-3">
                    <p>Aún no tienes grupos creados.</p>
                    <Link href="/teacher/classrooms">
                      <Button size="sm" className="bg-cyan-600 hover:bg-cyan-500">
                        <Plus className="h-4 w-4 mr-1" /> Crear mi primer grupo
                      </Button>
                    </Link>
                  </div>
                ) : (
                  classrooms.slice(0, 6).map((c) => {
                    const clsMaps = resolveClassroomMaps(c, categories, profile);
                    return (
                      <div
                        key={c.id}
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-xl bg-slate-950/60 border border-white/5 hover:border-cyan-500/40 transition"
                      >
                        <Link href={`/teacher/classrooms/${c.id}`} className="min-w-0 flex-1 block">
                          <div className="font-semibold text-white truncate">{c.name}</div>
                          <div className="text-xs text-slate-400">
                            {c.grade ? `${formatGradeLabel(c.grade)} · ` : ""}Código: <span className="font-mono text-cyan-300">{c.joinCode}</span>
                          </div>
                        </Link>
                        <div className="flex items-center gap-2 flex-wrap shrink-0">
                          {clsMaps.length > 0 ? (
                            <>
                              {clsMaps.slice(0, 2).map((m) => (
                                <TeacherHint
                                  key={m.scopeKey}
                                  content={
                                    m.isCustomized
                                      ? `Ver mapa adaptado de ${c.name} (${m.statusLabel}). El Mapa Oficial no cambia.`
                                      : `Abrir ${m.label} (mapa completo).`
                                  }
                                >
                                  <Link href={m.studentViewHref} className="inline-flex">
                                    <span
                                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border transition cursor-pointer ${
                                        m.isCustomized
                                          ? "bg-teal-500/20 border-teal-400/45 text-teal-200 hover:bg-teal-500/30 hover:text-white"
                                          : "bg-emerald-500/15 border-emerald-400/35 text-emerald-200 hover:bg-emerald-500/25 hover:text-white"
                                      }`}
                                    >
                                      <Map className="h-3 w-3 shrink-0" />
                                      <span>{m.label}</span>
                                      {m.isCustomized && (
                                        <span className="text-[9.5px] px-1.5 py-0.2 rounded bg-teal-950/80 text-teal-300 border border-teal-400/30">
                                          {m.statusLabel}
                                        </span>
                                      )}
                                    </span>
                                  </Link>
                                </TeacherHint>
                              ))}
                              {clsMaps.length > 2 && (
                                <Link href={`/teacher/classrooms/${c.id}`} className="inline-flex">
                                  <span
                                    className="inline-flex items-center px-2 py-1 rounded-full text-[11px] font-bold border bg-slate-800/80 border-white/15 text-slate-300 hover:text-white hover:border-white/30 transition cursor-pointer"
                                    title={clsMaps.slice(2).map((m) => m.label).join(", ")}
                                  >
                                    +{clsMaps.length - 2}
                                  </span>
                                </Link>
                              )}
                            </>
                          ) : (
                            <Badge variant="outline" className="border-white/10 text-slate-300">
                              {c.grade ? formatGradeLabel(c.grade) : c.joinCode}
                            </Badge>
                          )}
                          <Link href={`/teacher/classrooms/${c.id}`} className="inline-flex text-slate-500 hover:text-white">
                            <ChevronRight className="h-4 w-4" />
                          </Link>
                        </div>
                      </div>
                    );
                  })
                )}
              </CardContent>
            </Card>

            <Card className="bg-slate-900/70 border-white/10">
              <CardHeader className="flex flex-row items-center justify-between pb-3">
                <CardTitle className="text-lg text-amber-300">Actividad Reciente</CardTitle>
                <Link href="/teacher/grade">
                  <Button variant="ghost" size="sm" className="text-amber-300">
                    Ir a calificar{kpis.pendingSubmissions > 0 ? ` (${kpis.pendingSubmissions})` : ""}
                  </Button>
                </Link>
              </CardHeader>
              <CardContent className="space-y-2">
                {recentActivity.length === 0 ? (
                  <p className="text-sm text-slate-500 py-4 text-center">No hay actividad reciente todavía.</p>
                ) : (
                  recentActivity.slice(0, 6).map((s: any) => (
                    <div key={s.progressId} className="flex items-center justify-between p-3 rounded-lg bg-slate-950/60 border border-white/5">
                      <div className="min-w-0 pr-3">
                        <div className="font-medium text-white text-sm truncate">{s.userName}</div>
                        <div className="text-xs text-slate-400 truncate">{s.quizTitle}</div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {s.score != null && (
                          <Badge className={s.score >= 6 ? "bg-emerald-500/20 text-emerald-300" : "bg-red-500/20 text-red-300"}>
                            {s.score}
                          </Badge>
                        )}
                        <Link href={`/teacher/review/${s.progressId}`}>
                          <Button size="sm" variant="outline" className="border-amber-500/30 text-amber-300">Revisar</Button>
                        </Link>
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>

          <div>
            <Card id="teacher-at-risk-card" className="bg-slate-900/70 border-white/10">
              <CardHeader className="pb-3">
                <CardTitle className="text-lg text-red-300 flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5" /> En Alerta
                </CardTitle>
                <p className="text-[11px] text-slate-400">Resultados menores a 6. Haz clic para revisar errores.</p>
              </CardHeader>
              <CardContent className="space-y-2">
                {atRisk.length === 0 ? (
                  <p className="text-sm text-slate-500 py-4 text-center">Todos tus estudiantes van al día.</p>
                ) : (
                  atRisk.slice(0, 8).map((st: any, idx: number) => (
                    <Link key={idx} href={`/teacher/review/${st.progressId}`}>
                      <div className="p-3 rounded-lg bg-red-950/20 border border-red-500/20 hover:border-red-400/55 hover:bg-red-950/35 transition flex items-center justify-between gap-2 cursor-pointer">
                        <div className="min-w-0">
                          <div className="font-medium text-white text-sm truncate">{st.userName}</div>
                          <div className="text-xs text-red-300/90 truncate">{st.quizTitle}</div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <Badge className="bg-red-500/20 text-red-300">{st.score}</Badge>
                          <span className="text-[10px] font-semibold text-red-200/80">Revisar →</span>
                        </div>
                      </div>
                    </Link>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
    </TooltipProvider>
  );
}
