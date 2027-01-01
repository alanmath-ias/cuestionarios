import React, { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Activity,
  Users,
  BookOpen,
  AlertTriangle,
  CheckCircle2,
  Clock,
  TrendingUp,
  Youtube,
  ClipboardList,
  ListChecks,
  BadgeCheck,
  AlertOctagon,
  FileClock,
  Wand2,
  Sword,
  PlayCircle,
  ChevronDown,
  Trophy,
  KeyRound,
  Eye,
  EyeOff,
  Check,
  Loader2,
  RotateCcw,
  Building2,
  GraduationCap,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DuelMonitor } from "@/components/admin/DuelMonitor";
import { formatDistanceToNow } from "date-fns";
import { es } from "date-fns/locale";

// Helper: parse a DB timestamp string as UTC (DB stores UTC without timezone suffix)
// Without this, new Date("2026-09-18 00:48:59") is parsed as LOCAL time → 5h wrong in Colombia
function parseUTCDate(dateStr: string | null | undefined): Date {
  if (!dateStr) return new Date(0);
  // If the string already has a timezone indicator (Z, +, -) leave it as is
  const hasTimezone = /[Z+\-]\d{2}(:?\d{2})?$/.test(dateStr) || dateStr.endsWith('Z');
  return hasTimezone ? new Date(dateStr) : new Date(dateStr.replace(' ', 'T') + '+00:00');
}
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from "@/components/ui/dialog";

type KPIStats = {
  totalAssigned: number;
  completed: number;
  pendingReview: number;
  pendingReports: number;
};

type Submission = {
  id: number;
  userName: string;
  quizTitle: string;
  submittedAt: string;
  progressId: string;
};

type AtRiskStudent = {
  userId: number;
  userName: string;
  quizTitle: string;
  score: number;
  completedAt: string;
  subcategoryId: number;
};

type RecentActivity = {
  id: number;
  userId: number;
  userName: string;
  quizTitle: string;
  status: string;
  score: number | null;
  completedAt: string;
};

type StudentHistory = {
  quizId: number;
  quizTitle: string;
  score: number;
  completedAt: string;
  progressId: number;
};

