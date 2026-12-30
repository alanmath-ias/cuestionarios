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
} from "lucide-react";

export default function TeacherClassrooms() {
  const { toast } = useToast();
  const [createOpen, setCreateOpen] = useState(false);
  const [qrClassroom, setQrClassroom] = useState<any>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [form, setForm] = useState({
    name: "",
    description: "",
    grade: "",
    defaultCategoryIds: [] as number[],
    requiresApproval: false,
  });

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

  const createMutation = useMutation({
    mutationFn: async () => apiRequest("POST", "/api/teacher/classrooms", form),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/teacher/classrooms"] });
      queryClient.invalidateQueries({ queryKey: ["/api/teacher/dashboard"] });
      setCreateOpen(false);
      setForm({ name: "", description: "", grade: "", defaultCategoryIds: [], requiresApproval: false });
      toast({ title: "Grupo creado", description: "Comparte el código o QR con tus estudiantes." });
    },
    onError: (err: any) => {
      toast({ title: "Error", description: err?.message || "No se pudo crear el grupo.", variant: "destructive" });
    },
  });

  const regenMutation = useMutation({
    mutationFn: async (id: number) => apiRequest("POST", `/api/teacher/classrooms/${id}/regenerate-code`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/teacher/classrooms"] });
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

  const toggleCategory = (catId: number) => {
    setForm((prev) => ({
      ...prev,
      defaultCategoryIds: prev.defaultCategoryIds.includes(catId)
        ? prev.defaultCategoryIds.filter((x) => x !== catId)
        : [...prev.defaultCategoryIds, catId],
    }));
  };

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
    <div className="min-h-screen bg-slate-950 text-slate-100 p-4 md:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link href="/teacher">
              <Button variant="ghost" size="icon" className="text-slate-400 hover:text-white">
                <ArrowLeft className="h-5 w-5" />
              </Button>
            </Link>
            <div>
              <h1 className="text-2xl md:text-3xl font-black text-white flex items-center gap-2">
                <BookOpen className="h-7 w-7 text-cyan-400" />
                Mis Grupos
              </h1>
              <p className="text-sm text-slate-400">
                {profile
                  ? `Grupos: ${profile.usedClassrooms}/${profile.effectiveMaxClassrooms ?? "∞"} · Materias asignables: ${profile.effectiveMaxCategories ?? "∞"}`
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
            {classrooms.map((c) => (
              <Card key={c.id} className="bg-slate-900/70 border-white/10 hover:border-cyan-500/40 transition flex flex-col">
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <CardTitle className="text-lg text-white">{c.name}</CardTitle>
                      <p className="text-xs text-slate-400 mt-0.5">
                        {c.grade ? `Grado ${c.grade}` : "Sin grado especificado"}
                        {c.schoolName ? ` · ${c.schoolName}` : ""}
                      </p>
                    </div>
                    {c.pendingCount > 0 && (
                      <Badge className="bg-amber-500/20 text-amber-300">{c.pendingCount} pend.</Badge>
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
                        <Button size="icon" variant="ghost" className="h-7 w-7 text-cyan-300" onClick={() => copyLink(c.joinCode)} title="Copiar enlace">
                          <Copy className="h-3.5 w-3.5" />
                        </Button>
                        <Button size="icon" variant="ghost" className="h-7 w-7 text-cyan-300" onClick={() => setQrClassroom(c)} title="Ver código QR">
                          <QrCode className="h-3.5 w-3.5" />
                        </Button>
                        <Button size="icon" variant="ghost" className="h-7 w-7 text-slate-400" onClick={() => regenMutation.mutate(c.id)} title="Regenerar código">
                          <RefreshCw className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/5">
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-8 w-8 text-slate-400 hover:text-red-400"
                      title="Archivar grupo"
                      onClick={() => {
                        if (confirm(`¿Archivar "${c.name}"? Se liberarán los cupos de sus alumnos exclusivos.`)) {
                          archiveMutation.mutate(c.id);
                        }
                      }}
                    >
                      <Archive className="h-4 w-4" />
                    </Button>
                    <Link href={`/teacher/classrooms/${c.id}`}>
                      <Button size="sm" className="bg-cyan-600/90 hover:bg-cyan-500">
                        Abrir grupo <ArrowRight className="h-3.5 w-3.5 ml-1.5" />
                      </Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Create Classroom Dialog */}
        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogContent className="bg-slate-900 border-white/10 text-white max-w-lg max-h-[85vh] overflow-y-auto">
            <DialogHeader className="pr-10">
              <DialogTitle>Crear Nuevo Grupo</DialogTitle>
              <DialogDescription className="text-slate-400">
                Los estudiantes que ingresen con el código recibirán automáticamente estas materias.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-3 py-2">
              <div>
                <Label>Nombre del grupo *</Label>
                <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Ej: Álgebra 8°A" className="bg-slate-950 border-white/10 mt-1" />
              </div>
              <div>
                <Label>Grado / Nivel</Label>
                <Input value={form.grade} onChange={(e) => setForm({ ...form, grade: e.target.value })} placeholder="Ej: 8, 9, Universitario" className="bg-slate-950 border-white/10 mt-1" />
              </div>
              <div>
                <Label>Descripción</Label>
                <Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={2} className="bg-slate-950 border-white/10 mt-1" />
              </div>
              <div>
                <Label>Materias por defecto para el grupo</Label>
                <div className="grid grid-cols-2 gap-1.5 mt-2 max-h-44 overflow-y-auto p-2 bg-slate-950 rounded-lg border border-white/10">
                  {categories.map((cat: any) => {
                    const selected = form.defaultCategoryIds.includes(cat.id);
                    return (
                      <button
                        type="button"
                        key={cat.id}
                        onClick={() => toggleCategory(cat.id)}
                        className={`text-left text-xs px-2.5 py-1.5 rounded border transition ${
                          selected
                            ? "bg-cyan-500/20 border-cyan-500/50 text-cyan-200 font-semibold"
                            : "bg-slate-900 border-white/5 text-slate-300 hover:border-white/20"
                        }`}
                      >
                        {cat.name}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="flex items-center justify-between pt-1">
                <Label>Requerir aprobación manual para ingresar</Label>
                <Switch checked={form.requiresApproval} onCheckedChange={(v) => setForm({ ...form, requiresApproval: v })} />
              </div>
            </div>
            <DialogFooter>
              <Button variant="ghost" onClick={() => setCreateOpen(false)}>Cancelar</Button>
              <Button onClick={() => createMutation.mutate()} disabled={createMutation.isPending || !form.name.trim()} className="bg-cyan-600 hover:bg-cyan-500">
                {createMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                Crear Grupo
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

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
  );
}
