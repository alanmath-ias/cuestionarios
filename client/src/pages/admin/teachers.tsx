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
  GraduationCap,
  Plus,
  Building2,
  ShieldCheck,
  Pencil,
  Loader2,
  ArrowLeft,
  Users,
  BookOpen,
  MessageCircle,
  Crown,
  Sparkles,
} from "lucide-react";

interface TeacherRow {
  id: number;
  name: string;
  username: string;
  email: string;
  schoolId: number | null;
  schoolName: string | null;
  isSchoolCoordinator: boolean;
  institution: string | null;
  maxStudents: number | null;
  maxClassrooms: number | null;
  maxCategories: number | null;
  sponsorsPremium: boolean;
  canCreateQuizzes: boolean;
  subscriptionStatus: string;
  subscriptionEndDate: string | null;
  isActive: boolean;
  notes: string | null;
  classroomCount: number;
  studentCount: number;
  assignmentCount: number;
}

const emptyCreate = {
  name: "",
  username: "",
  email: "",
  password: "",
  schoolId: "",
  isSchoolCoordinator: false,
  institution: "",
  maxStudents: "30",
  maxClassrooms: "5",
  maxCategories: "3",
  sponsorsPremium: true,
  canCreateQuizzes: true,
  subscriptionStatus: "active",
  subscriptionEndDate: "",
  notes: "",
};

