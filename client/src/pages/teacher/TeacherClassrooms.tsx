import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Link } from "wouter";
import QRCode from "qrcode";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { TooltipProvider } from "@/components/ui/tooltip";
import { TeacherHint, formatGradeLabel, resolveClassroomMaps } from "@/components/teacher/TeacherHint";
import { ClassroomFormDialog } from "@/components/teacher/ClassroomFormDialog";
import { useSmartBack } from "@/lib/smart-back";
import { FULL_MAP_TOKEN } from "@shared/subject-grades";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Plus,
  Users,
  Copy,
  QrCode,
  Download,
  RefreshCw,
  ArrowRight,
  Loader2,
  BookOpen,
  ArrowLeft,
  Archive,
  Pencil,
} from "lucide-react";

export default function TeacherClassrooms() {
  const { toast } = useToast();
  const goBack = useSmartBack("/teacher");
  const [createOpen, setCreateOpen] = useState(false);
  const [editingClassroom, setEditingClassroom] = useState<any>(null);
  const [qrClassroom, setQrClassroom] = useState<any>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string>("");

  const { data, isLoading } = useQuery<any>({
    queryKey: ["/api/teacher/classrooms"],
  });

  const { data: categories = [] } = useQuery<any[]>({
    queryKey: ["/api/categories"],
  });

  const classrooms: any[] = data?.classrooms || [];
  const profile = data?.profile;

  useEffect(() => {
    if (!qrClassroom) {
      setQrDataUrl("");
      return;
    }
    const url = `${window.location.origin}/join/${qrClassroom.joinCode}`;
    QRCode.toDataURL(url, { width: 320, margin: 2, color: { dark: "#0f172a", light: "#ffffff" } })
      .then(setQrDataUrl)
      .catch(() => setQrDataUrl(""));
  }, [qrClassroom]);

  const regenMutation = useMutation({
    mutationFn: async (id: number) => apiRequest("POST", `/api/teacher/classrooms/${id}/regenerate-code`),
    onSuccess: (_data, id) => {
      queryClient.invalidateQueries({ queryKey: ["/api/teacher/classrooms"] });
      queryClient.invalidateQueries({ queryKey: ["/api/teacher/dashboard"] });
      queryClient.invalidateQueries({ queryKey: [`/api/teacher/classrooms/${id}/detail`] });
      toast({ title: "Código regenerado" });
    },
  });

  const archiveMutation = useMutation({
    mutationFn: async (id: number) => apiRequest("DELETE", `/api/teacher/classrooms/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/teacher/classrooms"] });
      queryClient.invalidateQueries({ queryKey: ["/api/teacher/dashboard"] });
      toast({ title: "Grupo archivado", description: "Los cupos de sus estudiantes exclusivos se han liberado." });
    },
  });

  const copyLink = (code: string) => {
    const url = `${window.location.origin}/join/${code}`;
    navigator.clipboard.writeText(url);
    toast({ title: "Enlace copiado", description: url });
  };

  const downloadQr = () => {
    if (!qrDataUrl || !qrClassroom) return;
    const a = document.createElement("a");
    a.href = qrDataUrl;
    a.download = `QR-${qrClassroom.joinCode}.png`;
    a.click();
  };

  return (
    <TooltipProvider delayDuration={450}>
    <div className="min-h-screen bg-slate-950 text-slate-100 p-4 md:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" onClick={goBack} className="text-slate-400 hover:text-white" title="Volver">
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
              <h1 className="text-2xl md:text-3xl font-black text-white flex items-center gap-2">
                <BookOpen className="h-7 w-7 text-cyan-400" />
                Mis Grupos
              </h1>
              <p className="text-sm text-slate-400">
                {profile
                  ? (() => {
                      const allowedGrades = profile.effectiveAllowedCategoryGrades as Record<string, string[]> | null | undefined;
                      const catSummary =
                        allowedGrades && Object.keys(allowedGrades).length > 0
                          ? (() => {
                              const allTokens = Object.values(allowedGrades).flat().map((t) => String(t).trim()).filter(Boolean);
                              const hasFull = allTokens.some((t) => t.toLowerCase() === FULL_MAP_TOKEN);
                              const uniq = Array.from(
                                new Set(allTokens.filter((t) => t.toLowerCase() !== FULL_MAP_TOKEN))
                              ).sort((a, b) => Number(a) - Number(b));
                              if (uniq.length > 0) {
                                return hasFull
                                  ? `Plan: Súper + Grado ${uniq.map((g) => `${g}°`).join(", ")}`
                                  : `Plan: Grado ${uniq.map((g) => `${g}°`).join(", ")}`;
                              }
                              return "Plan: Súper Mapa";
                            })()
                          : `Materia${profile.effectiveMaxCategories === 1 ? "" : "s"} asignable${profile.effectiveMaxCategories === 1 ? "" : "s"}: ${profile.effectiveMaxCategories ?? "∞"}`;
                      return `Grupos: ${profile.usedClassrooms}/${profile.effectiveMaxClassrooms ?? "∞"} · ${catSummary}`;
                    })()
                  : "Gestiona tus salones y códigos de inscripción."}
              </p>
            </div>
          </div>
          <Button onClick={() => setCreateOpen(true)} className="bg-cyan-600 hover:bg-cyan-500">
            <Plus className="h-4 w-4 mr-2" /> Nuevo Grupo
          </Button>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="h-8 w-8 animate-spin text-cyan-400" />
          </div>
        ) : classrooms.length === 0 ? (
          <Card className="bg-slate-900/60 border-white/10">
            <CardContent className="py-16 text-center space-y-3 text-slate-400">
              <BookOpen className="h-12 w-12 mx-auto text-slate-600" />
              <p>Aún no has creado ningún grupo.</p>
              <Button onClick={() => setCreateOpen(true)} className="bg-cyan-600 hover:bg-cyan-500">
                Crear mi primer grupo
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {classrooms.map((c) => {
              const clsMaps = resolveClassroomMaps(c, categories, profile);
              return (
              <Card key={c.id} className="bg-slate-900/70 border-white/10 hover:border-cyan-500/40 transition flex flex-col">
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <CardTitle className="text-lg text-white truncate">{c.name}</CardTitle>
                      <p className="text-xs text-slate-400 mt-0.5">
                        {c.grade ? formatGradeLabel(c.grade) : "Sin grado especificado"}
                        {c.schoolName ? ` · ${c.schoolName}` : ""}
                      </p>
                      {clsMaps.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-2">
                          {clsMaps.map((m) => (
                            <TeacherHint
                              key={m.scopeKey}
                              content={
                                m.isCustomized
                                  ? `Abrir la versión adaptada de ${c.name} (${m.statusLabel}). El Mapa Oficial sigue completo.`
                                  : `Abrir ${m.label} (mapa completo, sin personalizar aún).`
                              }
                            >
                              <Link href={m.studentViewHref} className="inline-flex">
                                <span
                                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-bold border transition cursor-pointer ${
                                    m.isCustomized
                                      ? "bg-teal-500/20 border-teal-400/45 text-teal-200 hover:bg-teal-500/30 hover:text-white"
                                      : "bg-emerald-500/15 border-emerald-400/35 text-emerald-200 hover:bg-emerald-500/25 hover:text-white"
                                  }`}
                                >
                                  <BookOpen className="h-2.5 w-2.5 shrink-0" />
                                  <span>{m.label}</span>
                                  {m.isCustomized && (
                                    <span className="text-[9.5px] px-1 rounded bg-teal-950/80 text-teal-300 border border-teal-400/30">
                                      {m.statusLabel}
                                    </span>
                                  )}
                                </span>
                              </Link>
                            </TeacherHint>
                          ))}
                        </div>
                      )}
                    </div>
                    {c.pendingCount > 0 && (
                      <Badge className="bg-amber-500/20 text-amber-300 shrink-0">{c.pendingCount} pend.</Badge>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="space-y-4 flex-1 flex flex-col justify-between">
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-2 text-center text-sm">
                      <div className="bg-slate-950/60 rounded-lg p-2 border border-white/5">
                        <div className="font-bold text-white flex items-center justify-center gap-1">
                          <Users className="h-3.5 w-3.5 text-emerald-400" /> {c.studentCount}
                        </div>
                        <div className="text-[10px] text-slate-400 uppercase">Estudiantes</div>
                      </div>
                      <div className="bg-slate-950/60 rounded-lg p-2 border border-white/5">
                        <div className="font-bold text-white">{c.assignmentCount}</div>
                        <div className="text-[10px] text-slate-400 uppercase">Actividades</div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between bg-cyan-950/30 border border-cyan-500/20 rounded-lg px-3 py-2">
                      <div>
                        <div className="text-[10px] uppercase font-bold text-cyan-300">Código</div>
                        <div className="font-mono text-sm text-white">{c.joinCode}</div>
                      </div>
                      <div className="flex gap-1">
                        <TeacherHint content="Copiar enlace de invitación para compartir por WhatsApp o classroom.">
                          <Button size="icon" variant="ghost" className="h-7 w-7 text-cyan-300" onClick={() => copyLink(c.joinCode)}>
                            <Copy className="h-3.5 w-3.5" />
                          </Button>
                        </TeacherHint>
                        <TeacherHint content="Mostrar o descargar código QR para proyectar en clase.">
                          <Button size="icon" variant="ghost" className="h-7 w-7 text-cyan-300" onClick={() => setQrClassroom(c)}>
                            <QrCode className="h-3.5 w-3.5" />
                          </Button>
                        </TeacherHint>
                        <TeacherHint content="Generar un nuevo código e invalidar el anterior.">
                          <Button size="icon" variant="ghost" className="h-7 w-7 text-slate-400" onClick={() => regenMutation.mutate(c.id)}>
                            <RefreshCw className="h-3.5 w-3.5" />
                          </Button>
                        </TeacherHint>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/5">
                    <div className="flex items-center gap-1">
                      <TeacherHint content="Editar nombre, grado y los mapas (materias/grados) asignados a este grupo.">
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-8 w-8 text-slate-300 hover:text-cyan-300"
                          onClick={() => setEditingClassroom(c)}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                      </TeacherHint>
                      <TeacherHint content="Archivar este grupo y liberar los cupos de sus alumnos exclusivos.">
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-8 w-8 text-slate-400 hover:text-red-400"
                          onClick={() => {
                            if (confirm(`¿Archivar "${c.name}"? Se liberarán los cupos de sus alumnos exclusivos.`)) {
                              archiveMutation.mutate(c.id);
                            }
                          }}
                        >
                          <Archive className="h-4 w-4" />
                        </Button>
                      </TeacherHint>
                    </div>
                    <Link href={`/teacher/classrooms/${c.id}`}>
                      <Button size="sm" className="bg-cyan-600/90 hover:bg-cyan-500">
                        Abrir grupo <ArrowRight className="h-3.5 w-3.5 ml-1.5" />
                      </Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
              );
            })}
          </div>
        )}

        {/* Create / Edit Classroom Dialogs */}
        <ClassroomFormDialog
          open={createOpen}
          onOpenChange={setCreateOpen}
          mode="create"
          categories={categories}
          profile={profile}
          isTeacherRole={Boolean(profile)}
        />
        <ClassroomFormDialog
          open={!!editingClassroom}
          onOpenChange={(o) => !o && setEditingClassroom(null)}
          mode="edit"
          classroom={editingClassroom}
          categories={categories}
          profile={profile}
          isTeacherRole={Boolean(profile)}
        />

        {/* QR Dialog */}
        <Dialog open={!!qrClassroom} onOpenChange={(o) => !o && setQrClassroom(null)}>
          <DialogContent className="bg-slate-900 border-white/10 text-white max-w-sm text-center">
            <DialogHeader className="pr-8">
              <DialogTitle>{qrClassroom?.name}</DialogTitle>
              <DialogDescription className="text-slate-400">
                Proyecta o imprime este QR para que tus estudiantes se unan en segundos.
              </DialogDescription>
            </DialogHeader>
            <div className="flex flex-col items-center gap-3 py-3">
              {qrDataUrl ? (
                <img src={qrDataUrl} alt="QR de clase" className="w-60 h-60 rounded-xl bg-white p-2 shadow-xl" />
              ) : (
                <Loader2 className="h-8 w-8 animate-spin text-cyan-400 my-12" />
              )}
              <div className="font-mono text-2xl font-black tracking-wider text-cyan-300">
                {qrClassroom?.joinCode}
              </div>
              <p className="text-xs text-slate-400 break-all">
                {qrClassroom ? `${window.location.origin}/join/${qrClassroom.joinCode}` : ""}
              </p>
              <div className="flex gap-2 w-full pt-2">
                <Button variant="outline" className="flex-1 border-white/15" onClick={() => qrClassroom && copyLink(qrClassroom.joinCode)}>
                  <Copy className="h-4 w-4 mr-1.5" /> Copiar
                </Button>
                <Button className="flex-1 bg-cyan-600 hover:bg-cyan-500" onClick={downloadQr} disabled={!qrDataUrl}>
                  <Download className="h-4 w-4 mr-1.5" /> Descargar PNG
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
    </TooltipProvider>
  );
}
