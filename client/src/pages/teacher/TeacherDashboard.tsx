import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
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
} from "lucide-react";

export default function TeacherDashboard() {
  const { data, isLoading } = useQuery<any>({
    queryKey: ["/api/teacher/dashboard"],
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-cyan-400" />
      </div>
    );
  }

  const profile = data?.profile;
  const kpis = data?.kpis || {
    classrooms: 0,
    activeStudents: 0,
    pendingApprovals: 0,
    pendingSubmissions: 0,
    totalCompleted: 0,
  };
  const classrooms: any[] = data?.classrooms || [];
  const recentActivity: any[] = data?.recentActivity || [];
  const atRisk: any[] = data?.atRiskStudents || [];

  const maxStudents = profile?.effectiveMaxStudents ?? null;
  const usedStudents = profile?.usedStudents ?? kpis.activeStudents;
  const studentPct = maxStudents ? Math.min(100, Math.round((usedStudents / maxStudents) * 100)) : 0;

  return (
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
                  {profile.daysLeft !== null ? ` (${profile.daysLeft} día(s) restantes)` : ""}.
                  Cupo: {usedStudents}/{maxStudents ?? "∞"} alumnos · {profile.usedClassrooms}/{profile.effectiveMaxClassrooms ?? "∞"} grupos · {profile.effectiveMaxCategories ?? "∞"} materias.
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
          <Card className="bg-slate-900/70 border-white/10">
            <CardContent className="p-4 flex items-center justify-between">
              <div>
                <p className="text-xs uppercase font-bold text-slate-400">En Alerta</p>
                <p className="text-2xl font-black text-red-400 mt-1">{atRisk.length}</p>
              </div>
              <AlertTriangle className="h-8 w-8 text-red-400 opacity-80" />
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
          <Link href="/teacher/class-assistant">
            <Card className="bg-gradient-to-br from-indigo-950/75 to-slate-900 border-indigo-400/35 hover:border-indigo-300/70 transition cursor-pointer shadow-lg shadow-indigo-950/40">
              <CardContent className="p-4 flex items-center gap-3">
                <Sparkles className="h-6 w-6 text-indigo-300 shrink-0" />
                <div>
                  <div className="font-bold text-sm text-white">Asistente IA</div>
                  <div className="text-[11px] text-indigo-200/80">Preparar clase</div>
                </div>
              </CardContent>
            </Card>
          </Link>
          <Link href="/teacher/maps">
            <Card className="bg-gradient-to-br from-emerald-950/60 to-slate-900 border-emerald-500/20 hover:border-emerald-400/50 transition cursor-pointer">
              <CardContent className="p-4 flex items-center gap-3">
                <Map className="h-6 w-6 text-emerald-400" />
                <div>
                  <div className="font-bold text-sm text-white">Explorar Mapas</div>
                  <div className="text-[11px] text-slate-400">15 Súper Mapas</div>
                </div>
              </CardContent>
            </Card>
          </Link>
          <Link href="/teacher/grade">
            <Card className="bg-gradient-to-br from-amber-950/60 to-slate-900 border-amber-500/20 hover:border-amber-400/50 transition cursor-pointer">
              <CardContent className="p-4 flex items-center gap-3">
                <ClipboardCheck className="h-6 w-6 text-amber-400" />
                <div>
                  <div className="font-bold text-sm text-white">Calificar</div>
                  <div className="text-[11px] text-slate-400">Revisiones pendientes</div>
                </div>
              </CardContent>
            </Card>
          </Link>
          <Link href="/teacher/challenges">
            <Card className="bg-gradient-to-br from-purple-950/60 to-slate-900 border-purple-500/20 hover:border-purple-400/50 transition cursor-pointer">
              <CardContent className="p-4 flex items-center gap-3">
                <Sword className="h-6 w-6 text-purple-400" />
                <div>
                  <div className="font-bold text-sm text-white">Retos en Vivo</div>
                  <div className="text-[11px] text-slate-400">Duelos grupales</div>
                </div>
              </CardContent>
            </Card>
          </Link>
          <Link href="/teacher/quizzes">
            <Card className="bg-gradient-to-br from-blue-950/60 to-slate-900 border-blue-500/20 hover:border-blue-400/50 transition cursor-pointer">
              <CardContent className="p-4 flex items-center gap-3">
                <FilePlus2 className="h-6 w-6 text-blue-400" />
                <div>
                  <div className="font-bold text-sm text-white">Mis Quizzes</div>
                  <div className="text-[11px] text-slate-400">Manual o con IA</div>
                </div>
              </CardContent>
            </Card>
          </Link>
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
                  classrooms.slice(0, 6).map((c) => (
                    <Link key={c.id} href={`/teacher/classrooms/${c.id}`}>
                      <div className="flex items-center justify-between p-3 rounded-xl bg-slate-950/60 border border-white/5 hover:border-cyan-500/40 transition cursor-pointer">
                        <div>
                          <div className="font-semibold text-white">{c.name}</div>
                          <div className="text-xs text-slate-400">
                            {c.grade ? `Grado ${c.grade} · ` : ""}Código: <span className="font-mono text-cyan-300">{c.joinCode}</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <Badge variant="outline" className="border-white/10 text-slate-300">{c.grade ? `Grado ${c.grade}` : c.joinCode}</Badge>
                          <ChevronRight className="h-4 w-4 text-slate-500" />
                        </div>
                      </div>
                    </Link>
                  ))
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
            <Card className="bg-slate-900/70 border-white/10">
              <CardHeader className="pb-3">
                <CardTitle className="text-lg text-red-300 flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5" /> En Alerta
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {atRisk.length === 0 ? (
                  <p className="text-sm text-slate-500 py-4 text-center">Todos tus estudiantes van al día.</p>
                ) : (
                  atRisk.slice(0, 8).map((st: any, idx: number) => (
                    <div key={idx} className="p-3 rounded-lg bg-red-950/20 border border-red-500/20 flex items-center justify-between">
                      <div>
                        <div className="font-medium text-white text-sm">{st.userName}</div>
                        <div className="text-xs text-red-300/90 truncate max-w-[180px]">{st.quizTitle}</div>
                      </div>
                      <Badge className="bg-red-500/20 text-red-300">{st.score}</Badge>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