export default function AdminTeachersPage() {
  const { toast } = useToast();
  const [filter, setFilter] = useState<"all" | "independent" | "school" | "trial">("all");
  const [search, setSearch] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState(emptyCreate);
  const [editing, setEditing] = useState<TeacherRow | null>(null);
  const [editForm, setEditForm] = useState<any>({});
  const [premiumTeacher, setPremiumTeacher] = useState<TeacherRow | null>(null);

  const { data: teachers = [], isLoading } = useQuery<TeacherRow[]>({
    queryKey: ["/api/admin/teachers"],
  });

  const { data: schools = [] } = useQuery<any[]>({
    queryKey: ["/api/admin/schools"],
  });

  const createMutation = useMutation({
    mutationFn: async () =>
      apiRequest("POST", "/api/admin/teachers", {
        ...createForm,
        schoolId: createForm.schoolId ? Number(createForm.schoolId) : null,
        maxStudents: createForm.maxStudents === "" ? null : Number(createForm.maxStudents),
        maxClassrooms: createForm.maxClassrooms === "" ? null : Number(createForm.maxClassrooms),
        maxCategories: createForm.maxCategories === "" ? null : Number(createForm.maxCategories),
        subscriptionEndDate: createForm.subscriptionEndDate || null,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/teachers"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/schools"] });
      setCreateOpen(false);
      setCreateForm(emptyCreate);
      toast({ title: "Profesor creado", description: "Ya puede iniciar sesión en su panel docente." });
    },
    onError: (err: any) => {
      toast({ title: "Error", description: err?.message || "No se pudo crear el profesor.", variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async () =>
      apiRequest("PATCH", `/api/admin/teachers/${editing!.id}`, {
        ...editForm,
        schoolId: editForm.schoolId === "" ? null : Number(editForm.schoolId),
        maxStudents: editForm.maxStudents === "" ? null : Number(editForm.maxStudents),
        maxClassrooms: editForm.maxClassrooms === "" ? null : Number(editForm.maxClassrooms),
        maxCategories: editForm.maxCategories === "" ? null : Number(editForm.maxCategories),
        subscriptionEndDate: editForm.subscriptionEndDate || null,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/teachers"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/schools"] });
      setEditing(null);
      toast({ title: "Profesor actualizado" });
    },
    onError: (err: any) => {
      toast({ title: "Error", description: err?.message || "No se pudo actualizar.", variant: "destructive" });
    },
  });

  const quickPlanMutation = useMutation({
    mutationFn: async ({ teacherId, payload }: { teacherId: number; payload: Record<string, any> }) =>
      apiRequest("PATCH", `/api/admin/teachers/${teacherId}`, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/teachers"] });
      queryClient.invalidateQueries({ queryKey: ["/api/users"] });
      setPremiumTeacher(null);
      toast({ title: "Plan actualizado", description: "El estado Premium del profesor se ha actualizado correctamente." });
    },
    onError: (err: any) => {
      toast({ title: "Error", description: err?.message || "No se pudo actualizar el plan.", variant: "destructive" });
    },
  });

  const addDaysIso = (days: number) => {
    const d = new Date();
    d.setDate(d.getDate() + days);
    return d.toISOString();
  };

  const openEdit = (t: TeacherRow) => {
    setEditing(t);
    setEditForm({
      schoolId: t.schoolId != null ? String(t.schoolId) : "",
      isSchoolCoordinator: t.isSchoolCoordinator,
      institution: t.institution || "",
      maxStudents: t.maxStudents != null ? String(t.maxStudents) : "",
      maxClassrooms: t.maxClassrooms != null ? String(t.maxClassrooms) : "",
      maxCategories: t.maxCategories != null ? String(t.maxCategories) : "",
      sponsorsPremium: t.sponsorsPremium,
      canCreateQuizzes: t.canCreateQuizzes,
      subscriptionStatus: t.subscriptionStatus,
      subscriptionEndDate: t.subscriptionEndDate ? String(t.subscriptionEndDate).slice(0, 10) : "",
      isActive: t.isActive,
      notes: t.notes || "",
    });
  };

  const filtered = teachers.filter((t) => {
    if (filter === "independent" && t.schoolId) return false;
    if (filter === "school" && !t.schoolId) return false;
    if (filter === "trial" && t.subscriptionStatus !== "trial") return false;
    return `${t.name} ${t.username} ${t.email} ${t.schoolName || ""} ${t.institution || ""}`
      .toLowerCase()
      .includes(search.toLowerCase());
  });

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
                <GraduationCap className="h-7 w-7 text-cyan-400" />
                Profesores
              </h1>
              <p className="text-sm text-slate-400">
                Administra docentes independientes, planes de prueba, cupos por estudiantes/materias y profesores de colegios.
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <Link href="/admin/schools">
              <Button variant="outline" className="border-white/10 text-slate-200 hover:bg-slate-800 hover:text-white">
                <Building2 className="h-4 w-4 mr-2 text-indigo-400" />
                Colegios
              </Button>
            </Link>
            <Button onClick={() => setCreateOpen(true)} className="bg-cyan-600 hover:bg-cyan-500 text-white">
              <Plus className="h-4 w-4 mr-2" />
              Nuevo Profesor
            </Button>
          </div>
        </div>

        <div className="flex flex-col md:flex-row gap-3 md:items-center justify-between">
          <div className="flex flex-wrap gap-2">
            {[
              { id: "all", label: `Todos (${teachers.length})` },
              { id: "independent", label: `Independientes (${teachers.filter((t) => !t.schoolId).length})` },
              { id: "school", label: `De Colegio (${teachers.filter((t) => !!t.schoolId).length})` },
              { id: "trial", label: `En prueba (${teachers.filter((t) => t.subscriptionStatus === "trial").length})` },
            ].map((tab) => (
              <Button
                key={tab.id}
                size="sm"
                variant={filter === tab.id ? "default" : "outline"}
                onClick={() => setFilter(tab.id as any)}
                className={filter === tab.id ? "bg-cyan-600 hover:bg-cyan-500" : "border-white/10 text-slate-300"}
              >
                {tab.label}
              </Button>
            ))}
          </div>
          <Input
            placeholder="Buscar profesor, colegio o correo..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="max-w-xs bg-slate-900 border-white/10 text-white"
          />
        </div>

        {isLoading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="h-8 w-8 animate-spin text-cyan-400" />
          </div>
        ) : filtered.length === 0 ? (
          <Card className="bg-slate-900/60 border-white/10">
            <CardContent className="py-12 text-center text-slate-400">
              No hay profesores en esta vista.
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((t) => (
              <Card key={t.id} className="bg-slate-900/70 border-white/10 hover:border-cyan-500/40 transition-all">
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <CardTitle className="text-base text-white truncate flex items-center gap-1.5">
                        {t.name}
                        {t.isSchoolCoordinator && <ShieldCheck className="h-4 w-4 text-amber-400 shrink-0" />}
                      </CardTitle>
                      <p className="text-xs text-slate-400 truncate">@{t.username} · {t.email}</p>
                    </div>
                    <Badge
                      className={
                        !t.isActive
                          ? "bg-red-500/20 text-red-300"
                          : t.subscriptionStatus === "trial"
                          ? "bg-amber-500/20 text-amber-300"
                          : t.subscriptionStatus === "expired"
                          ? "bg-red-500/20 text-red-300"
                          : "bg-emerald-500/20 text-emerald-300"
                      }
                    >
                      {!t.isActive
                        ? "Inactivo"
                        : t.schoolId
                        ? "Colegio"
                        : t.subscriptionStatus === "trial"
                        ? "Prueba"
                        : t.subscriptionStatus === "expired"
                        ? "Vencido"
                        : "Activo"}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3 text-xs">
                  <div className="text-slate-300 flex items-center gap-1.5">
                    {t.schoolName ? (
                      <>
                        <Building2 className="h-3.5 w-3.5 text-indigo-400" />
                        <span>{t.schoolName}</span>
                      </>
                    ) : (
                      <span>Independiente{t.institution ? ` · ${t.institution}` : ""}</span>
                    )}
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="bg-slate-950/60 p-2 rounded border border-white/5">
                      <div className="font-bold text-white flex items-center justify-center gap-1">
                        <Users className="h-3 w-3 text-emerald-400" />
                        {t.studentCount}{t.maxStudents ? `/${t.maxStudents}` : ""}
                      </div>
                      <div className="text-[10px] text-slate-400">Alumnos</div>
                    </div>
                    <div className="bg-slate-950/60 p-2 rounded border border-white/5">
                      <div className="font-bold text-white">
                        {t.classroomCount}{t.maxClassrooms ? `/${t.maxClassrooms}` : ""}
                      </div>
                      <div className="text-[10px] text-slate-400">Grupos</div>
                    </div>
                    <div className="bg-slate-950/60 p-2 rounded border border-white/5">
                      <div className="font-bold text-white flex items-center justify-center gap-1">
                        <BookOpen className="h-3 w-3 text-amber-400" />
                        {t.maxCategories ?? "∞"}
                      </div>
                      <div className="text-[10px] text-slate-400">Materias</div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1 border-t border-white/5 gap-2">
                    <span className="text-slate-400 truncate">
                      {t.subscriptionEndDate
                        ? `Vence: ${new Date(t.subscriptionEndDate).toLocaleDateString()}`
                        : "Sin fecha límite"}
                    </span>
                    <div className="flex items-center gap-1 shrink-0">
                      <Button
                        size="icon"
                        variant="ghost"
                        className={`h-7 w-7 transition-colors ${
                          t.subscriptionStatus === "active" && t.isActive
                            ? "text-amber-400 bg-amber-500/10 hover:bg-amber-500/20 hover:text-amber-300 border border-amber-500/30 shadow-[0_0_8px_rgba(245,158,11,0.2)]"
                            : "text-slate-400 hover:text-amber-400 hover:bg-slate-800"
                        }`}
                        title="Plan / Premium — Clic para activar o cambiar"
                        onClick={() => setPremiumTeacher(t)}
                      >
                        <Crown className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-7 w-7 text-blue-300 hover:text-blue-200 hover:bg-blue-500/10"
                        title="Chatear con este profesor"
                        onClick={() =>
                          window.dispatchEvent(
                            new CustomEvent("open-chat", {
                              detail: {
                                friend: {
                                  id: t.id,
                                  name: t.name,
                                  username: t.username,
                                  role: "teacher",
                                  schoolName: t.schoolName || null,
                                },
                              },
                            })
                          )
                        }
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                      </Button>
                      <Button size="sm" variant="ghost" className="h-7 text-cyan-300 hover:text-cyan-200" onClick={() => openEdit(t)}>
                        <Pencil className="h-3.5 w-3.5 mr-1" /> Editar
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Create Teacher Dialog */}
        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogContent className="bg-slate-900 border-white/10 text-white max-w-lg max-h-[85vh] overflow-y-auto">
            <DialogHeader className="pr-10">
              <DialogTitle>Nuevo Profesor</DialogTitle>
              <DialogDescription className="text-slate-400">
                Crea un profesor independiente o vincúlalo a un colegio existente.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-3 py-2">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <Label>Nombre *</Label>
                  <Input value={createForm.name} onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })} className="bg-slate-950 border-white/10 mt-1" />
                </div>
                <div>
                  <Label>Usuario *</Label>
                  <Input value={createForm.username} onChange={(e) => setCreateForm({ ...createForm, username: e.target.value })} className="bg-slate-950 border-white/10 mt-1" />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <Label>Correo *</Label>
                  <Input type="email" value={createForm.email} onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })} className="bg-slate-950 border-white/10 mt-1" />
                </div>
                <div>
                  <Label>Contraseña *</Label>
                  <Input value={createForm.password} onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })} className="bg-slate-950 border-white/10 mt-1" />
                </div>
              </div>
              <div>
                <Label>Colegio (opcional)</Label>
                <select
                  value={createForm.schoolId}
                  onChange={(e) => setCreateForm({ ...createForm, schoolId: e.target.value })}
                  className="w-full h-10 mt-1 rounded-md bg-slate-950 border border-white/10 px-3 text-sm text-white"
                >
                  <option value="">Independiente (sin colegio)</option>
                  {schools.map((s: any) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </div>
              {!createForm.schoolId ? (
                <>
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <Label>Máx. alumnos</Label>
                      <Input type="number" placeholder="∞" value={createForm.maxStudents} onChange={(e) => setCreateForm({ ...createForm, maxStudents: e.target.value })} className="bg-slate-950 border-white/10 mt-1" />
                    </div>
                    <div>
                      <Label>Máx. grupos</Label>
                      <Input type="number" placeholder="∞" value={createForm.maxClassrooms} onChange={(e) => setCreateForm({ ...createForm, maxClassrooms: e.target.value })} className="bg-slate-950 border-white/10 mt-1" />
                    </div>
                    <div>
                      <Label>Máx. materias</Label>
                      <Input type="number" placeholder="∞" value={createForm.maxCategories} onChange={(e) => setCreateForm({ ...createForm, maxCategories: e.target.value })} className="bg-slate-950 border-white/10 mt-1" />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label>Estado licencia</Label>
                      <select
                        value={createForm.subscriptionStatus}
                        onChange={(e) => setCreateForm({ ...createForm, subscriptionStatus: e.target.value })}
                        className="w-full h-10 mt-1 rounded-md bg-slate-950 border border-white/10 px-3 text-sm text-white"
                      >
                        <option value="active">Activa</option>
                        <option value="trial">Prueba (trial)</option>
                        <option value="expired">Vencida</option>
                      </select>
                    </div>
                    <div>
                      <Label>Vence el</Label>
                      <Input type="date" value={createForm.subscriptionEndDate} onChange={(e) => setCreateForm({ ...createForm, subscriptionEndDate: e.target.value })} className="bg-slate-950 border-white/10 mt-1" />
                    </div>
                  </div>
                </>
              ) : (
                <div className="flex items-center justify-between pt-1">
                  <Label>Rol Coordinador de colegio</Label>
                  <Switch checked={createForm.isSchoolCoordinator} onCheckedChange={(v) => setCreateForm({ ...createForm, isSchoolCoordinator: v })} />
                </div>
              )}
              <div className="flex items-center justify-between">
                <Label>Cubre Premium a sus estudiantes</Label>
                <Switch checked={createForm.sponsorsPremium} onCheckedChange={(v) => setCreateForm({ ...createForm, sponsorsPremium: v })} />
              </div>
              <div className="flex items-center justify-between">
                <Label>Puede crear cuestionarios propios</Label>
                <Switch checked={createForm.canCreateQuizzes} onCheckedChange={(v) => setCreateForm({ ...createForm, canCreateQuizzes: v })} />
              </div>
            </div>
            <DialogFooter>
              <Button variant="ghost" onClick={() => setCreateOpen(false)}>Cancelar</Button>
              <Button
                onClick={() => createMutation.mutate()}
                disabled={createMutation.isPending || !createForm.name || !createForm.username || !createForm.email || !createForm.password}
                className="bg-cyan-600 hover:bg-cyan-500"
              >
                {createMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                Crear Profesor
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Edit Teacher Dialog */}
        <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
          <DialogContent className="bg-slate-900 border-white/10 text-white max-w-lg max-h-[85vh] overflow-y-auto">
            <DialogHeader className="pr-10">
              <DialogTitle>Editar: {editing?.name}</DialogTitle>
              <DialogDescription className="text-slate-400">
                Ajusta cupos, vigencia de licencia, colegio o permisos.
              </DialogDescription>
            </DialogHeader>
            {editing && (
              <div className="space-y-3 py-2">
                <div>
                  <Label>Colegio</Label>
                  <select
                    value={editForm.schoolId}
                    onChange={(e) => setEditForm({ ...editForm, schoolId: e.target.value })}
                    className="w-full h-10 mt-1 rounded-md bg-slate-950 border border-white/10 px-3 text-sm text-white"
                  >
                    <option value="">Independiente</option>
                    {schools.map((s: any) => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <Label>Máx. alumnos</Label>
                    <Input type="number" placeholder="∞" value={editForm.maxStudents} onChange={(e) => setEditForm({ ...editForm, maxStudents: e.target.value })} className="bg-slate-950 border-white/10 mt-1" />
                  </div>
                  <div>
                    <Label>Máx. grupos</Label>
                    <Input type="number" placeholder="∞" value={editForm.maxClassrooms} onChange={(e) => setEditForm({ ...editForm, maxClassrooms: e.target.value })} className="bg-slate-950 border-white/10 mt-1" />
                  </div>
                  <div>
                    <Label>Máx. materias</Label>
                    <Input type="number" placeholder="∞" value={editForm.maxCategories} onChange={(e) => setEditForm({ ...editForm, maxCategories: e.target.value })} className="bg-slate-950 border-white/10 mt-1" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>Estado licencia</Label>
                    <select
                      value={editForm.subscriptionStatus}
                      onChange={(e) => setEditForm({ ...editForm, subscriptionStatus: e.target.value })}
                      className="w-full h-10 mt-1 rounded-md bg-slate-950 border border-white/10 px-3 text-sm text-white"
                    >
                      <option value="active">Activa</option>
                      <option value="trial">Prueba</option>
                      <option value="expired">Vencida</option>
                      <option value="suspended">Suspendida</option>
                    </select>
                  </div>
                  <div>
                    <Label>Vence el</Label>
                    <Input type="date" value={editForm.subscriptionEndDate} onChange={(e) => setEditForm({ ...editForm, subscriptionEndDate: e.target.value })} className="bg-slate-950 border-white/10 mt-1" />
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <Label>Cuenta docente activa</Label>
                  <Switch checked={!!editForm.isActive} onCheckedChange={(v) => setEditForm({ ...editForm, isActive: v })} />
                </div>
                {editForm.schoolId && (
                  <div className="flex items-center justify-between">
                    <Label>Coordinador del colegio</Label>
                    <Switch checked={!!editForm.isSchoolCoordinator} onCheckedChange={(v) => setEditForm({ ...editForm, isSchoolCoordinator: v })} />
                  </div>
                )}
                <div className="flex items-center justify-between">
                  <Label>Cubre Premium a sus estudiantes</Label>
                  <Switch checked={!!editForm.sponsorsPremium} onCheckedChange={(v) => setEditForm({ ...editForm, sponsorsPremium: v })} />
                </div>
                <div className="flex items-center justify-between">
                  <Label>Puede crear cuestionarios</Label>
                  <Switch checked={!!editForm.canCreateQuizzes} onCheckedChange={(v) => setEditForm({ ...editForm, canCreateQuizzes: v })} />
                </div>
                <div>
                  <Label>Notas</Label>
                  <Textarea value={editForm.notes || ""} onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })} className="bg-slate-950 border-white/10 mt-1" rows={2} />
                </div>
              </div>
            )}
            <DialogFooter>
              <Button variant="ghost" onClick={() => setEditing(null)}>Cancelar</Button>
              <Button onClick={() => updateMutation.mutate()} disabled={updateMutation.isPending} className="bg-cyan-600 hover:bg-cyan-500">
                {updateMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                Guardar cambios
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Quick Teacher Premium Dialog */}
        <Dialog open={!!premiumTeacher} onOpenChange={(o) => !o && setPremiumTeacher(null)}>
          <DialogContent className="bg-slate-900 border-white/10 text-white max-w-md">
            <DialogHeader className="pr-10">
              <DialogTitle className="flex items-center gap-2 text-amber-400">
                <Crown className="h-5 w-5" />
                Plan / Premium: {premiumTeacher?.name}
              </DialogTitle>
              <DialogDescription className="text-slate-400">
                Activa o ajusta rápidamente el acceso Premium de este profesor (también se sincroniza con su cuenta de usuario).
              </DialogDescription>
            </DialogHeader>
            {premiumTeacher && (
              <div className="space-y-2.5 py-2">
                <Button
                  type="button"
                  disabled={quickPlanMutation.isPending}
                  onClick={() =>
                    quickPlanMutation.mutate({
                      teacherId: premiumTeacher.id,
                      payload: {
                        subscriptionStatus: "active",
                        isActive: true,
                        sponsorsPremium: true,
                        canCreateQuizzes: true,
                        maxStudents: null,
                        maxClassrooms: null,
                        maxCategories: null,
                        subscriptionEndDate: null,
                      },
                    })
                  }
                  className="w-full justify-start h-auto py-3 px-4 bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-200"
                  variant="outline"
                >
                  <Sparkles className="h-4 w-4 mr-3 text-amber-400 shrink-0" />
                  <div className="text-left">
                    <div className="font-bold text-sm">Premium Ilimitado</div>
                    <div className="text-[11px] text-amber-200/70">Sin vencimiento · Alumnos, grupos y materias ilimitados</div>
                  </div>
                </Button>

                <Button
                  type="button"
                  disabled={quickPlanMutation.isPending}
                  onClick={() =>
                    quickPlanMutation.mutate({
                      teacherId: premiumTeacher.id,
                      payload: {
                        subscriptionStatus: "active",
                        isActive: true,
                        sponsorsPremium: true,
                        canCreateQuizzes: true,
                        maxStudents: 30,
                        maxClassrooms: 10,
                        maxCategories: 5,
                        subscriptionEndDate: addDaysIso(365),
                      },
                    })
                  }
                  className="w-full justify-start h-auto py-3 px-4 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-200"
                  variant="outline"
                >
                  <Crown className="h-4 w-4 mr-3 text-emerald-400 shrink-0" />
                  <div className="text-left">
                    <div className="font-bold text-sm">Plan Pro (1 año)</div>
                    <div className="text-[11px] text-emerald-200/70">30 alumnos · 10 grupos · 5 materias</div>
                  </div>
                </Button>

                <Button
                  type="button"
                  disabled={quickPlanMutation.isPending}
                  onClick={() =>
                    quickPlanMutation.mutate({
                      teacherId: premiumTeacher.id,
                      payload: {
                        subscriptionStatus: "active",
                        isActive: true,
                        sponsorsPremium: true,
                        canCreateQuizzes: true,
                        maxStudents: 15,
                        maxClassrooms: 5,
                        maxCategories: 3,
                        subscriptionEndDate: addDaysIso(30),
                      },
                    })
                  }
                  className="w-full justify-start h-auto py-3 px-4 bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/30 text-cyan-200"
                  variant="outline"
                >
                  <GraduationCap className="h-4 w-4 mr-3 text-cyan-400 shrink-0" />
                  <div className="text-left">
                    <div className="font-bold text-sm">Plan Básico (30 días)</div>
                    <div className="text-[11px] text-cyan-200/70">15 alumnos · 5 grupos · 3 materias</div>
                  </div>
                </Button>

                <Button
                  type="button"
                  disabled={quickPlanMutation.isPending}
                  onClick={() =>
                    quickPlanMutation.mutate({
                      teacherId: premiumTeacher.id,
                      payload: {
                        subscriptionStatus: "trial",
                        isActive: true,
                        sponsorsPremium: true,
                        canCreateQuizzes: true,
                        maxStudents: 10,
                        maxClassrooms: 2,
                        maxCategories: 3,
                        subscriptionEndDate: addDaysIso(14),
                      },
                    })
                  }
                  className="w-full justify-start h-auto py-3 px-4 bg-slate-800/60 hover:bg-slate-800 border border-white/10 text-slate-200"
                  variant="outline"
                >
                  <Pencil className="h-4 w-4 mr-3 text-slate-400 shrink-0" />
                  <div className="text-left">
                    <div className="font-bold text-sm">Pasar a Prueba (14 días)</div>
                    <div className="text-[11px] text-slate-400">10 alumnos · 2 grupos · 3 materias</div>
                  </div>
                </Button>

                <Button
                  type="button"
                  variant="ghost"
                  className="w-full text-xs text-cyan-300 hover:text-cyan-200 mt-1"
                  onClick={() => {
                    const target = premiumTeacher;
                    setPremiumTeacher(null);
                    openEdit(target);
                  }}
                >
                  Configuración personalizada...
                </Button>
              </div>
            )}
            <DialogFooter>
              <Button variant="ghost" onClick={() => setPremiumTeacher(null)}>Cerrar</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
