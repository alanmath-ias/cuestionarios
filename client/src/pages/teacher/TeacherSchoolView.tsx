import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { useSmartBack } from "@/lib/smart-back";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Building2, Users, GraduationCap, BookOpen, Download, Copy, Loader2, ArrowLeft } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function TeacherSchoolView() {
  const { toast } = useToast();
  const goBack = useSmartBack("/teacher");
  const { data, isLoading, error } = useQuery<any>({
    queryKey: ["/api/teacher/school-overview"],
    retry: false,
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-indigo-400" />
      </div>
    );
  }

  if (error || !data?.school) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-4">
        <Card className="max-w-md bg-slate-900 border-white/10">
          <CardContent className="p-8 text-center space-y-3">
            <Building2 className="h-10 w-10 text-slate-500 mx-auto" />
            <h2 className="text-xl font-bold">Vista exclusiva para Coordinadores</h2>
            <p className="text-sm text-slate-400">
              Esta sección está disponible solo para coordinadores académicos vinculados a una institución.
            </p>
            <Link href="/teacher">
              <Button className="bg-cyan-600 hover:bg-cyan-500 mt-2">Volver al panel</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  const { school, teachers = [], classrooms = [], uniqueStudents = 0 } = data;

  const exportCsv = () => {
    const headers = ["Grupo", "Profesor", "Grado", "Codigo", "Estudiantes", "Promedio"];
    const rows = classrooms.map((c: any) => [
      `"${String(c.name || "").replace(/"/g, '""')}"`,
      `"${String(c.teacherName || "").replace(/"/g, '""')}"`,
      `"${String(c.grade || "").replace(/"/g, '""')}"`,
      c.joinCode || "",
      c.studentCount ?? 0,
      c.avgScore ?? "",
    ]);
    const csv = "\uFEFF" + [headers.join(","), ...rows.map((r: any[]) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `reporte-${school.name.replace(/\s+/g, "-")}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const copyInvite = () => {
    const url = `${window.location.origin}/join-school/${school.teacherJoinCode}`;
    navigator.clipboard.writeText(url);
    toast({ title: "Enlace docente copiado", description: url });
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-4 md:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" onClick={goBack} className="text-slate-400 hover:text-white" title="Volver">
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
              <h1 className="text-2xl md:text-3xl font-black text-white flex items-center gap-2">
                <Building2 className="h-7 w-7 text-indigo-400" />
                {school.name}
              </h1>
              <p className="text-sm text-slate-400">Vista de Coordinación Académica (solo lectura)</p>
            </div>
          </div>
          <Button onClick={exportCsv} className="bg-indigo-600 hover:bg-indigo-500">
            <Download className="h-4 w-4 mr-2" /> Exportar CSV
          </Button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="bg-slate-900/70 border-white/10">
            <CardContent className="p-4 flex items-center justify-between">
              <div>
                <p className="text-xs text-slate-400 uppercase font-bold">Profesores</p>
                <p className="text-2xl font-black text-white mt-1">{teachers.length}</p>
              </div>
              <GraduationCap className="h-7 w-7 text-cyan-400" />
            </CardContent>
          </Card>
          <Card className="bg-slate-900/70 border-white/10">
            <CardContent className="p-4 flex items-center justify-between">
              <div>
                <p className="text-xs text-slate-400 uppercase font-bold">Alumnos Únicos</p>
                <p className="text-2xl font-black text-white mt-1">{uniqueStudents}</p>
              </div>
              <Users className="h-7 w-7 text-emerald-400" />
            </CardContent>
          </Card>
          <Card className="bg-slate-900/70 border-white/10">
            <CardContent className="p-4 flex items-center justify-between">
              <div>
                <p className="text-xs text-slate-400 uppercase font-bold">Grupos Activos</p>
                <p className="text-2xl font-black text-white mt-1">{classrooms.length}</p>
              </div>
              <BookOpen className="h-7 w-7 text-amber-400" />
            </CardContent>
          </Card>
          <Card className="bg-indigo-950/40 border-indigo-500/30">
            <CardContent className="p-4 flex items-center justify-between">
              <div>
                <p className="text-[10px] text-indigo-300 uppercase font-bold">Código Docentes</p>
                <p className="text-lg font-mono font-black text-white mt-1">{school.teacherJoinCode}</p>
              </div>
              <Button size="icon" variant="ghost" onClick={copyInvite} className="text-indigo-300">
                <Copy className="h-4 w-4" />
              </Button>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="bg-slate-900/70 border-white/10">
            <CardHeader>
              <CardTitle className="text-lg text-white">Equipo Docente</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {teachers.map((t: any) => (
                <div key={t.id} className="flex items-center justify-between p-3 rounded-lg bg-slate-950/60 border border-white/5">
                  <div>
                    <div className="font-semibold text-white flex items-center gap-2">
                      {t.name}
                      {t.isSchoolCoordinator && <Badge className="bg-amber-500/20 text-amber-300 text-[10px]">Coordinador</Badge>}
                    </div>
                    <div className="text-xs text-slate-400">{t.email}</div>
                  </div>
                  <div className="text-right text-xs text-slate-300">
                    <div>{t.classroomCount} grupos</div>
                    <div className="text-slate-400">{t.studentCount} alumnos</div>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className="bg-slate-900/70 border-white/10">
            <CardHeader>
              <CardTitle className="text-lg text-white">Grupos Institucionales</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {classrooms.map((c: any) => (
                <div key={c.id} className="flex items-center justify-between p-3 rounded-lg bg-slate-950/60 border border-white/5">
                  <div>
                    <div className="font-semibold text-white">{c.name}</div>
                    <div className="text-xs text-slate-400">
                      Profe: {c.teacherName}{c.grade ? ` · Grado ${c.grade}` : ""}
                    </div>
                  </div>
                  <div className="text-right">
                    <Badge variant="outline" className="border-white/10 text-slate-300">{c.studentCount} alum.</Badge>
                    {c.avgScore != null && (
                      <div className="text-xs text-emerald-300 mt-1">Prom: {c.avgScore}</div>
                    )}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