const AdminDashboard: React.FC = () => {
  const [, setLocation] = useLocation();

  const handleSimulateMap = async (categoryId: number) => {
    try {
      const response = await fetch('/api/admin/simulate-complete-map', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ categoryId }),
      });
      if (response.ok) {
        // Redirect to the category page to trigger the celebration modal
        setLocation(`/category/${categoryId}`);
      } else {
        alert("Error al simular la celebración");
      }
    } catch (error) {
      console.error("Error simulating map:", error);
      alert("Error al simular la celebración");
    }
  };

  const [kpis, setKpis] = useState<KPIStats>({
    totalAssigned: 0,
    completed: 0,
    pendingReview: 0,
    pendingReports: 0,
  });
  const [recentSubmissions, setRecentSubmissions] = useState<Submission[]>([]);
  const [categories, setCategories] = useState<{ id: number; name: string; youtubeLink?: string | null }[]>([]);
  const [atRiskStudents, setAtRiskStudents] = useState<AtRiskStudent[]>([]);
  const [recentActivity, setRecentActivity] = useState<RecentActivity[]>([]);
  const [isSubjectsExpanded, setIsSubjectsExpanded] = useState(false);

  // ── Quiz Answer Reset Code ─────────────────────────────────────────────────────────
  const [currentResetCode, setCurrentResetCode] = useState<string | null>(null);
  const [newResetCode, setNewResetCode] = useState("");
  const [showCurrentCode, setShowCurrentCode] = useState(false);
  const [isSavingCode, setIsSavingCode] = useState(false);
  const [codeSaved, setCodeSaved] = useState(false);
  const [codeError, setCodeError] = useState<string | null>(null);

  const fetchCurrentCode = async () => {
    try {
      const res = await fetch("/api/admin/quiz-reset-code");
      const data = await res.json();
      setCurrentResetCode(data.code);
      setNewResetCode(data.code);
    } catch {
      setCodeError("Error al cargar la clave.");
    }
  };

  const handleSaveCode = async () => {
    if (!newResetCode.trim()) return;
    setIsSavingCode(true);
    setCodeError(null);
    try {
      const res = await fetch("/api/admin/quiz-reset-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: newResetCode.trim() }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setCodeError(data.message || "Error al guardar.");
        return;
      }
      const data = await res.json();
      setCurrentResetCode(data.code);
      setCodeSaved(true);
      setTimeout(() => setCodeSaved(false), 2500);
    } catch {
      setCodeError("Error de conexión.");
    } finally {
      setIsSavingCode(false);
    }
  };

  // State for history dialog
  const [selectedStudentHistory, setSelectedStudentHistory] = useState<StudentHistory[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);

  useEffect(() => {
    fetch('/api/admin/dashboard-kpis')
      .then(res => res.json())
      .then(setKpis);

    fetch('/api/admin/recent-pending-submissions')
      .then(res => res.json())
      .then(setRecentSubmissions);

    fetch('/api/user/categories')
      .then(res => res.json())
      .then(setCategories);

    fetch('/api/admin/students-at-risk?limit=5')
      .then(res => res.json())
      .then(setAtRiskStudents);

    fetch('/api/admin/recent-activity?limit=10')
      .then(res => res.json())
      .then(setRecentActivity);
  }, []);

  const fetchStudentHistory = async (userId: number, subcategoryId: number) => {
    setIsLoadingHistory(true);
    try {
      const res = await fetch(`/api/admin/student-history/${userId}/${subcategoryId}`);
      const data = await res.json();
      setSelectedStudentHistory(data);
    } catch (error) {
      console.error("Error fetching history:", error);
    } finally {
      setIsLoadingHistory(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 p-6">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* KPIs */}
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4">
          <Card className="shadow-xl border border-white/10 bg-slate-900/50 backdrop-blur">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[10px] uppercase tracking-wider font-bold text-slate-500">Asignados</p>
                  <h3 className="text-2xl font-black text-blue-400 mt-1">{kpis.totalAssigned}</h3>
                </div>
                <div className="p-2 bg-blue-500/10 rounded-lg border border-blue-500/20">
                  <ClipboardList className="w-5 h-5 text-blue-400" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-xl border border-white/10 bg-slate-900/50 backdrop-blur">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[10px] uppercase tracking-wider font-bold text-slate-500">Completados</p>
                  <h3 className="text-2xl font-black text-green-400 mt-1">{kpis.completed}</h3>
                </div>
                <div className="p-2 bg-green-500/10 rounded-lg border border-green-500/20">
                  <ListChecks className="w-5 h-5 text-green-400" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-xl border border-white/10 bg-slate-900/50 backdrop-blur">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[10px] uppercase tracking-wider font-bold text-slate-500">Revisión</p>
                  <h3 className="text-2xl font-black text-yellow-400 mt-1">{kpis.pendingReview}</h3>
                </div>
                <div className="p-2 bg-yellow-500/10 rounded-lg border border-yellow-500/20">
                  <BadgeCheck className="w-5 h-5 text-yellow-400" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Link href="/admin/reports" className="block">
            <Card className={`shadow-xl border border-white/10 bg-slate-900/50 backdrop-blur group hover:border-red-500/30 transition-all cursor-pointer h-full ${kpis.pendingReports >= 10 ? 'animate-pulse border-red-500/50' : ''}`}>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className={`text-[10px] uppercase tracking-wider font-bold ${kpis.pendingReports >= 10 ? 'text-red-400' : 'text-slate-500'}`}>
                      Reportes
                    </p>
                    <h3 className={`text-2xl font-black mt-1 ${kpis.pendingReports >= 10 ? 'text-red-500' : 'text-slate-200'}`}>
                      {kpis.pendingReports}
                    </h3>
                  </div>
                  <div className={`p-2 rounded-lg border ${kpis.pendingReports >= 10 ? 'bg-red-500/20 border-red-500/40' : 'bg-slate-500/10 border-slate-500/20'}`}>
                    <AlertOctagon className={`w-5 h-5 ${kpis.pendingReports >= 10 ? 'text-red-500' : 'text-slate-400'}`} />
                  </div>
                </div>
              </CardContent>
            </Card>
          </Link>

          <Link href="/admin/challenge-manager" className="block">
            <Card className="shadow-xl border border-amber-500/10 bg-slate-900/50 backdrop-blur group hover:border-amber-500/30 transition-all cursor-pointer h-full">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-[10px] uppercase tracking-wider font-bold text-amber-500/80">Retos</p>
                    <h3 className="text-lg font-black text-white mt-1 group-hover:text-amber-400 transition-colors leading-tight">Grupales</h3>
                  </div>
                  <div className="p-2 bg-amber-500/10 rounded-lg border border-amber-500/20 group-hover:rotate-12 transition-transform">
                    <Sword className="w-5 h-5 text-amber-500" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </Link>

          <Link href="/admin/ai-quizzes" className="block">
            <Card className="shadow-xl border border-amber-500/10 bg-slate-900/50 backdrop-blur group hover:border-amber-500/30 transition-all cursor-pointer h-full">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-[10px] uppercase tracking-wider font-bold text-amber-500/80">Mágico</p>
                    <h3 className="text-lg font-black text-white mt-1 group-hover:text-amber-400 transition-colors leading-tight">Gestión</h3>
                  </div>
                  <div className="p-2 bg-amber-500/10 rounded-lg border border-amber-500/20 group-hover:rotate-12 transition-transform">
                    <Wand2 className="w-5 h-5 text-amber-500" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </Link>

          <Link href="/admin/schools" className="block">
            <Card className="shadow-xl border border-indigo-500/15 bg-slate-900/50 backdrop-blur group hover:border-indigo-500/40 transition-all cursor-pointer h-full">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-[10px] uppercase tracking-wider font-bold text-indigo-400/90">B2B</p>
                    <h3 className="text-lg font-black text-white mt-1 group-hover:text-indigo-300 transition-colors leading-tight">Colegios</h3>
                  </div>
                  <div className="p-2 bg-indigo-500/10 rounded-lg border border-indigo-500/20">
                    <Building2 className="w-5 h-5 text-indigo-400" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </Link>

          <Link href="/admin/teachers" className="block">
            <Card className="shadow-xl border border-cyan-500/15 bg-slate-900/50 backdrop-blur group hover:border-cyan-500/40 transition-all cursor-pointer h-full">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-[10px] uppercase tracking-wider font-bold text-cyan-400/90">B2T</p>
                    <h3 className="text-lg font-black text-white mt-1 group-hover:text-cyan-300 transition-colors leading-tight">Profesores</h3>
                  </div>
                  <div className="p-2 bg-cyan-500/10 rounded-lg border border-cyan-500/20">
                    <GraduationCap className="w-5 h-5 text-cyan-400" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </Link>

          <Link href="/welcome?preview=1" className="block">
            <Card className="shadow-xl border border-purple-500/15 bg-slate-900/50 backdrop-blur group hover:border-purple-500/40 transition-all cursor-pointer h-full">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-[10px] uppercase tracking-wider font-bold text-purple-400/90">Onboarding</p>
                    <h3 className="text-lg font-black text-white mt-1 group-hover:text-purple-300 transition-colors leading-tight">Vista Registro</h3>
                  </div>
                  <div className="p-2 bg-purple-500/10 rounded-lg border border-purple-500/20">
                    <Eye className="w-5 h-5 text-purple-400" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Columna Izquierda: Requieren Atención y Pendientes */}
          <div className="lg:col-span-2 space-y-8">
            
            {/* Monitor de Duelos en Tiempo Real */}
            <DuelMonitor />

            {/* Envíos Pendientes (Prioridad Alta) */}
            <Card className="border border-white/10 bg-slate-900 shadow-xl">
              <CardHeader className="pb-3 border-b border-white/5 bg-slate-900/50 flex flex-row items-center justify-between">
                <CardTitle className="text-lg font-bold flex items-center gap-2 text-orange-400">
                  <FileClock className="w-5 h-5" />
                  Envíos Pendientes de Revisión
                </CardTitle>
                <Button variant="ghost" size="sm" asChild className="text-xs text-orange-400 hover:text-orange-300 hover:bg-orange-500/10">
                  <Link href="/admin/calificar">
                    Ver todo
                  </Link>
                </Button>
              </CardHeader>
              <CardContent className="p-0">
                {recentSubmissions.length === 0 ? (
                  <div className="p-8 text-center text-slate-500">
                    <BadgeCheck className="w-12 h-12 mx-auto mb-3 text-green-500/30" />
                    <p>¡Todo al día! No hay envíos pendientes.</p>
                  </div>
                ) : (
                  <div className="divide-y divide-white/5">
                    {recentSubmissions.map(sub => (
                      <div key={sub.id} className="p-4 flex items-center justify-between hover:bg-white/5 transition">
                        <div>
                          <p className="font-semibold text-slate-200">{sub.userName}</p>
                          <p className="text-sm text-slate-400">
                            Envió <span className="font-medium text-orange-400">{sub.quizTitle}</span>
                          </p>
                          <p className="text-xs text-slate-500 mt-1">
                            {formatDistanceToNow(parseUTCDate(sub.submittedAt), { addSuffix: true, locale: es })}
                          </p>
                        </div>
                        <Button asChild size="sm" className="bg-orange-500/10 text-orange-400 hover:bg-orange-500/20 border border-orange-500/20">
                          <Link to={`/admin/review/${sub.progressId}`}>
                            Revisar
                          </Link>
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Estudiantes en Riesgo */}
            <Card className="border border-white/10 bg-slate-900 shadow-xl">
              <CardHeader className="pb-3 border-b border-white/5 bg-slate-900/50">
                <CardTitle className="text-lg font-bold flex items-center gap-2 text-red-400">
                  <AlertTriangle className="w-5 h-5" />
                  Requieren Atención (Notas Bajas)
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                {atRiskStudents.length === 0 ? (
                  <div className="p-6 text-center text-slate-500">
                    <p className="text-sm">No se detectaron estudiantes con notas críticas recientemente.</p>
                  </div>
                ) : (
                  <div className="divide-y divide-white/5">
                    {atRiskStudents.map((student, idx) => (
                      <div key={idx} className="p-4 flex items-center justify-between hover:bg-red-500/5 transition">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-red-500/10 flex items-center justify-center text-red-400 font-bold text-sm border border-red-500/20">
                            {student.score}
                          </div>
                          <div>
                            <p className="font-semibold text-slate-200">{student.userName}</p>
                            <p className="text-sm text-red-400">
                              Bajo rendimiento en: {student.quizTitle}
                            </p>
                          </div>
                        </div>

                        <Dialog>
                          <DialogTrigger asChild>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-slate-400 hover:text-white hover:bg-white/5"
                              onClick={() => fetchStudentHistory(student.userId, student.subcategoryId)}
                            >
                              Ver Historial
                            </Button>
                          </DialogTrigger>
                          <DialogContent className="bg-slate-900 border-white/10 text-slate-200 max-w-2xl">
                            <DialogHeader>
                              <DialogTitle>Historial de {student.userName}</DialogTitle>
                              <DialogDescription className="text-slate-400">
                                Detalles de los intentos del estudiante en esta evaluación.
                              </DialogDescription>
                            </DialogHeader>
                            <div className="mt-4">
                              <h4 className="text-sm font-medium text-slate-400 mb-3">
                                Intentos en esta subcategoría:
                              </h4>
                              {isLoadingHistory ? (
                                <div className="text-center py-8 text-slate-500">Cargando historial...</div>
                              ) : selectedStudentHistory.length === 0 ? (
                                <div className="text-center py-8 text-slate-500">No hay historial disponible.</div>
                              ) : (
                                <div className="space-y-3">
                                  {selectedStudentHistory.map((history) => (
                                    <div key={history.progressId} className="flex items-center justify-between p-3 rounded-lg bg-white/5 border border-white/5">
                                      <div>
                                        <p className="font-medium text-slate-200">{history.quizTitle}</p>
                                        <p className="text-xs text-slate-500">
                                          {formatDistanceToNow(parseUTCDate(history.completedAt), { addSuffix: true, locale: es })}
                                        </p>
                                      </div>
                                      <div className="flex items-center gap-4">
                                        <span className={`text-sm font-bold px-2 py-1 rounded ${history.score <= 7.0 ? 'bg-red-500/20 text-red-400' : 'bg-green-500/20 text-green-400'
                                          }`}>
                                          Nota: {history.score}
                                        </span>
                                        <Button asChild size="sm" className="bg-blue-500/10 text-blue-400 hover:bg-blue-500/20 border border-blue-500/20">
                                          <Link to={`/admin/quiz-results/${history.progressId}`}>
                                            Ver Detalles
                                          </Link>
                                        </Button>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          </DialogContent>
                        </Dialog>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

          </div>

          {/* Columna Derecha: Actividad Reciente y Accesos Rápidos */}
          <div className="space-y-8">

            {/* Simulador de Celebraciones (Herramienta de Desarrollo) */}
            <Card className="border border-amber-500/30 bg-slate-900 shadow-xl overflow-hidden relative">
              {/* Dev accent bar */}
              <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-amber-500 to-yellow-500" />
              <CardHeader className="pb-3 border-b border-white/5 bg-slate-900/50 flex flex-row items-center gap-2">
                <Wand2 className="w-5 h-5 text-amber-400" />
                <div>
                  <CardTitle className="text-sm font-black text-slate-100 uppercase tracking-wider">
                    Simulador de Logros
                  </CardTitle>
                  <p className="text-[10px] text-amber-500 font-bold uppercase tracking-wider">
                    Developer Mode
                  </p>
                </div>
              </CardHeader>
              <CardContent className="p-4 space-y-4">
                <p className="text-xs text-slate-400 leading-relaxed">
                  Detona la celebración de manera realista para tu usuario. Se agregarán 1000 créditos a tu cuenta y serás redirigido para iniciar la experiencia completa de logros, créditos y el Cofre del Tesoro:
                </p>
                <div className="flex flex-col gap-2">
                  <Button
                    onClick={() => handleSimulateMap(1)}
                    className="w-full justify-between bg-gradient-to-r from-amber-500 to-yellow-600 text-slate-950 hover:from-amber-600 hover:to-yellow-700 font-black text-xs uppercase tracking-wider shadow-lg shadow-amber-500/10"
                  >
                    <span>Simular Aritmética 🏆</span>
                    <Trophy className="w-4 h-4" />
                  </Button>
                  <Button
                    onClick={() => handleSimulateMap(2)}
                    className="w-full justify-between bg-gradient-to-r from-purple-500 to-indigo-600 text-white hover:from-purple-600 hover:to-indigo-700 font-black text-xs uppercase tracking-wider shadow-lg shadow-purple-500/10"
                  >
                    <span>Simular Álgebra 🏆</span>
                    <Trophy className="w-4 h-4" />
                  </Button>
                  <Button
                    onClick={() => handleSimulateMap(4)}
                    className="w-full justify-between bg-gradient-to-r from-emerald-500 to-teal-600 text-white hover:from-emerald-600 hover:to-teal-700 font-black text-xs uppercase tracking-wider shadow-lg shadow-emerald-500/10"
                  >
                    <span>Simular Cálculo Diferencial 🏆</span>
                    <Trophy className="w-4 h-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Actividad Reciente */}
            <Card className="border border-white/10 bg-slate-900 shadow-xl">
              <CardHeader className="pb-3 border-b border-white/5">
                <CardTitle className="text-lg font-bold flex items-center gap-2 text-slate-200">
                  <Activity className="w-5 h-5 text-blue-400" />
                  Actividad Reciente
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                {recentActivity.length === 0 ? (
                  <div className="p-6 text-center text-slate-500">
                    <p>No hay actividad reciente registrada.</p>
                  </div>
                ) : (
                  <div className="divide-y divide-white/5">
                    {recentActivity.map((act) => (
                      <div key={act.id} className="p-3 hover:bg-white/5 transition">
                        <div className="flex justify-between items-start mb-1">
                          <span className="font-medium text-sm text-slate-200">{act.userName}</span>
                          <span className="text-xs text-slate-500 whitespace-nowrap ml-2">
                            {formatDistanceToNow(parseUTCDate(act.completedAt), { locale: es })}
                          </span>
                        </div>
                        <p className="text-sm text-slate-400 leading-snug">
                          Completó <span className="text-slate-300 font-medium">{act.quizTitle}</span>
                        </p>
                        {act.score !== null && (
                          <div className="mt-2 flex items-center gap-2">
                            <span className={`text-xs px-2 py-0.5 rounded-full font-medium border ${act.score >= 80 ? 'bg-green-500/10 text-green-400 border-green-500/20' :
                              act.score >= 60 ? 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20' :
                                'bg-red-500/10 text-red-400 border-red-500/20'
                              }`}>
                              Nota: {act.score}
                            </span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Accesos Rápidos a Materias (Collapsible, Blue Theme) */}
            <Card className="border border-blue-500/20 bg-slate-900 shadow-xl overflow-hidden transition-all duration-300">
              <CardHeader 
                className="p-4 cursor-pointer hover:bg-white/5 transition-colors select-none flex flex-row items-center justify-between"
                onClick={() => setIsSubjectsExpanded(!isSubjectsExpanded)}
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-blue-500/10 rounded-lg">
                    <PlayCircle className="w-4 h-4 text-blue-400" />
                  </div>
                  <CardTitle className="text-base font-bold text-slate-100">
                    Materias (Mapas)
                  </CardTitle>
                </div>
                <motion.div
                  animate={{ rotate: isSubjectsExpanded ? 180 : 0 }}
                  transition={{ type: "spring", stiffness: 300, damping: 20 }}
                >
                  <ChevronDown className="w-4 h-4 text-slate-500" />
                </motion.div>
              </CardHeader>

              <AnimatePresence>
                {isSubjectsExpanded && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.3, ease: "easeInOut" }}
                  >
                    <CardContent className="p-4 pt-0 border-t border-white/5">
                      <div className="space-y-1 mt-3">
                        {categories.map(cat => (
                          <div key={cat.id} className="flex items-center justify-between p-2 hover:bg-blue-500/5 rounded-md transition group border border-transparent hover:border-blue-500/10">
                            <Link to={`/category/${cat.id}`} className="font-medium text-sm text-slate-300 group-hover:text-blue-400 flex-1 truncate mr-2" title={cat.name}>
                              {cat.name}
                            </Link>
                            <div className="flex items-center gap-1 shrink-0">
                              {cat.youtubeLink ? (
                                <a
                                  href={cat.youtubeLink}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  title="Ver videos en YouTube"
                                  className="text-slate-500 hover:text-red-400 transition-colors p-1.5 rounded-md hover:bg-red-500/10"
                                >
                                  <Youtube className="w-4 h-4" />
                                </a>
                              ) : (
                                <span className="w-7"></span>
                              )}
                              <Link
                                to={`/training/${cat.id}`}
                                title="Ir a Entrenamiento"
                                className="text-slate-500 hover:text-blue-400 transition-colors p-1.5 rounded-md hover:bg-blue-500/10"
                              >
                                <PlayCircle className="w-4 h-4" />
                              </Link>
                            </div>
                          </div>
                        ))}
                      </div>
                      <div className="mt-4 pt-4 border-t border-white/10 space-y-3">
                        <Link to="/admin/challenge-manager">
                          <Button className="w-full justify-between bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold shadow-lg shadow-amber-500/20">
                            Retos Grupales
                            <Sword className="w-4 h-4 ml-2" />
                          </Button>
                        </Link>
                        <Link to="/admin/ai-quizzes">
                          <Button variant="outline" className="w-full justify-between bg-amber-500/10 text-amber-400 hover:bg-amber-500/20 hover:text-amber-300 border-amber-500/20 shadow-lg shadow-amber-500/5">
                            Cuestionarios IA
                            <Wand2 className="w-4 h-4 ml-2" />
                          </Button>
                        </Link>
                        <Link to="/admin/users">
                          <Button variant="outline" className="w-full justify-between bg-slate-800 text-slate-200 hover:bg-slate-700 hover:text-white border-slate-700">
                            Gestionar Usuarios
                            <Users className="w-4 h-4 ml-2" />
                          </Button>
                        </Link>
                      </div>
                    </CardContent>
                  </motion.div>
                )}
              </AnimatePresence>
            </Card>

          </div>
        </div>

        {/* ── Panel: Clave de Anulación de Respuesta ──────────────────────── */}
        <Card className="border border-red-500/20 bg-slate-900/60 shadow-xl">
          <CardHeader className="pb-3 border-b border-white/5">
            <CardTitle className="text-sm font-bold flex items-center gap-2 text-red-400">
              <KeyRound className="w-4 h-4" />
              Clave de Anulación de Respuestas
            </CardTitle>
            <p className="text-xs text-slate-500 mt-1">
              Atajo: <kbd className="px-1.5 py-0.5 rounded bg-slate-800 border border-white/15 text-slate-300 text-[10px] font-mono">Ctrl+Shift+R</kbd> en PC o mantener presionado el número de la pregunta en móvil.
              La clave es requerida para confirmar la anulación.
            </p>
          </CardHeader>
          <CardContent className="p-4 space-y-3">
            <div className="space-y-1.5">
              <Label className="text-xs text-slate-400 flex items-center gap-1.5">
                <KeyRound className="w-3 h-3" />
                Clave actual / nueva clave
              </Label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Input
                    type={showCurrentCode ? "text" : "password"}
                    value={newResetCode}
                    onChange={(e) => {
                      setNewResetCode(e.target.value);
                      setCodeError(null);
                      setCodeSaved(false);
                    }}
                    onFocus={() => { if (currentResetCode === null) fetchCurrentCode(); }}
                    onKeyDown={(e) => { if (e.key === "Enter" && newResetCode.trim()) handleSaveCode(); }}
                    placeholder="Escribe la nueva clave..."
                    className="bg-slate-800 border-white/15 text-slate-100 placeholder:text-slate-500 pr-9 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentCode(p => !p)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 transition-colors"
                    tabIndex={-1}
                  >
                    {showCurrentCode
                      ? <EyeOff className="w-3.5 h-3.5" />
                      : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
                <Button
                  size="sm"
                  onClick={handleSaveCode}
                  disabled={!newResetCode.trim() || isSavingCode || newResetCode.trim() === currentResetCode}
                  className="bg-red-600/80 hover:bg-red-600 text-white border border-red-500/50 shrink-0 px-3"
                >
                  {isSavingCode ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : codeSaved ? (
                    <Check className="w-3.5 h-3.5 text-green-400" />
                  ) : (
                    <RotateCcw className="w-3.5 h-3.5" />
                  )}
                </Button>
              </div>
              {codeError && (
                <p className="text-xs text-red-400">{codeError}</p>
              )}
              {codeSaved && (
                <p className="text-xs text-green-400 flex items-center gap-1">
                  <Check className="w-3 h-3" /> Clave actualizada correctamente.
                </p>
              )}
            </div>
            <p className="text-[11px] text-slate-600 leading-relaxed">
              ⚠️ La clave se reinicia al valor por defecto si el servidor se reinicia.
              Comparte el atajo (o mantener presionado el número en móvil) y la clave solo con los estudiantes que lo necesiten.
            </p>
          </CardContent>
        </Card>

      </div>
    </div>
  );
};

export default AdminDashboard;