import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Link } from "wouter";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Building2,
  Plus,
  Users,
  GraduationCap,
  BookOpen,
  Copy,
  RefreshCw,
  Pencil,
  Trash2,
  ShieldCheck,
  Loader2,
  ArrowLeft,
  UserPlus,
} from "lucide-react";

interface SchoolItem {
  id: number;
  name: string;
  contactName?: string | null;
  contactEmail?: string | null;
  contactPhone?: string | null;
  maxTeachers?: number | null;
  maxStudents?: number | null;
  maxCategories?: number | null;
  allowedCategoryIds?: number[] | null;
  teacherJoinCode: string;
  teacherJoinEnabled: boolean;
  subscriptionStatus: string;
  subscriptionEndDate?: string | null;
  notes?: string | null;
  active: boolean;
  teacherCount: number;
  coordinatorCount: number;
  classroomCount: number;
  studentCount: number;
}

const emptyForm = {
  name: "",
  contactName: "",
  contactEmail: "",
  contactPhone: "",
  maxTeachers: "",
  maxStudents: "",
  maxCategories: "",
  subscriptionStatus: "active",
  subscriptionEndDate: "",
  notes: "",
  teacherJoinEnabled: true,
};

export default function AdminSchoolsPage() {
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<SchoolItem | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [selectedSchoolId, setSelectedSchoolId] = useState<number | null>(null);
  const [addTeacherOpen, setAddTeacherOpen] = useState(false);
  const [teacherForm, setTeacherForm] = useState({
    name: "",
    username: "",
    email: "",
    password: "",
    isSchoolCoordinator: false,
  });

  const { data: schools = [], isLoading } = useQuery<SchoolItem[]>({
    queryKey: ["/api/admin/schools"],
  });

  const { data: detail, isLoading: detailLoading } = useQuery<any>({
    queryKey: [`/api/admin/schools/${selectedSchoolId}/detail`],
    enabled: !!selectedSchoolId,
  });

  const saveMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        ...form,
        maxTeachers: form.maxTeachers === "" ? null : Number(form.maxTeachers),
        maxStudents: form.maxStudents === "" ? null : Number(form.maxStudents),
        maxCategories: form.maxCategories === "" ? null : Number(form.maxCategories),
        subscriptionEndDate: form.subscriptionEndDate || null,
      };
      if (editing) {
        return await apiRequest("PATCH", `/api/admin/schools/${editing.id}`, payload);
      }
      return await apiRequest("POST", "/api/admin/schools", payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/schools"] });
      if (editing) queryClient.invalidateQueries({ queryKey: [`/api/admin/schools/${editing.id}/detail`] });
      setDialogOpen(false);
      setEditing(null);
      setForm(emptyForm);
      toast({ title: editing ? "Colegio actualizado" : "Colegio creado", description: "Cambios guardados correctamente." });
    },
    onError: (err: any) => {
      toast({ title: "Error", description: err?.message || "No se pudo guardar el colegio.", variant: "destructive" });
    },
  });

  const regenCodeMutation = useMutation({
    mutationFn: async (id: number) => apiRequest("POST", `/api/admin/schools/${id}/regenerate-code`),
    onSuccess: (_data, id) => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/schools"] });
      queryClient.invalidateQueries({ queryKey: [`/api/admin/schools/${id}/detail`] });
      toast({ title: "Código regenerado", description: "El enlace anterior quedó invalidado." });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => apiRequest("DELETE", `/api/admin/schools/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/schools"] });
      setSelectedSchoolId(null);
      toast({ title: "Colegio eliminado" });
    },
    onError: (err: any) => {
      toast({ title: "Error", description: err?.message || "No se pudo eliminar el colegio.", variant: "destructive" });
    },
  });

  const addTeacherMutation = useMutation({
    mutationFn: async () => apiRequest("POST", `/api/admin/schools/${selectedSchoolId}/teachers`, teacherForm),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/schools"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/teachers"] });
      queryClient.invalidateQueries({ queryKey: [`/api/admin/schools/${selectedSchoolId}/detail`] });
      setAddTeacherOpen(false);
      setTeacherForm({ name: "", username: "", email: "", password: "", isSchoolCoordinator: false });
      toast({ title: "Profesor vinculado", description: "El docente ya tiene acceso al colegio." });
    },
    onError: (err: any) => {
      toast({ title: "Error", description: err?.message || "No se pudo agregar el profesor.", variant: "destructive" });
    },
  });

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setDialogOpen(true);
  };

  const openEdit = (s: SchoolItem) => {
    setEditing(s);
    setForm({
      name: s.name || "",
      contactName: s.contactName || "",
      contactEmail: s.contactEmail || "",
      contactPhone: s.contactPhone || "",
      maxTeachers: s.maxTeachers != null ? String(s.maxTeachers) : "",
      maxStudents: s.maxStudents != null ? String(s.maxStudents) : "",
      maxCategories: s.maxCategories != null ? String(s.maxCategories) : "",
      subscriptionStatus: s.subscriptionStatus || "active",
      subscriptionEndDate: s.subscriptionEndDate ? String(s.subscriptionEndDate).slice(0, 10) : "",
      notes: s.notes || "",
      teacherJoinEnabled: s.teacherJoinEnabled,
    });
    setDialogOpen(true);
  };

  const copyInvite = (code: string) => {
    const url = `${window.location.origin}/join-school/${code}`;
    navigator.clipboard.writeText(url);
    toast({ title: "Enlace copiado", description: url });
  };

  const filtered = schools.filter((s) =>
    `${s.name} ${s.contactName || ""} ${s.teacherJoinCode}`.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-4 md:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link href="/admin">
              <Button variant="ghost" size="icon" className="text-slate-400 hover:text-white">
                <ArrowLeft className="h-5 w-5" />
              </Button>
            </Link>
            <div>
              <h1 className="text-2xl md:text-3xl font-black text-white flex items-center gap-2">
                <Building2 className="h-7 w-7 text-indigo-400" />
                Colegios e Instituciones
              </h1>
              <p className="text-sm text-slate-400">
                Gestiona convenios institucionales, códigos de vinculación docente y cupos negociados.
              </p>
            </div>
          </div>
          <Button onClick={openCreate} className="bg-indigo-600 hover:bg-indigo-500 text-white">
            <Plus className="h-4 w-4 mr-2" />
            Nuevo Colegio
          </Button>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
          <Input
            placeholder="Buscar colegio, contacto o código COL-..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="max-w-sm bg-slate-900 border-white/10 text-white"
          />
          <div className="flex gap-2">
            <Link href="/admin/teachers">
              <Button variant="outline" className="border-white/10 text-slate-200 hover:bg-white/5">
                <GraduationCap className="h-4 w-4 mr-2 text-cyan-400" />
                Ver Profesores
              </Button>
            </Link>
          </div>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="h-8 w-8 animate-spin text-indigo-400" />
          </div>
        ) : filtered.length === 0 ? (
          <Card className="bg-slate-900/60 border-white/10">
            <CardContent className="py-12 text-center text-slate-400">
              No hay colegios registrados aún. Crea el primero para generar su enlace <code className="text-indigo-300">COL-XXXXXX</code>.
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((s) => (
              <Card
                key={s.id}
                className="bg-slate-900/70 border-white/10 hover:border-indigo-500/40 transition-all cursor-pointer"
                onClick={() => setSelectedSchoolId(s.id)}
              >
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <CardTitle className="text-lg text-white">{s.name}</CardTitle>
                      {s.contactName && <p className="text-xs text-slate-400 mt-0.5">{s.contactName}</p>}
                    </div>
                    <Badge
                      className={
                        s.active
                          ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                          : "bg-red-500/15 text-red-300 border-red-500/30"
                      }
                    >
                      {s.active ? "Activo" : s.subscriptionStatus === "expired" ? "Vencido" : "Inactivo"}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3 text-sm">
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="bg-slate-950/60 rounded-lg p-2 border border-white/5">
                      <div className="font-bold text-white">{s.teacherCount}{s.maxTeachers ? `/${s.maxTeachers}` : ""}</div>
                      <div className="text-[10px] text-slate-400 uppercase">Profes</div>
                    </div>
                    <div className="bg-slate-950/60 rounded-lg p-2 border border-white/5">
                      <div className="font-bold text-white">{s.studentCount}{s.maxStudents ? `/${s.maxStudents}` : ""}</div>
                      <div className="text-[10px] text-slate-400 uppercase">Alumnos</div>
                    </div>
                    <div className="bg-slate-950/60 rounded-lg p-2 border border-white/5">
                      <div className="font-bold text-white">{s.classroomCount}</div>
                      <div className="text-[10px] text-slate-400 uppercase">Grupos</div>
                    </div>
                  </div>

                  <div
                    className="flex items-center justify-between bg-indigo-950/40 border border-indigo-500/20 rounded-lg px-3 py-2"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div>
                      <div className="text-[10px] text-indigo-300 uppercase font-bold">Código docente</div>
                      <div className="font-mono text-xs text-white">{s.teacherJoinCode}</div>
                    </div>
                    <div className="flex gap-1">
                      <Button size="icon" variant="ghost" className="h-7 w-7 text-indigo-300" onClick={() => copyInvite(s.teacherJoinCode)} title="Copiar enlace de invitación">
                        <Copy className="h-3.5 w-3.5" />
                      </Button>
                      <Button size="icon" variant="ghost" className="h-7 w-7 text-slate-400" onClick={() => regenCodeMutation.mutate(s.id)} title="Regenerar código">
                        <RefreshCw className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs text-slate-400 pt-1">
                    <span>
                      {s.maxCategories ? `Máx ${s.maxCategories} materias` : "Materias ilimitadas"}
                    </span>
                    <div className="flex gap-1" onClick={(e) => e.stopPropagation()}>
                      <Button size="icon" variant="ghost" className="h-7 w-7 text-slate-300" onClick={() => openEdit(s)}>
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-7 w-7 text-red-400 hover:text-red-300"
                        onClick={() => {
                          if (confirm(`¿Eliminar "${s.name}"? Sus profesores quedarán independientes.`)) {
                            deleteMutation.mutate(s.id);
                          }
                        }}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Create / Edit School Dialog */}
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent className="bg-slate-900 border-white/10 text-white max-w-lg">
            <DialogHeader className="pr-10">
              <DialogTitle>{editing ? "Editar Colegio" : "Nuevo Colegio"}</DialogTitle>
              <DialogDescription className="text-slate-400">
                Deja los campos de cupo vacíos para permitir acceso ilimitado o negociado.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-3 py-2">
              <div>
                <Label>Nombre de la institución *</Label>
                <Input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="bg-slate-950 border-white/10 mt-1"
                  placeholder="Ej: Colegio San José"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <Label>Contacto</Label>
                  <Input value={form.contactName} onChange={(e) => setForm({ ...form, contactName: e.target.value })} className="bg-slate-950 border-white/10 mt-1" />
                </div>
                <div>
                  <Label>Teléfono</Label>
                  <Input value={form.contactPhone} onChange={(e) => setForm({ ...form, contactPhone: e.target.value })} className="bg-slate-950 border-white/10 mt-1" />
                </div>
              </div>
              <div>
                <Label>Correo de contacto</Label>
                <Input value={form.contactEmail} onChange={(e) => setForm({ ...form, contactEmail: e.target.value })} className="bg-slate-950 border-white/10 mt-1" />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <Label>Máx. profes</Label>
                  <Input type="number" placeholder="∞" value={form.maxTeachers} onChange={(e) => setForm({ ...form, maxTeachers: e.target.value })} className="bg-slate-950 border-white/10 mt-1" />
                </div>
                <div>
                  <Label>Máx. alumnos</Label>
                  <Input type="number" placeholder="∞" value={form.maxStudents} onChange={(e) => setForm({ ...form, maxStudents: e.target.value })} className="bg-slate-950 border-white/10 mt-1" />
                </div>
                <div>
                  <Label>Máx. materias</Label>
                  <Input type="number" placeholder="∞" value={form.maxCategories} onChange={(e) => setForm({ ...form, maxCategories: e.target.value })} className="bg-slate-950 border-white/10 mt-1" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Estado</Label>
                  <select
                    value={form.subscriptionStatus}
                    onChange={(e) => setForm({ ...form, subscriptionStatus: e.target.value })}
                    className="w-full h-10 mt-1 rounded-md bg-slate-950 border border-white/10 px-3 text-sm text-white"
                  >
                    <option value="active">Activo</option>
                    <option value="trial">Prueba</option>
                    <option value="expired">Vencido</option>
                    <option value="suspended">Suspendido</option>
                  </select>
                </div>
                <div>
                  <Label>Vence el</Label>
                  <Input type="date" value={form.subscriptionEndDate} onChange={(e) => setForm({ ...form, subscriptionEndDate: e.target.value })} className="bg-slate-950 border-white/10 mt-1" />
                </div>
              </div>
              {editing && (
                <div className="flex items-center justify-between pt-1">
                  <Label>Permitir registro de docentes con código</Label>
                  <Switch checked={form.teacherJoinEnabled} onCheckedChange={(v) => setForm({ ...form, teacherJoinEnabled: v })} />
                </div>
              )}
              <div>
                <Label>Notas internas</Label>
                <Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="bg-slate-950 border-white/10 mt-1" rows={2} />
              </div>
            </div>
            <DialogFooter>
              <Button variant="ghost" onClick={() => setDialogOpen(false)}>Cancelar</Button>
              <Button onClick={() => saveMutation.mutate()} disabled={saveMutation.isPending || !form.name.trim()} className="bg-indigo-600 hover:bg-indigo-500">
                {saveMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                Guardar
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* School Detail Dialog */}
        <Dialog open={!!selectedSchoolId} onOpenChange={(o) => !o && setSelectedSchoolId(null)}>
          <DialogContent className="bg-slate-900 border-white/10 text-white max-w-3xl max-h-[85vh] overflow-y-auto">
            <DialogHeader className="pr-10">
              <DialogTitle className="flex items-center gap-2">
                <Building2 className="h-5 w-5 text-indigo-400" />
                {detail?.school?.name || "Cargando..."}
              </DialogTitle>
              <DialogDescription className="text-slate-400">
                Profesores, coordinadores y grupos activos de la institución.
              </DialogDescription>
            </DialogHeader>
            {detailLoading ? (
              <div className="py-10 flex justify-center">
                <Loader2 className="h-6 w-6 animate-spin text-indigo-400" />
              </div>
            ) : detail ? (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-950/60 p-3 rounded-lg border border-white/10">
                  <div className="flex items-center gap-4 text-sm">
                    <span className="flex items-center gap-1.5 text-slate-300">
                      <GraduationCap className="h-4 w-4 text-cyan-400" /> {detail.teachers?.length || 0} profesores
                    </span>
                    <span className="flex items-center gap-1.5 text-slate-300">
                      <Users className="h-4 w-4 text-emerald-400" /> {detail.uniqueStudents || 0} alumnos únicos
                    </span>
                    <span className="flex items-center gap-1.5 text-slate-300">
                      <BookOpen className="h-4 w-4 text-amber-400" /> {detail.classrooms?.length || 0} grupos
                    </span>
                  </div>
                  <Button size="sm" onClick={() => setAddTeacherOpen(true)} className="bg-cyan-600 hover:bg-cyan-500">
                    <UserPlus className="h-3.5 w-3.5 mr-1.5" />
                    Agregar profesor
                  </Button>
                </div>

                <div>
                  <h4 className="text-xs uppercase font-bold text-slate-400 mb-2">Equipo Docente</h4>
                  {(!detail.teachers || detail.teachers.length === 0) ? (
                    <p className="text-sm text-slate-500">Aún no hay profesores vinculados. Comparte el código <code className="text-indigo-300">{detail.school.teacherJoinCode}</code>.</p>
                  ) : (
                    <div className="space-y-2">
                      {detail.teachers.map((t: any) => (
                        <div key={t.id} className="flex items-center justify-between bg-slate-950/50 p-3 rounded-lg border border-white/5">
                          <div>
                            <div className="font-semibold text-white flex items-center gap-2">
                              {t.name}
                              {t.isSchoolCoordinator && (
                                <Badge className="bg-amber-500/20 text-amber-300 border-amber-500/30 text-[10px]">
                                  <ShieldCheck className="h-3 w-3 mr-1" /> Coordinador
                                </Badge>
                              )}
                            </div>
                            <div className="text-xs text-slate-400">@{t.username} · {t.email}</div>
                          </div>
                          <div className="text-right text-xs text-slate-300">
                            <div>{t.classroomCount} grupos</div>
                            <div className="text-slate-400">{t.studentCount} alumnos</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <h4 className="text-xs uppercase font-bold text-slate-400 mb-2">Grupos del Colegio</h4>
                  {(!detail.classrooms || detail.classrooms.length === 0) ? (
                    <p className="text-sm text-slate-500">Sin grupos creados todavía.</p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {detail.classrooms.map((c: any) => (
                        <div key={c.id} className="bg-slate-950/50 p-3 rounded-lg border border-white/5 flex justify-between items-center">
                          <div>
                            <div className="font-medium text-white text-sm">{c.name}</div>
                            <div className="text-xs text-slate-400">Profe: {c.teacherName} · {c.joinCode}</div>
                          </div>
                          <Badge variant="outline" className="border-white/10 text-slate-300">{c.studentCount} alum.</Badge>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ) : null}
          </DialogContent>
        </Dialog>

        {/* Add Teacher to School Dialog */}
        <Dialog open={addTeacherOpen} onOpenChange={setAddTeacherOpen}>
          <DialogContent className="bg-slate-900 border-white/10 text-white max-w-md">
            <DialogHeader className="pr-10">
              <DialogTitle>Agregar profesor al colegio</DialogTitle>
              <DialogDescription className="text-slate-400">
                Crea la cuenta del docente vinculada directamente a {detail?.school?.name}.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-3 py-2">
              <div>
                <Label>Nombre completo *</Label>
                <Input value={teacherForm.name} onChange={(e) => setTeacherForm({ ...teacherForm, name: e.target.value })} className="bg-slate-950 border-white/10 mt-1" />
              </div>
              <div>
                <Label>Usuario *</Label>
                <Input value={teacherForm.username} onChange={(e) => setTeacherForm({ ...teacherForm, username: e.target.value })} className="bg-slate-950 border-white/10 mt-1" />
              </div>
              <div>
                <Label>Correo *</Label>
                <Input type="email" value={teacherForm.email} onChange={(e) => setTeacherForm({ ...teacherForm, email: e.target.value })} className="bg-slate-950 border-white/10 mt-1" />
              </div>
              <div>
                <Label>Contraseña inicial *</Label>
                <Input value={teacherForm.password} onChange={(e) => setTeacherForm({ ...teacherForm, password: e.target.value })} className="bg-slate-950 border-white/10 mt-1" />
              </div>
              <div className="flex items-center justify-between pt-1">
                <Label>Es Coordinador del colegio</Label>
                <Switch
                  checked={teacherForm.isSchoolCoordinator}
                  onCheckedChange={(v) => setTeacherForm({ ...teacherForm, isSchoolCoordinator: v })}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="ghost" onClick={() => setAddTeacherOpen(false)}>Cancelar</Button>
              <Button
                onClick={() => addTeacherMutation.mutate()}
                disabled={addTeacherMutation.isPending || !teacherForm.name || !teacherForm.username || !teacherForm.email || !teacherForm.password}
                className="bg-cyan-600 hover:bg-cyan-500"
              >
                {addTeacherMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                Vincular
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
