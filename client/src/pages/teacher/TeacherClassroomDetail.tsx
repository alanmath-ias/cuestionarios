import { useState, useEffect } from "react";
import { useRoute, Link } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useDuel } from "@/hooks/use-duel";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { getMapNodesForCategory, getAvailableGradesForCategory } from "@/data/roadmap-registry";
import {
  ArrowLeft,
  Users,
  BookOpen,
  Table2,
  AlertTriangle,
  Map as MapIcon,
  Plus,
  Trash2,
  Check,
  X,
  Download,
  Copy,
  Printer,
  UserPlus,
  Loader2,
  Star,
  EyeOff,
  Save,
  Sparkles,
  Sword,
  Megaphone,
  MessageCircle,
  ShieldCheck,
} from "lucide-react";

type TabId = "students" | "assignments" | "gradebook" | "radar" | "map";

export default function TeacherClassroomDetail() {
  const [, params] = useRoute("/teacher/classrooms/:id");
  const classroomId = Number(params?.id);
  const { toast } = useToast();
  const { onlineUsers, setOnlineUsers } = useDuel();
  const [tab, setTab] = useState<TabId>("students");

  // Group announcement dialog
  const [announceOpen, setAnnounceOpen] = useState(false);
  const [announceText, setAnnounceText] = useState("");

  // Assign quiz dialog
  const [assignOpen, setAssignOpen] = useState(false);
  const [assignForm, setAssignForm] = useState({
    quizId: "",
    responseMode: "multiple_choice",
    dueAt: "",
    notes: "",
  });
  const [quizSearch, setQuizSearch] = useState("");

  // Custom exam dialog
  const [examOpen, setExamOpen] = useState(false);
  const [examForm, setExamForm] = useState({
    title: "",
    categoryId: "",
    sourceQuizIds: [] as number[],
    questionCount: "10",
    dueAt: "",
    notes: "",
  });

  // Bulk students dialog
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkNamesText, setBulkNamesText] = useState("");
  const [createdCredentials, setCreatedCredentials] = useState<any[]>([]);

  // Per-student categories dialog
  const [catStudent, setCatStudent] = useState<any>(null);
  const [studentCatIds, setStudentCatIds] = useState<number[]>([]);

  // Map overlay state (Fase 5)
  const [mapCatId, setMapCatId] = useState<string>("");
  const [mapGrade, setMapGrade] = useState<string>("");
  const [hiddenNodeIds, setHiddenNodeIds] = useState<string[]>([]);
  const [requiredNodeIds, setRequiredNodeIds] = useState<string[]>([]);
  const [customNodeQuizzes, setCustomNodeQuizzes] = useState<Record<string, number[]>>({});

  const { data: detail, isLoading, refetch: refetchDetail } = useQuery<any>({
    queryKey: [`/api/teacher/classrooms/${classroomId}/detail`],
    enabled: Number.isFinite(classroomId),
    staleTime: 0,
  });

  const { data: gradebook, isLoading: gbLoading } = useQuery<any>({
    queryKey: [`/api/teacher/classrooms/${classroomId}/gradebook`],
    enabled: Number.isFinite(classroomId) && tab === "gradebook",
  });

  const { data: radar, isLoading: radarLoading } = useQuery<any>({
    queryKey: [`/api/teacher/classrooms/${classroomId}/error-radar`],
    enabled: Number.isFinite(classroomId) && tab === "radar",
  });

  const { data: categories = [] } = useQuery<any[]>({
    queryKey: ["/api/categories"],
  });

  const { data: allQuizzes = [] } = useQuery<any[]>({
    queryKey: ["/api/quizzes"],
  });

  const { data: teacherQuizzes = [] } = useQuery<any[]>({
    queryKey: ["/api/teacher/quizzes"],
  });

  const { data: mapConfigData } = useQuery<any>({
    queryKey: [`/api/teacher/classrooms/${classroomId}/map-config/${mapCatId}?grade=${mapGrade}`],
    enabled: Number.isFinite(classroomId) && tab === "map" && !!mapCatId,
  });

  useEffect(() => {
    if (!mapCatId && detail?.classroom?.defaultCategoryIds?.length) {
      setMapCatId(String(detail.classroom.defaultCategoryIds[0]));
    } else if (!mapCatId && categories.length > 0) {
      setMapCatId(String(categories[0].id));
    }
  }, [detail, categories, mapCatId]);

  useEffect(() => {
    if (mapConfigData) {
      setHiddenNodeIds(Array.isArray(mapConfigData.hiddenNodeIds) ? mapConfigData.hiddenNodeIds.map(String) : []);
      setRequiredNodeIds(Array.isArray(mapConfigData.requiredNodeIds) ? mapConfigData.requiredNodeIds.map(String) : []);
      setCustomNodeQuizzes(
        mapConfigData.customNodeQuizzes && typeof mapConfigData.customNodeQuizzes === "object"
          ? mapConfigData.customNodeQuizzes
          : {}
      );
    }
  }, [mapConfigData]);

  useEffect(() => {
    if (!detail?.members || detail.members.length === 0) return;
    setOnlineUsers((prev) => {
      const next = new Set(prev);
      for (const m of detail.members) {
        if (m.isOnline === true) next.add(Number(m.studentId));
        else if (m.isOnline === false) next.delete(Number(m.studentId));
      }
      return next;
    });
  }, [detail?.members, setOnlineUsers]);

  const memberStatusMutation = useMutation({
    mutationFn: async ({ studentId, status }: { studentId: number; status: "active" | "removed" }) =>
      apiRequest("PATCH", `/api/teacher/classrooms/${classroomId}/members/${studentId}`, { status }),
    onSuccess: () => {
      refetchDetail();
      queryClient.invalidateQueries({ queryKey: ["/api/teacher/classrooms"] });
      queryClient.invalidateQueries({ queryKey: ["/api/teacher/dashboard"] });
      toast({ title: "Estudiante actualizado" });
    },
    onError: (err: any) => {
      toast({ title: "Error", description: err?.message || "No se pudo actualizar.", variant: "destructive" });
    },
  });

  const assignMutation = useMutation({
    mutationFn: async () =>
      apiRequest("POST", `/api/teacher/classrooms/${classroomId}/assignments`, {
        quizId: Number(assignForm.quizId),
        responseMode: assignForm.responseMode,
        dueAt: assignForm.dueAt || null,
        notes: assignForm.notes || null,
      }),
    onSuccess: () => {
      refetchDetail();
      queryClient.invalidateQueries({ queryKey: [`/api/teacher/classrooms/${classroomId}/gradebook`] });
      setAssignOpen(false);
      setAssignForm({ quizId: "", responseMode: "multiple_choice", dueAt: "", notes: "" });
      toast({ title: "Actividad asignada al grupo" });
    },
    onError: (err: any) => {
      toast({ title: "Error", description: err?.message || "No se pudo asignar.", variant: "destructive" });
    },
  });

  const deleteAssignmentMutation = useMutation({
    mutationFn: async (assignmentId: number) =>
      apiRequest("DELETE", `/api/teacher/classrooms/${classroomId}/assignments/${assignmentId}`),
    onSuccess: () => {
      refetchDetail();
      toast({ title: "Actividad retirada del grupo" });
    },
  });

  const examMutation = useMutation({
    mutationFn: async () =>
      apiRequest("POST", `/api/teacher/classrooms/${classroomId}/create-exam-assignment`, {
        title: examForm.title,
        categoryId: Number(examForm.categoryId),
        sourceQuizIds: examForm.sourceQuizIds,
        questionCount: Number(examForm.questionCount) || 10,
        dueAt: examForm.dueAt || null,
        notes: examForm.notes || null,
      }),
    onSuccess: () => {
      refetchDetail();
      queryClient.invalidateQueries({ queryKey: ["/api/teacher/quizzes"] });
      setExamOpen(false);
      setExamForm({ title: "", categoryId: "", sourceQuizIds: [], questionCount: "10", dueAt: "", notes: "" });
      toast({ title: "¡Parcial creado y asignado!", description: "Ya está disponible para todos los estudiantes activos." });
    },
    onError: (err: any) => {
      toast({ title: "Error", description: err?.message || "No se pudo crear el parcial.", variant: "destructive" });
    },
  });

  const bulkMutation = useMutation({
    mutationFn: async () => {
      const names = bulkNamesText
        .split(/\r?\n/)
        .map((s) => s.trim())
        .filter((s) => s.length > 0);
      const res = await apiRequest("POST", `/api/teacher/classrooms/${classroomId}/bulk-students`, { names });
      return res.json();
    },
    onSuccess: (data: any) => {
      refetchDetail();
      queryClient.invalidateQueries({ queryKey: ["/api/teacher/classrooms"] });
      setCreatedCredentials(data?.students || []);
      setBulkNamesText("");
      toast({ title: `Se crearon ${data?.students?.length || 0} cuentas`, description: "Guarda o imprime sus credenciales." });
    },
    onError: (err: any) => {
      toast({ title: "Error", description: err?.message || "No se pudieron crear los estudiantes.", variant: "destructive" });
    },
  });

  const updateStudentCatsMutation = useMutation({
    mutationFn: async () => {
      const prev: number[] = catStudent?.categoryIds || [];
      const addCategoryIds = studentCatIds.filter((id) => !prev.includes(id));
      const removeCategoryIds = prev.filter((id) => !studentCatIds.includes(id));
      return apiRequest("POST", `/api/teacher/classrooms/${classroomId}/members/${catStudent.studentId}/categories`, {
        addCategoryIds,
        removeCategoryIds,
      });
    },
    onSuccess: () => {
      refetchDetail();
      setCatStudent(null);
      toast({ title: "Materias del estudiante actualizadas" });
    },
    onError: (err: any) => {
      toast({ title: "Error", description: err?.message || "No se pudieron actualizar las materias.", variant: "destructive" });
    },
  });

  const saveMapConfigMutation = useMutation({
    mutationFn: async () =>
      apiRequest("PUT", `/api/teacher/classrooms/${classroomId}/map-config/${mapCatId}`, {
        grade: mapGrade,
        hiddenNodeIds,
        requiredNodeIds,
        customNodeQuizzes,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/teacher/classrooms/${classroomId}/map-config/${mapCatId}?grade=${mapGrade}`] });
      toast({ title: "Mapa del grupo guardado", description: "Los estudiantes verán tus metas, atenuados y quizzes propios." });
    },
    onError: (err: any) => {
      toast({ title: "Error", description: err?.message || "No se pudo guardar el mapa.", variant: "destructive" });
    },
  });

  const updateChatSettingsMutation = useMutation({
    mutationFn: async (patch: { allowStudentChat?: boolean; allowExternalSearch?: boolean }) =>
      apiRequest("PATCH", `/api/teacher/classrooms/${classroomId}`, patch),
    onSuccess: () => {
      refetchDetail();
      toast({ title: "Controles actualizados", description: "Se aplicaron al instante a tus estudiantes." });
    },
    onError: (err: any) => {
      toast({ title: "Error", description: err?.message || "No se pudo actualizar.", variant: "destructive" });
    },
  });

  const announceMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", `/api/teacher/classrooms/${classroomId}/announce`, {
        content: announceText.trim(),
      });
      return res.json();
    },
    onSuccess: (data: any) => {
      setAnnounceOpen(false);
      setAnnounceText("");
      toast({
        title: "Anuncio enviado",
        description: `Se entregó al chat de ${data?.sentCount ?? 0} estudiante(s) activo(s).`,
      });
    },
    onError: (err: any) => {
      toast({ title: "Error", description: err?.message || "No se pudo enviar el anuncio.", variant: "destructive" });
    },
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-cyan-400" />
      </div>
    );
  }

  if (!detail?.classroom) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-4">
        <Card className="bg-slate-900 border-white/10 max-w-md">
          <CardContent className="p-8 text-center space-y-3">
            <p className="text-slate-300">No se encontró el grupo o no tienes permiso.</p>
            <Link href="/teacher/classrooms">
              <Button className="bg-cyan-600 hover:bg-cyan-500">Volver a Mis Grupos</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  const cls = detail.classroom;
  const members: any[] = detail.members || [];
  const assignments: any[] = detail.assignments || [];

  const copyJoinLink = () => {
    const url = `${window.location.origin}/join/${cls.joinCode}`;
    navigator.clipboard.writeText(url);
    toast({ title: "Enlace copiado", description: url });
  };

  const exportGradebookCsv = () => {
    if (!gradebook) return;
    const cols = gradebook.assignments || [];
    const headers = ["Estudiante", "Usuario", ...cols.map((a: any) => `"${String(a.quizTitle).replace(/"/g, '""')}"`)];
    const rows = (gradebook.students || []).map((st: any) => {
      const cells = cols.map((a: any) => {
        const cell = gradebook.cells?.[st.id]?.[a.quizId];
        return cell && cell.score != null ? cell.score : "";
      });
      return [`"${String(st.name).replace(/"/g, '""')}"`, st.username, ...cells].join(",");
    });
    const csv = "\uFEFF" + [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `notas-${cls.name.replace(/\s+/g, "-")}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const copyCredentialsCsv = () => {
    const csv = ["Nombre,Usuario,Contrasena", ...createdCredentials.map((c) => `"${c.name}",${c.username},${c.password}`)].join("\n");
    navigator.clipboard.writeText(csv);
    toast({ title: "Credenciales copiadas al portapapeles" });
  };

  const quizPool = (() => {
    const seen = new Set<number>();
    const combined: any[] = [];
    for (const q of teacherQuizzes) {
      const id = Number(q.id);
      if (!seen.has(id)) {
        seen.add(id);
        combined.push({ ...q, _isMine: true });
      }
    }
    for (const q of allQuizzes) {
      const id = Number(q.id);
      if (!seen.has(id)) {
        seen.add(id);
        combined.push({ ...q, _isMine: false });
      }
    }
    return combined;
  })();
  const filteredQuizPool = quizPool
    .filter((q) => `${q.title} ${q.categoryName || ""}`.toLowerCase().includes(quizSearch.toLowerCase()))
    .slice(0, 60);

  const mapNodes = mapCatId ? getMapNodesForCategory(mapCatId, mapGrade) : [];
  const availableGrades = mapCatId ? getAvailableGradesForCategory(mapCatId) : [];

  const setNodeState = (nodeId: string, state: "normal" | "required" | "hidden") => {
    setHiddenNodeIds((prev) => {
      const next = prev.filter((x) => x !== nodeId);
      return state === "hidden" ? [...next, nodeId] : next;
    });
    setRequiredNodeIds((prev) => {
      const next = prev.filter((x) => x !== nodeId);
      return state === "required" ? [...next, nodeId] : next;
    });
  };

  const toggleCustomQuizForNode = (nodeId: string, quizId: number) => {
    setCustomNodeQuizzes((prev) => {
      const cur = Array.isArray(prev[nodeId]) ? prev[nodeId].map(Number) : [];
      const next = cur.includes(quizId) ? cur.filter((x) => x !== quizId) : [...cur, quizId];
      const copy = { ...prev };
      if (next.length === 0) delete copy[nodeId];
      else copy[nodeId] = next;
      return copy;
    });
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-4 md:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link href="/teacher/classrooms">
              <Button variant="ghost" size="icon" className="text-slate-400 hover:text-white">
                <ArrowLeft className="h-5 w-5" />
              </Button>
            </Link>
            <div>
              <h1 className="text-2xl md:text-3xl font-black text-white">{cls.name}</h1>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 mt-1">
                {cls.grade && <Badge variant="outline" className="border-white/15 text-slate-300">Grado {cls.grade}</Badge>}
                <button onClick={copyJoinLink} className="inline-flex items-center gap-1 font-mono text-cyan-300 hover:text-cyan-200">
                  Código: {cls.joinCode} <Copy className="h-3 w-3" />
                </button>
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href={`/teacher/challenges?classroomId=${cls.id}`}>
              <Button size="sm" variant="outline" className="border-amber-500/30 text-amber-200 hover:bg-amber-500/10">
                <Sword className="h-4 w-4 mr-1.5" /> Lanzar Reto
              </Button>
            </Link>
            <Button size="sm" variant="outline" className="border-cyan-500/30 text-cyan-200 hover:bg-cyan-500/10" onClick={() => setAnnounceOpen(true)}>
              <Megaphone className="h-4 w-4 mr-1.5" /> Anuncio al grupo
            </Button>
            <Button size="sm" variant="outline" className="border-white/15" onClick={() => { setCreatedCredentials([]); setBulkOpen(true); }}>
              <UserPlus className="h-4 w-4 mr-1.5 text-emerald-400" /> Crear en lote
            </Button>
            <Button size="sm" variant="outline" className="border-purple-500/30 text-purple-200 hover:bg-purple-500/10" onClick={() => setExamOpen(true)}>
              <Sparkles className="h-4 w-4 mr-1.5" /> Armar Parcial
            </Button>
            <Button size="sm" className="bg-cyan-600 hover:bg-cyan-500" onClick={() => setAssignOpen(true)}>
              <Plus className="h-4 w-4 mr-1.5" /> Asignar Actividad
            </Button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-white/10 pb-3">
          {[
            { id: "students", label: `Estudiantes (${members.length})`, icon: Users },
            { id: "assignments", label: `Actividades (${assignments.length})`, icon: BookOpen },
            { id: "gradebook", label: "Libro de Notas", icon: Table2 },
            { id: "radar", label: "Radar de Errores", icon: AlertTriangle },
            { id: "map", label: "Personalizar Mapa", icon: MapIcon },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <Button
                key={t.id}
                size="sm"
                variant={tab === t.id ? "default" : "ghost"}
                onClick={() => setTab(t.id as TabId)}
                className={tab === t.id ? "bg-cyan-600 hover:bg-cyan-500 text-white" : "text-slate-300 hover:text-white"}
              >
                <Icon className="h-4 w-4 mr-1.5" /> {t.label}
              </Button>
            );
          })}
        </div>

        {/* TAB 1: STUDENTS */}
        {tab === "students" && (
          <div className="space-y-4">
            <Card className="bg-slate-900/70 border-white/10">
              <CardContent className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-start gap-2.5">
                  <ShieldCheck className="h-5 w-5 text-cyan-400 shrink-0 mt-0.5" />
                  <div>
                    <div className="text-sm font-bold text-white">Controles de convivencia y chat del grupo</div>
                    <p className="text-xs text-slate-400">
                      Tus alumnos siempre podrán escribirte a ti y a soporte, incluso si pausas el chat entre compañeros.
                    </p>
                  </div>
                </div>
                <div className="flex flex-col sm:flex-row gap-4 shrink-0">
                  <label className="flex items-center gap-2.5 cursor-pointer bg-slate-950/60 border border-white/10 rounded-xl px-3 py-2">
                    <Switch
                      checked={cls.allowStudentChat !== false}
                      disabled={updateChatSettingsMutation.isPending}
                      onCheckedChange={(checked) => updateChatSettingsMutation.mutate({ allowStudentChat: checked })}
                    />
                    <div className="leading-tight">
                      <div className="text-xs font-semibold text-white">Chat entre estudiantes</div>
                      <div className="text-[10px] text-slate-400">
                        {cls.allowStudentChat !== false ? "Permitido" : "Pausado en este grupo"}
                      </div>
                    </div>
                  </label>
                  <label className="flex items-center gap-2.5 cursor-pointer bg-slate-950/60 border border-white/10 rounded-xl px-3 py-2">
                    <Switch
                      checked={cls.allowExternalSearch !== false}
                      disabled={updateChatSettingsMutation.isPending}
                      onCheckedChange={(checked) => updateChatSettingsMutation.mutate({ allowExternalSearch: checked })}
                    />
                    <div className="leading-tight">
                      <div className="text-xs font-semibold text-white">Comunidad abierta</div>
                      <div className="text-[10px] text-slate-400">
                        {cls.allowExternalSearch !== false ? "Pueden buscar amigos externos" : "Solo compañeros del grupo/colegio"}
                      </div>
                    </div>
                  </label>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-slate-900/70 border-white/10">
            <CardContent className="p-0 overflow-x-auto">
              {members.length === 0 ? (
                <div className="py-14 text-center text-slate-400 space-y-2">
                  <p>No hay estudiantes todavía. Comparte el código <strong className="font-mono text-cyan-300">{cls.joinCode}</strong> o crea cuentas en lote.</p>
                </div>
              ) : (
                <table className="w-full text-sm">
                  <thead className="bg-slate-950/60 text-xs uppercase text-slate-400 border-b border-white/5">
                    <tr>
                      <th className="text-left p-3">Estudiante</th>
                      <th className="text-center p-3">Estado</th>
                      <th className="text-center p-3">Promedio</th>
                      <th className="text-center p-3">Completados</th>
                      <th className="text-center p-3">Racha</th>
                      <th className="text-right p-3">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {members.map((m) => (
                      <tr key={m.studentId} className="hover:bg-white/5">
                        <td className="p-3">
                          <div className="font-semibold text-white flex items-center gap-2">
                            <span
                              className={`h-2 w-2 rounded-full shrink-0 ${onlineUsers.has(m.studentId) ? "bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.7)]" : "bg-slate-600"}`}
                              title={onlineUsers.has(m.studentId) ? "En línea" : "Desconectado"}
                            />
                            {m.name}
                          </div>
                          <div className="text-xs text-slate-400 pl-4">@{m.username}</div>
                        </td>
                        <td className="p-3 text-center">
                          <Badge className={m.status === "pending" ? "bg-amber-500/20 text-amber-300" : "bg-emerald-500/20 text-emerald-300"}>
                            {m.status === "pending" ? "Pendiente" : "Activo"}
                          </Badge>
                        </td>
                        <td className="p-3 text-center font-bold">{m.avgScore != null ? m.avgScore : "—"}</td>
                        <td className="p-3 text-center">{m.completedCount}</td>
                        <td className="p-3 text-center">{m.streak ? `🔥 ${m.streak}` : "—"}</td>
                        <td className="p-3 text-right">
                          <div className="flex items-center justify-end gap-1">
                            {m.status === "pending" && (
                              <Button
                                size="sm"
                                className="h-7 bg-emerald-600 hover:bg-emerald-500"
                                onClick={() => memberStatusMutation.mutate({ studentId: m.studentId, status: "active" })}
                              >
                                <Check className="h-3.5 w-3.5 mr-1" /> Aprobar
                              </Button>
                            )}
                            <Button
                              size="icon"
                              variant="ghost"
                              className="h-7 w-7 text-cyan-300 hover:text-cyan-200 hover:bg-cyan-500/10"
                              title="Chatear con este estudiante"
                              onClick={() =>
                                window.dispatchEvent(
                                  new CustomEvent("open-chat", {
                                    detail: {
                                      friend: {
                                        id: m.studentId,
                                        name: m.name,
                                        username: m.username,
                                        role: "student",
                                        isOnline: onlineUsers.has(m.studentId),
                                        classroomNames: [cls.name],
                                      },
                                    },
                                  })
                                )
                              }
                            >
                              <MessageCircle className="h-4 w-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 border-white/15 text-xs"
                              onClick={() => {
                                setCatStudent(m);
                                setStudentCatIds(Array.isArray(m.categoryIds) ? m.categoryIds : []);
                              }}
                            >
                              Materias
                            </Button>
                            <Button
                              size="icon"
                              variant="ghost"
                              className="h-7 w-7 text-red-400 hover:text-red-300"
                              title="Retirar del grupo (libera cupo)"
                              onClick={() => {
                                if (confirm(`¿Retirar a ${m.name} de este grupo? Su historial se conserva.`)) {
                                  memberStatusMutation.mutate({ studentId: m.studentId, status: "removed" });
                                }
                              }}
                            >
                              <X className="h-4 w-4" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </CardContent>
          </Card>
          </div>
        )}

        {/* TAB 2: ASSIGNMENTS */}
        {tab === "assignments" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {assignments.length === 0 ? (
              <Card className="md:col-span-2 bg-slate-900/60 border-white/10">
                <CardContent className="py-14 text-center text-slate-400">
                  No hay actividades asignadas. Usa "Asignar Actividad" o "Armar Parcial".
                </CardContent>
              </Card>
            ) : (
              assignments.map((a) => (
                <Card key={a.id} className="bg-slate-900/70 border-white/10">
                  <CardContent className="p-4 flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="font-bold text-white">{a.quizTitle}</div>
                      <div className="text-xs text-slate-400">
                        {a.categoryName} · {a.totalQuestions} preg. · {a.responseMode === "direct_input" ? "Respuesta directa" : "Opción múltiple"}
                      </div>
                      {a.dueAt && (
                        <div className="text-xs text-amber-300">Entrega: {new Date(a.dueAt).toLocaleDateString()}</div>
                      )}
                      {a.notes && <p className="text-xs text-slate-300 mt-1">{a.notes}</p>}
                      <div className="pt-1">
                        <Badge className="bg-cyan-500/20 text-cyan-300 border-cyan-500/30">
                          {a.completedCount} / {a.totalMembers} completaron
                        </Badge>
                      </div>
                    </div>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-8 w-8 text-red-400 shrink-0"
                      onClick={() => {
                        if (confirm("¿Retirar esta actividad del grupo?")) deleteAssignmentMutation.mutate(a.id);
                      }}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        )}

        {/* TAB 3: GRADEBOOK */}
        {tab === "gradebook" && (
          <Card className="bg-slate-900/70 border-white/10">
            <CardHeader className="flex flex-row items-center justify-between pb-3">
              <CardTitle className="text-lg text-white">Libro de Notas</CardTitle>
              <Button size="sm" onClick={exportGradebookCsv} disabled={!gradebook} className="bg-emerald-600 hover:bg-emerald-500">
                <Download className="h-4 w-4 mr-1.5" /> Exportar CSV
              </Button>
            </CardHeader>
            <CardContent className="p-0 overflow-x-auto">
              {gbLoading ? (
                <div className="py-12 flex justify-center"><Loader2 className="h-6 w-6 animate-spin text-cyan-400" /></div>
              ) : !gradebook || gradebook.students?.length === 0 ? (
                <p className="py-12 text-center text-slate-400">Sin datos para mostrar aún.</p>
              ) : (
                <table className="w-full text-xs">
                  <thead className="bg-slate-950/60 border-b border-white/5 text-slate-300">
                    <tr>
                      <th className="text-left p-3 sticky left-0 bg-slate-950">Estudiante</th>
                      {(gradebook.assignments || []).map((a: any) => (
                        <th key={a.id} className="p-2 text-center max-w-[140px] truncate" title={a.quizTitle}>
                          {a.quizTitle}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {(gradebook.students || []).map((st: any) => (
                      <tr key={st.id} className="hover:bg-white/5">
                        <td className="p-3 font-medium text-white sticky left-0 bg-slate-900">{st.name}</td>
                        {(gradebook.assignments || []).map((a: any) => {
                          const cell = gradebook.cells?.[st.id]?.[a.quizId];
                          if (!cell) return <td key={a.id} className="p-2 text-center text-slate-600">—</td>;
                          const color = cell.score == null
                            ? "text-amber-300"
                            : cell.score >= 8
                            ? "text-emerald-300"
                            : cell.score >= 6
                            ? "text-amber-300"
                            : "text-red-300";
                          return (
                            <td key={a.id} className="p-2 text-center">
                              {cell.progressId ? (
                                <Link href={`/teacher/review/${cell.progressId}`}>
                                  <span className={`font-bold underline-offset-2 hover:underline cursor-pointer ${color}`}>
                                    {cell.score != null ? cell.score : "En curso"}
                                  </span>
                                </Link>
                              ) : (
                                <span className={color}>{cell.score ?? "—"}</span>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </CardContent>
          </Card>
        )}

        {/* TAB 4: ERROR RADAR */}
        {tab === "radar" && (
          <Card className="bg-slate-900/70 border-white/10">
            <CardHeader>
              <CardTitle className="text-lg text-white flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-red-400" /> Radar de Errores del Grupo
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {radarLoading ? (
                <div className="py-12 flex justify-center"><Loader2 className="h-6 w-6 animate-spin text-red-400" /></div>
              ) : !radar?.topics || radar.topics.length === 0 ? (
                <p className="py-10 text-center text-slate-400">No se registran errores frecuentes en este grupo todavía.</p>
              ) : (
                radar.topics.map((t: any) => (
                  <div key={t.quizId} className="p-3 rounded-xl bg-slate-950/60 border border-white/5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1 flex-1">
                      <div className="font-semibold text-white text-sm">{t.quizTitle}</div>
                      <div className="text-xs text-slate-400">
                        {t.categoryName} · {t.studentsMissed} / {radar.totalMembers} estudiantes fallaron · {t.wrongAnswers} respuestas incorrectas
                      </div>
                      <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden mt-1">
                        <div className="h-full bg-red-500 rounded-full" style={{ width: `${Math.min(100, t.errorRate)}%` }} />
                      </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <Badge className="bg-red-500/20 text-red-300">{t.errorRate}% error</Badge>
                      <Button
                        size="sm"
                        variant="outline"
                        className="border-cyan-500/30 text-cyan-300"
                        onClick={() => {
                          setAssignForm({ quizId: String(t.quizId), responseMode: "multiple_choice", dueAt: "", notes: "Refuerzo recomendado por Radar de Errores" });
                          setAssignOpen(true);
                        }}
                      >
                        Asignar refuerzo
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        )}

        {/* TAB 5: MAP OVERLAY (FASE 5) */}
        {tab === "map" && (
          <Card className="bg-slate-900/70 border-white/10">
            <CardHeader className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div>
                <CardTitle className="text-lg text-white flex items-center gap-2">
                  <MapIcon className="h-5 w-5 text-emerald-400" /> Personalizar Mapa para este Grupo
                </CardTitle>
                <p className="text-xs text-slate-400 mt-1">
                  Marca metas del periodo (★), atenúa nodos que no evaluarás o incrusta tus propios quizzes en cualquier nodo.
                </p>
              </div>
              <Button onClick={() => saveMapConfigMutation.mutate()} disabled={saveMapConfigMutation.isPending || !mapCatId} className="bg-emerald-600 hover:bg-emerald-500">
                {saveMapConfigMutation.isPending ? <Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> : <Save className="h-4 w-4 mr-1.5" />}
                Guardar mapa
              </Button>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap gap-3">
                <div className="min-w-[200px]">
                  <Label className="text-xs text-slate-400">Materia</Label>
                  <select
                    value={mapCatId}
                    onChange={(e) => { setMapCatId(e.target.value); setMapGrade(""); }}
                    className="w-full h-9 mt-1 rounded-md bg-slate-950 border border-white/10 px-3 text-sm text-white"
                  >
                    {categories.map((c: any) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
                {availableGrades.length > 0 && (
                  <div className="min-w-[140px]">
                    <Label className="text-xs text-slate-400">Grado (opcional)</Label>
                    <select
                      value={mapGrade}
                      onChange={(e) => setMapGrade(e.target.value)}
                      className="w-full h-9 mt-1 rounded-md bg-slate-950 border border-white/10 px-3 text-sm text-white"
                    >
                      <option value="">Mapa completo</option>
                      {availableGrades.map((g) => (
                        <option key={g} value={g}>Grado {g}</option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {mapNodes.length === 0 ? (
                <p className="text-sm text-slate-400 py-8 text-center">Esta materia no tiene nodos de Súper Mapa definidos aún.</p>
              ) : (
                <div className="space-y-2 max-h-[520px] overflow-y-auto pr-1">
                  {mapNodes.map((node) => {
                    const isHidden = hiddenNodeIds.includes(node.id);
                    const isRequired = requiredNodeIds.includes(node.id);
                    const attachedIds: number[] = Array.isArray(customNodeQuizzes[node.id]) ? customNodeQuizzes[node.id].map(Number) : [];
                    return (
                      <div
                        key={node.id}
                        className={`p-3 rounded-xl border transition space-y-2 ${
                          isRequired
                            ? "bg-amber-950/20 border-amber-500/40"
                            : isHidden
                            ? "bg-slate-950/30 border-white/5 opacity-60"
                            : "bg-slate-950/60 border-white/10"
                        }`}
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <div>
                            <div className="font-semibold text-sm text-white flex items-center gap-2">
                              {node.label}
                              {isRequired && <Badge className="bg-amber-500/20 text-amber-300 text-[10px]">★ Meta</Badge>}
                              {isHidden && <Badge variant="outline" className="border-white/20 text-slate-400 text-[10px]">No requerido</Badge>}
                            </div>
                            <div className="text-[11px] text-slate-500 font-mono">{node.id}</div>
                          </div>
                          <div className="flex gap-1.5">
                            <Button
                              size="sm"
                              variant={!isHidden && !isRequired ? "default" : "outline"}
                              className={!isHidden && !isRequired ? "h-7 text-xs bg-slate-700" : "h-7 text-xs border-white/15"}
                              onClick={() => setNodeState(node.id, "normal")}
                            >
                              Normal
                            </Button>
                            <Button
                              size="sm"
                              variant={isRequired ? "default" : "outline"}
                              className={isRequired ? "h-7 text-xs bg-amber-600 hover:bg-amber-500" : "h-7 text-xs border-amber-500/30 text-amber-300"}
                              onClick={() => setNodeState(node.id, "required")}
                            >
                              <Star className="h-3 w-3 mr-1" /> Meta
                            </Button>
                            <Button
                              size="sm"
                              variant={isHidden ? "default" : "outline"}
                              className={isHidden ? "h-7 text-xs bg-slate-600" : "h-7 text-xs border-white/15 text-slate-400"}
                              onClick={() => setNodeState(node.id, "hidden")}
                            >
                              <EyeOff className="h-3 w-3 mr-1" /> Atenuar
                            </Button>
                          </div>
                        </div>

                        {teacherQuizzes.length > 0 && (
                          <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-white/5">
                            <span className="text-[10px] uppercase text-slate-400 mr-1">Quizzes propios:</span>
                            {teacherQuizzes.map((tq: any) => {
                              const active = attachedIds.includes(tq.id);
                              return (
                                <button
                                  type="button"
                                  key={tq.id}
                                  onClick={() => toggleCustomQuizForNode(node.id, tq.id)}
                                  className={`text-[11px] px-2 py-0.5 rounded-full border transition ${
                                    active
                                      ? "bg-cyan-500/20 border-cyan-500/50 text-cyan-200 font-semibold"
                                      : "bg-slate-900 border-white/10 text-slate-400 hover:border-white/25"
                                  }`}
                                >
                                  {active ? "✓ " : "+ "}{tq.title}
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* ASSIGN QUIZ DIALOG */}
        <Dialog open={assignOpen} onOpenChange={setAssignOpen}>
          <DialogContent className="bg-slate-900 border-white/10 text-white max-w-lg">
            <DialogHeader className="pr-10">
              <DialogTitle>Asignar Actividad al Grupo</DialogTitle>
              <DialogDescription className="text-slate-400">
                Elige un cuestionario oficial o uno de tus cuestionarios privados.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-3 py-2">
              <Input
                placeholder="Buscar cuestionario..."
                value={quizSearch}
                onChange={(e) => setQuizSearch(e.target.value)}
                className="bg-slate-950 border-white/10"
              />
              <select
                value={assignForm.quizId}
                onChange={(e) => setAssignForm({ ...assignForm, quizId: e.target.value })}
                className="w-full h-10 rounded-md bg-slate-950 border border-white/10 px-3 text-sm text-white"
              >
                <option value="">Selecciona un cuestionario</option>
                {filteredQuizPool.map((q: any) => (
                  <option key={`${q._isMine ? "t" : "o"}-${q.id}`} value={q.id}>
                    {q._isMine ? "★ [Mío] " : ""}{q.title}
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Modo</Label>
                  <select
                    value={assignForm.responseMode}
                    onChange={(e) => setAssignForm({ ...assignForm, responseMode: e.target.value })}
                    className="w-full h-10 mt-1 rounded-md bg-slate-950 border border-white/10 px-3 text-sm text-white"
                  >
                    <option value="multiple_choice">Opción múltiple</option>
                    <option value="direct_input">Respuesta directa</option>
                  </select>
                </div>
                <div>
                  <Label>Fecha límite</Label>
                  <Input type="date" value={assignForm.dueAt} onChange={(e) => setAssignForm({ ...assignForm, dueAt: e.target.value })} className="bg-slate-950 border-white/10 mt-1" />
                </div>
              </div>
              <div>
                <Label>Notas</Label>
                <Textarea value={assignForm.notes} onChange={(e) => setAssignForm({ ...assignForm, notes: e.target.value })} rows={2} className="bg-slate-950 border-white/10 mt-1" />
              </div>
            </div>
            <DialogFooter>
              <Button variant="ghost" onClick={() => setAssignOpen(false)}>Cancelar</Button>
              <Button onClick={() => assignMutation.mutate()} disabled={assignMutation.isPending || !assignForm.quizId} className="bg-cyan-600 hover:bg-cyan-500">
                {assignMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                Asignar
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* CUSTOM EXAM DIALOG */}
        <Dialog open={examOpen} onOpenChange={setExamOpen}>
          <DialogContent className="bg-slate-900 border-white/10 text-white max-w-lg max-h-[85vh] overflow-y-auto">
            <DialogHeader className="pr-10">
              <DialogTitle className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-purple-400" /> Armar Parcial para {cls.name}
              </DialogTitle>
              <DialogDescription className="text-slate-400">
                Combina preguntas aleatorias de varios cuestionarios en una evaluación privada para tu grupo.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-3 py-2">
              <div>
                <Label>Título del parcial *</Label>
                <Input value={examForm.title} onChange={(e) => setExamForm({ ...examForm, title: e.target.value })} className="bg-slate-950 border-white/10 mt-1" placeholder="Ej: Parcial 1 - Álgebra" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Materia *</Label>
                  <select
                    value={examForm.categoryId}
                    onChange={(e) => setExamForm({ ...examForm, categoryId: e.target.value, sourceQuizIds: [] })}
                    className="w-full h-10 mt-1 rounded-md bg-slate-950 border border-white/10 px-3 text-sm text-white"
                  >
                    <option value="">Selecciona...</option>
                    {categories.map((c: any) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <Label>Cantidad de preguntas</Label>
                  <Input type="number" min={3} max={40} value={examForm.questionCount} onChange={(e) => setExamForm({ ...examForm, questionCount: e.target.value })} className="bg-slate-950 border-white/10 mt-1" />
                </div>
              </div>
              {examForm.categoryId && (
                <div>
                  <Label>Cuestionarios base ({examForm.sourceQuizIds.length} selec.)</Label>
                  <div className="max-h-44 overflow-y-auto mt-1 space-y-1 p-2 bg-slate-950 rounded-lg border border-white/10">
                    {allQuizzes
                      .filter((q: any) => String(q.categoryId) === examForm.categoryId)
                      .map((q: any) => {
                        const checked = examForm.sourceQuizIds.includes(q.id);
                        return (
                          <button
                            type="button"
                            key={q.id}
                            onClick={() =>
                              setExamForm((prev) => ({
                                ...prev,
                                sourceQuizIds: checked ? prev.sourceQuizIds.filter((x) => x !== q.id) : [...prev.sourceQuizIds, q.id],
                              }))
                            }
                            className={`w-full text-left text-xs px-2.5 py-1.5 rounded border transition ${
                              checked ? "bg-purple-500/20 border-purple-500/50 text-purple-200 font-semibold" : "border-transparent text-slate-300 hover:bg-white/5"
                            }`}
                          >
                            {checked ? "✓ " : ""}{q.title}
                          </button>
                        );
                      })}
                  </div>
                </div>
              )}
              <div>
                <Label>Fecha límite (opcional)</Label>
                <Input type="date" value={examForm.dueAt} onChange={(e) => setExamForm({ ...examForm, dueAt: e.target.value })} className="bg-slate-950 border-white/10 mt-1" />
              </div>
            </div>
            <DialogFooter>
              <Button variant="ghost" onClick={() => setExamOpen(false)}>Cancelar</Button>
              <Button
                onClick={() => examMutation.mutate()}
                disabled={examMutation.isPending || !examForm.title || !examForm.categoryId || examForm.sourceQuizIds.length === 0}
                className="bg-purple-600 hover:bg-purple-500"
              >
                {examMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                Crear y Asignar
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* BULK STUDENTS DIALOG */}
        <Dialog open={bulkOpen} onOpenChange={setBulkOpen}>
          <DialogContent className="bg-slate-900 border-white/10 text-white max-w-2xl max-h-[85vh] overflow-y-auto">
            <DialogHeader className="pr-10">
              <DialogTitle>Crear Alumnos sin Correo (en lote)</DialogTitle>
              <DialogDescription className="text-slate-400">
                Pega un nombre completo por línea. Generaremos usuario y contraseña temporal para imprimir o entregar.
              </DialogDescription>
            </DialogHeader>
            {createdCredentials.length === 0 ? (
              <div className="space-y-3 py-2">
                <Textarea
                  rows={8}
                  value={bulkNamesText}
                  onChange={(e) => setBulkNamesText(e.target.value)}
                  placeholder={"Sofía Martínez\nMateo Gómez\nValentina Ruiz"}
                  className="bg-slate-950 border-white/10 font-mono text-sm"
                />
                <DialogFooter>
                  <Button variant="ghost" onClick={() => setBulkOpen(false)}>Cancelar</Button>
                  <Button onClick={() => bulkMutation.mutate()} disabled={bulkMutation.isPending || !bulkNamesText.trim()} className="bg-emerald-600 hover:bg-emerald-500">
                    {bulkMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                    Generar cuentas
                  </Button>
                </DialogFooter>
              </div>
            ) : (
              <div className="space-y-4 py-2">
                <div className="flex flex-wrap gap-2 justify-end print:hidden">
                  <Button size="sm" variant="outline" className="border-white/15" onClick={copyCredentialsCsv}>
                    <Copy className="h-4 w-4 mr-1.5" /> Copiar CSV
                  </Button>
                  <Button size="sm" className="bg-cyan-600 hover:bg-cyan-500" onClick={() => window.print()}>
                    <Printer className="h-4 w-4 mr-1.5" /> Imprimir tarjetas
                  </Button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {createdCredentials.map((c) => (
                    <div key={c.id} className="p-3 rounded-xl border border-dashed border-cyan-500/40 bg-slate-950 text-xs space-y-1">
                      <div className="font-bold text-sm text-white">{c.name}</div>
                      <div className="text-slate-300">Usuario: <span className="font-mono text-cyan-300 font-bold">{c.username}</span></div>
                      <div className="text-slate-300">Clave: <span className="font-mono text-emerald-300 font-bold">{c.password}</span></div>
                      <div className="text-[10px] text-slate-500">Grupo: {cls.name} · app.alanmath.com</div>
                    </div>
                  ))}
                </div>
                <DialogFooter className="print:hidden">
                  <Button onClick={() => setBulkOpen(false)}>Listo</Button>
                </DialogFooter>
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* STUDENT CATEGORIES DIALOG */}
        <Dialog open={!!catStudent} onOpenChange={(o) => !o && setCatStudent(null)}>
          <DialogContent className="bg-slate-900 border-white/10 text-white max-w-md">
            <DialogHeader className="pr-10">
              <DialogTitle>Materias de {catStudent?.name}</DialogTitle>
              <DialogDescription className="text-slate-400">
                Ajusta las materias asignadas dentro de tu plan.
              </DialogDescription>
            </DialogHeader>
            <div className="grid grid-cols-2 gap-2 max-h-60 overflow-y-auto py-2">
              {categories.map((cat: any) => {
                const active = studentCatIds.includes(cat.id);
                return (
                  <button
                    type="button"
                    key={cat.id}
                    onClick={() =>
                      setStudentCatIds((prev) =>
                        active ? prev.filter((x) => x !== cat.id) : [...prev, cat.id]
                      )
                    }
                    className={`text-left text-xs px-2.5 py-2 rounded border transition ${
                      active ? "bg-cyan-500/20 border-cyan-500/50 text-cyan-200 font-semibold" : "bg-slate-950 border-white/10 text-slate-300"
                    }`}
                  >
                    {active ? "✓ " : ""}{cat.name}
                  </button>
                );
              })}
            </div>
            <DialogFooter>
              <Button variant="ghost" onClick={() => setCatStudent(null)}>Cancelar</Button>
              <Button onClick={() => updateStudentCatsMutation.mutate()} disabled={updateStudentCatsMutation.isPending} className="bg-cyan-600 hover:bg-cyan-500">
                Guardar
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* ANUNCIO AL GRUPO DIALOG */}
        <Dialog open={announceOpen} onOpenChange={setAnnounceOpen}>
          <DialogContent className="bg-slate-900 border-white/10 text-white max-w-md">
            <DialogHeader className="pr-10">
              <DialogTitle className="flex items-center gap-2">
                <Megaphone className="h-5 w-5 text-cyan-400" />
                Anuncio a {cls.name}
              </DialogTitle>
              <DialogDescription className="text-slate-400">
                Este mensaje llegará directamente al chat privado de todos los estudiantes activos del grupo.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-2 py-2">
              <Label className="text-xs text-slate-300">Mensaje</Label>
              <Textarea
                rows={4}
                maxLength={1500}
                placeholder="Ej: ¡Hola chicos! Recuerden completar el parcial antes del viernes y avísenme si tienen dudas."
                value={announceText}
                onChange={(e) => setAnnounceText(e.target.value)}
                className="bg-slate-950 border-white/15 text-white"
              />
              <div className="text-right text-[10px] text-slate-500">{announceText.length}/1500</div>
            </div>
            <DialogFooter>
              <Button variant="ghost" onClick={() => setAnnounceOpen(false)}>Cancelar</Button>
              <Button
                onClick={() => announceMutation.mutate()}
                disabled={!announceText.trim() || announceMutation.isPending}
                className="bg-cyan-600 hover:bg-cyan-500"
              >
                {announceMutation.isPending && <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />}
                Enviar anuncio
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
