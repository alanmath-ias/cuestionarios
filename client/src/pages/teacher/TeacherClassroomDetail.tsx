import { useState, useEffect, useMemo } from "react";
import { useRoute, useLocation, Link } from "wouter";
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
import { useSession } from "@/hooks/useSession";
import { UserCategoriesDialog } from "@/components/admin/UserCategoriesDialog";
import { TooltipProvider } from "@/components/ui/tooltip";
import { TeacherHint, formatGradeLabel, resolveClassroomMaps } from "@/components/teacher/TeacherHint";
import { ClassroomFormDialog } from "@/components/teacher/ClassroomFormDialog";
import { useSmartBack, replaceCurrentAppRoute } from "@/lib/smart-back";
import { buildTeacherRestrictedMapHref } from "@shared/subject-grades";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { getMapNodesForCategory } from "@/data/roadmap-registry";
import {
  ArrowLeft,
  ArrowRight,
  ArrowDown,
  ChevronDown,
  ChevronUp,
  List,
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
  Eye,
  EyeOff,
  Save,
  Sparkles,
  Sword,
  Megaphone,
  MessageCircle,
  ShieldCheck,
  Pencil,
} from "lucide-react";

type TabId = "students" | "assignments" | "gradebook" | "radar" | "map";

export default function TeacherClassroomDetail() {
  const [, params] = useRoute("/teacher/classrooms/:id");
  const [, setLocation] = useLocation();
  const goBack = useSmartBack("/teacher/classrooms");
  const classroomId = Number(params?.id);
  const { toast } = useToast();
  const { onlineUsers, setOnlineUsers } = useDuel();
  const { session } = useSession();
  const isTeacherRole = session?.role === "teacher";
  const VALID_TABS: TabId[] = ["students", "assignments", "gradebook", "radar", "map"];
  const readTabFromUrl = (): TabId => {
    if (typeof window === "undefined") return "students";
    const t = new URLSearchParams(window.location.search).get("tab") as TabId | null;
    return t && VALID_TABS.includes(t) ? t : "students";
  };
  const [tab, setTab] = useState<TabId>(readTabFromUrl);
  const [tab5HasChanges, setTab5HasChanges] = useState(false);
  const [manualEditorOpen, setManualEditorOpen] = useState(false);

  const hydrateTab5FromConfig = (cfg: any) => {
    setHiddenNodeIds(Array.isArray(cfg?.hiddenNodeIds) ? cfg.hiddenNodeIds.map(String) : []);
    setRequiredNodeIds(Array.isArray(cfg?.requiredNodeIds) ? cfg.requiredNodeIds.map(String) : []);
    setCustomNodeQuizzes(
      cfg?.customNodeQuizzes && typeof cfg.customNodeQuizzes === "object" ? cfg.customNodeQuizzes : {}
    );
    setTab5HasChanges(false);
  };

  const handleSelectTab = (nextTab: TabId) => {
    if (tab === "map" && nextTab !== "map" && tab5HasChanges) {
      if (!window.confirm("Tienes cambios sin guardar en la lista manual. ¿Descartarlos y salir de esta pestaña?")) {
        return;
      }
      hydrateTab5FromConfig(mapConfigData);
    }
    setTab(nextTab);
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (nextTab === "students") params.delete("tab");
      else params.set("tab", nextTab);
      const nextUrl = window.location.pathname + (params.toString() ? `?${params.toString()}` : "");
      window.history.replaceState({}, "", nextUrl);
      replaceCurrentAppRoute(nextUrl);
    }
  };

  useEffect(() => {
    const syncTab = () => setTab(readTabFromUrl());
    window.addEventListener("popstate", syncTab);
    return () => window.removeEventListener("popstate", syncTab);
  }, []);

  // Group announcement dialog
  const [announceOpen, setAnnounceOpen] = useState(false);
  const [announceText, setAnnounceText] = useState("");

  // Assign quiz dialog
  const [assignOpen, setAssignOpen] = useState(false);
  const [assignModalTab, setAssignModalTab] = useState<"maps" | "text">("maps");
  const [assignScope, setAssignScope] = useState<"all" | "specific">("all");
  const [assignStudentIds, setAssignStudentIds] = useState<number[]>([]);
  const [assignForm, setAssignForm] = useState({
    quizId: "",
    responseMode: "multiple_choice",
    dueAt: "",
    notes: "",
  });
  const [quizSearch, setQuizSearch] = useState("");
  const [radarAssignFallback, setRadarAssignFallback] = useState<{ id: string; title: string } | null>(null);

  // Custom exam dialog
  const [examOpen, setExamOpen] = useState(false);
  const [examModalTab, setExamModalTab] = useState<"maps" | "text">("maps");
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

  // Per-student categories & grades dialog
  const [catStudent, setCatStudent] = useState<any>(null);

  // Edit classroom / assigned maps dialog
  const [editClassroomOpen, setEditClassroomOpen] = useState(false);

  // Map overlay state (Fase 5) — strictly scoped to maps assigned to this classroom
  const [selectedMapKey, setSelectedMapKey] = useState<string>("");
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

  const { data: teacherDashData } = useQuery<any>({
    queryKey: ["/api/teacher/dashboard"],
    enabled: isTeacherRole,
    staleTime: 60 * 1000,
  });

  const teacherProfile = teacherDashData?.profile;

  const unlockedCategories = useMemo(() => {
    if (!isTeacherRole || !teacherProfile || teacherProfile.isUnlimitedCategories) {
      return categories;
    }
    if (!teacherProfile.licenseActive) return [];
    const hasExplicitAllowlist =
      Array.isArray(teacherProfile.effectiveAllowedCategoryIds) && teacherProfile.effectiveAllowedCategoryIds.length > 0;
    if (hasExplicitAllowlist) {
      const allowed = teacherProfile.effectiveAllowedCategoryIds.map(Number);
      return categories.filter((c: any) => allowed.includes(Number(c.id)));
    }
    if (teacherProfile.effectiveMaxCategories !== null) {
      const usedIds = (teacherProfile.usedCategoryIds || []).map(Number);
      if (usedIds.length < teacherProfile.effectiveMaxCategories) return categories;
      return categories.filter((c: any) => usedIds.includes(Number(c.id)));
    }
    return categories;
  }, [isTeacherRole, teacherProfile, categories]);

  const getFallbackMapHref = (categoryId: number, extraQuery: string) => {
    const restrictedMap =
      isTeacherRole && teacherProfile && !teacherProfile.isUnlimitedCategories
        ? teacherProfile.effectiveAllowedCategoryGrades
        : null;
    return buildTeacherRestrictedMapHref(categoryId, restrictedMap, extraQuery);
  };

  const classroomMaps = useMemo(
    () => resolveClassroomMaps(detail?.classroom, categories, teacherProfile),
    [detail?.classroom, categories, teacherProfile]
  );

  useEffect(() => {
    if (classroomMaps.length === 0) {
      if (selectedMapKey !== "") setSelectedMapKey("");
      return;
    }
    if (!classroomMaps.some((m) => m.scopeKey === selectedMapKey)) {
      setSelectedMapKey(classroomMaps[0].scopeKey);
    }
  }, [classroomMaps, selectedMapKey]);

  useEffect(() => {
    if (classroomMaps.length === 0 || !examForm.categoryId) return;
    if (!classroomMaps.some((m) => String(m.categoryId) === String(examForm.categoryId))) {
      setExamForm((prev) => ({
        ...prev,
        categoryId: String(classroomMaps[0].categoryId),
        sourceQuizIds: [],
      }));
    }
  }, [classroomMaps, examForm.categoryId]);

  const selectedMap = useMemo(
    () => classroomMaps.find((m) => m.scopeKey === selectedMapKey) || classroomMaps[0] || null,
    [classroomMaps, selectedMapKey]
  );
  const mapCatId = selectedMap ? String(selectedMap.categoryId) : "";
  const mapGrade = selectedMap?.grade || "";

  const { data: allQuizzes = [] } = useQuery<any[]>({
    queryKey: ["/api/quizzes"],
  });

  const { data: teacherQuizzes = [] } = useQuery<any[]>({
    queryKey: ["/api/teacher/quizzes"],
  });

  const { data: mapConfigData, isFetching: isFetchingMapConfig, dataUpdatedAt: mapConfigUpdatedAt } = useQuery<any>({
    queryKey: [`/api/teacher/classrooms/${classroomId}/map-config/${mapCatId}?grade=${mapGrade}`],
    enabled: Number.isFinite(classroomId) && tab === "map" && !!mapCatId,
    staleTime: 0,
    refetchOnMount: "always",
    refetchOnWindowFocus: false,
  });

  const classroomActiveStudentCount = useMemo(
    () => (detail?.members || []).filter((m: any) => !m.status || m.status === "active").length,
    [detail?.members]
  );

  const classroomForForm = useMemo(
    () => (detail?.classroom ? { ...detail.classroom, studentCount: classroomActiveStudentCount } : null),
    [detail?.classroom, classroomActiveStudentCount]
  );

  useEffect(() => {
    if (tab === "map" && mapConfigData) {
      hydrateTab5FromConfig(mapConfigData);
    }
  }, [tab, mapConfigData, mapConfigUpdatedAt]);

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
      queryClient.invalidateQueries({ queryKey: [`/api/teacher/classrooms/${classroomId}/gradebook`] });
      queryClient.invalidateQueries({ queryKey: [`/api/teacher/classrooms/${classroomId}/error-radar`] });
      queryClient.invalidateQueries({ queryKey: ["/api/teacher/classrooms"] });
      queryClient.invalidateQueries({ queryKey: ["/api/teacher/dashboard"] });
      toast({ title: "Estudiante actualizado" });
    },
    onError: (err: any) => {
      toast({ title: "Error", description: err?.message || "No se pudo actualizar.", variant: "destructive" });
    },
  });

  const assignMutation = useMutation({
    mutationFn: async () => {
      if (assignScope === "specific" && assignStudentIds.length === 0) {
        throw new Error("Selecciona al menos un estudiante.");
      }
      const payload: Record<string, any> = {
        quizId: Number(assignForm.quizId),
        responseMode: assignForm.responseMode,
        dueAt: assignForm.dueAt || null,
        notes: assignForm.notes || null,
      };
      if (assignScope === "specific") {
        payload.studentIds = assignStudentIds;
      }
      return apiRequest("POST", `/api/teacher/classrooms/${classroomId}/assignments`, payload);
    },
    onSuccess: () => {
      refetchDetail();
      queryClient.invalidateQueries({ queryKey: [`/api/teacher/classrooms/${classroomId}/gradebook`] });
      queryClient.invalidateQueries({ queryKey: ["/api/teacher/classrooms"] });
      queryClient.invalidateQueries({ queryKey: ["/api/teacher/dashboard"] });
      setAssignOpen(false);
      setAssignScope("all");
      setAssignStudentIds([]);
      setAssignForm({ quizId: "", responseMode: "multiple_choice", dueAt: "", notes: "" });
      toast({
        title:
          assignScope === "specific"
            ? "Actividad asignada a estudiantes seleccionados"
            : "Actividad asignada al grupo",
      });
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
      queryClient.invalidateQueries({ queryKey: [`/api/teacher/classrooms/${classroomId}/gradebook`] });
      queryClient.invalidateQueries({ queryKey: ["/api/teacher/classrooms"] });
      queryClient.invalidateQueries({ queryKey: ["/api/teacher/dashboard"] });
      toast({ title: "Actividad retirada del grupo" });
    },
    onError: (err: any) => {
      toast({ title: "Error", description: err?.message || "No se pudo retirar la actividad.", variant: "destructive" });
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
      queryClient.invalidateQueries({ queryKey: [`/api/teacher/classrooms/${classroomId}/gradebook`] });
      queryClient.invalidateQueries({ queryKey: ["/api/teacher/classrooms"] });
      queryClient.invalidateQueries({ queryKey: ["/api/teacher/dashboard"] });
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
      queryClient.invalidateQueries({ queryKey: [`/api/teacher/classrooms/${classroomId}/gradebook`] });
      queryClient.invalidateQueries({ queryKey: [`/api/teacher/classrooms/${classroomId}/error-radar`] });
      queryClient.invalidateQueries({ queryKey: ["/api/teacher/classrooms"] });
      queryClient.invalidateQueries({ queryKey: ["/api/teacher/dashboard"] });
      setCreatedCredentials(data?.students || []);
      setBulkNamesText("");
      toast({ title: `Se crearon ${data?.students?.length || 0} cuentas`, description: "Guarda o imprime sus credenciales." });
    },
    onError: (err: any) => {
      toast({ title: "Error", description: err?.message || "No se pudieron crear los estudiantes.", variant: "destructive" });
    },
  });

  const handleMemberSavedCategories = () => {
    refetchDetail();
  };

  const saveMapConfigMutation = useMutation({
    mutationFn: async () =>
      apiRequest("PUT", `/api/teacher/classrooms/${classroomId}/map-config/${mapCatId}`, {
        grade: mapGrade,
        hiddenNodeIds,
        requiredNodeIds,
        customNodeQuizzes,
      }),
    onSuccess: () => {
      const prefix = `/api/teacher/classrooms/${classroomId}/map-config/`;
      queryClient.invalidateQueries({
        predicate: (q) => String(q.queryKey[0] || "").startsWith(prefix),
      });
      queryClient.invalidateQueries({ queryKey: [`/api/teacher/classrooms/${classroomId}/detail`] });
      queryClient.invalidateQueries({ queryKey: ["/api/teacher/classrooms"] });
      queryClient.invalidateQueries({ queryKey: ["/api/teacher/dashboard"] });
      setTab5HasChanges(false);
      toast({ title: "Mapa del grupo guardado", description: "Los estudiantes verán tus metas, nodos ocultos y quizzes propios sin alterar el Mapa Oficial." });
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
        const isTargeted =
          !Array.isArray(a.targetStudentIds) ||
          a.targetStudentIds.length === 0 ||
          a.targetStudentIds.map(Number).includes(Number(st.id));
        if (!isTargeted) return "N/A";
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
  const filteredQuizPool = (() => {
    const query = quizSearch.toLowerCase();
    const matches = quizPool
      .filter((q) => `${q.title} ${q.categoryName || ""}`.toLowerCase().includes(query))
      .slice(0, 60);
    if (assignForm.quizId && !matches.some((q) => String(q.id) === String(assignForm.quizId))) {
      const selected = quizPool.find((q) => String(q.id) === String(assignForm.quizId));
      if (selected) return [selected, ...matches];
      if (radarAssignFallback && radarAssignFallback.id === String(assignForm.quizId)) {
        return [{ id: Number(radarAssignFallback.id), title: radarAssignFallback.title, _isMine: false }, ...matches];
      }
    }
    return matches;
  })();

  const mapNodes = mapCatId ? getMapNodesForCategory(mapCatId, mapGrade) : [];
  const editableMapNodes = mapNodes.filter((n) => !n.id.endsWith("mastery"));
  const editableNodeIdSet = new Set(editableMapNodes.map((n) => n.id));
  const hiddenEditableCount = hiddenNodeIds.filter((id) => editableNodeIdSet.has(id)).length;
  const requiredEditableCount = requiredNodeIds.filter((id) => editableNodeIdSet.has(id)).length;
  const visibleEditableCount = Math.max(0, editableMapNodes.length - hiddenEditableCount);
  const attachedCustomQuizCount = Object.entries(customNodeQuizzes).reduce(
    (acc, [nodeId, list]) => acc + (editableNodeIdSet.has(nodeId) && Array.isArray(list) ? list.length : 0),
    0
  );
  const isCurrentMapCustomized =
    hiddenEditableCount > 0 || requiredEditableCount > 0 || attachedCustomQuizCount > 0;

  const setNodeState = (nodeId: string, state: "normal" | "required" | "hidden") => {
    setHiddenNodeIds((prev) => {
      const next = prev.filter((x) => x !== nodeId);
      return state === "hidden" ? [...next, nodeId] : next;
    });
    setRequiredNodeIds((prev) => {
      const next = prev.filter((x) => x !== nodeId);
      return state === "required" ? [...next, nodeId] : next;
    });
    setTab5HasChanges(true);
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
    setTab5HasChanges(true);
  };

  const openMapFromTab5 = async (previewStudent: boolean) => {
    if (!mapCatId || isFetchingMapConfig) return;
    if (tab5HasChanges) {
      try {
        await saveMapConfigMutation.mutateAsync();
      } catch {
        return;
      }
    }
    const qs = `view=roadmap${mapGrade ? `&grade=${mapGrade}` : ""}&customizeClassroomId=${cls.id}${previewStudent ? "&previewStudent=1" : ""}`;
    setLocation(`/category/${mapCatId}?${qs}`);
  };

  const handleSwitchMapKey = (nextKey: string) => {
    if (nextKey === selectedMapKey) return;
    if (
      tab5HasChanges &&
      !window.confirm("Tienes cambios sin guardar en la lista manual. ¿Descartarlos y cambiar de mapa?")
    ) {
      return;
    }
    setHiddenNodeIds([]);
    setRequiredNodeIds([]);
    setCustomNodeQuizzes({});
    setTab5HasChanges(false);
    setSelectedMapKey(nextKey);
  };

  const activeGroupStudents = members.filter((m: any) => !m.status || m.status === "active");

  const handleOpenAssignActivity = () => {
    if (classroomMaps.length === 1) {
      const only = classroomMaps[0];
      setLocation(`${only.mapHref}&assignClassroomId=${cls.id}`);
      return;
    }
    setAssignModalTab("maps");
    setAssignOpen(true);
  };

  const handleOpenExamBuilder = () => {
    if (classroomMaps.length === 1) {
      const only = classroomMaps[0];
      setLocation(`${only.mapHref}&examClassroomId=${cls.id}`);
      return;
    }
    if (classroomMaps.length > 0 && !examForm.categoryId) {
      setExamForm((prev) => ({ ...prev, categoryId: String(classroomMaps[0].categoryId) }));
    }
    setExamModalTab("maps");
    setExamOpen(true);
  };

  const selectedMapDisplayLabel = selectedMap?.label || "Mapa";

  const singleGroupCategoryName =
    classroomMaps.length === 1 ? classroomMaps[0].label : null;

  return (
    <TooltipProvider delayDuration={450}>
    <div className="min-h-screen bg-slate-950 text-slate-100 p-4 md:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" onClick={goBack} className="text-slate-400 hover:text-white" title="Volver">
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
              <h1 className="text-2xl md:text-3xl font-black text-white">{cls.name}</h1>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 mt-1">
                {cls.grade && <Badge variant="outline" className="border-white/15 text-slate-300">{formatGradeLabel(cls.grade)}</Badge>}
                <button onClick={copyJoinLink} className="inline-flex items-center gap-1 font-mono text-cyan-300 hover:text-cyan-200">
                  Código: {cls.joinCode} <Copy className="h-3 w-3" />
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 mt-2">
                {classroomMaps.length === 0 ? (
                  <Badge variant="outline" className="border-white/10 text-slate-400 text-[10.5px]">
                    Sin materia asignada todavía
                  </Badge>
                ) : (
                  classroomMaps.map((m) => (
                    <TeacherHint
                      key={m.scopeKey}
                      content={
                        m.isCustomized
                          ? `Abrir versión adaptada de ${cls.name} (${m.statusLabel}). El Mapa Oficial sigue intacto.`
                          : `Abrir ${m.label} (mapa completo, sin personalizar aún).`
                      }
                      side="bottom"
                    >
                      <Link href={m.studentViewHref} className="inline-flex">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border transition cursor-pointer ${
                            m.isCustomized
                              ? "bg-teal-500/20 border-teal-400/45 text-teal-200 hover:bg-teal-500/30 hover:text-white"
                              : "bg-emerald-500/15 border-emerald-400/40 text-emerald-200 hover:bg-emerald-500/25 hover:text-white"
                          }`}
                        >
                          <MapIcon className="h-3 w-3 shrink-0" />
                          <span>{m.label}</span>
                          <span
                            className={`text-[9.5px] px-1.5 py-0 rounded font-semibold ${
                              m.isCustomized
                                ? "bg-teal-950/80 text-teal-300 border border-teal-400/30"
                                : "bg-emerald-950/60 text-emerald-300/90 border border-emerald-400/25"
                            }`}
                          >
                            {m.isCustomized ? `Personalizado · ${m.statusLabel}` : "Completo"}
                          </span>
                        </span>
                      </Link>
                    </TeacherHint>
                  ))
                )}
                <TeacherHint content="Agregar o cambiar las materias y grados (o Súper Mapas) asignados a este grupo." side="bottom">
                  <button
                    type="button"
                    onClick={() => setEditClassroomOpen(true)}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-semibold border border-white/15 bg-slate-900/70 text-slate-300 hover:border-cyan-400/50 hover:text-cyan-200 transition cursor-pointer"
                  >
                    <Pencil className="h-2.5 w-2.5 shrink-0" />
                    <span>{classroomMaps.length === 0 ? "Asignar materias" : "Editar materias"}</span>
                  </button>
                </TeacherHint>
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <TeacherHint content="Inicia un duelo o competencia en vivo con los estudiantes de este grupo." side="bottom">
              <Link href={`/teacher/challenges?classroomId=${cls.id}`} className="inline-flex">
                <Button size="sm" variant="outline" className="border-amber-500/30 text-amber-200 hover:bg-amber-500/10">
                  <Sword className="h-4 w-4 mr-1.5" /> Lanzar Reto
                </Button>
              </Link>
            </TeacherHint>
            <TeacherHint content="Envía un mensaje directo al chat privado de todos los alumnos activos." side="bottom">
              <Button size="sm" variant="outline" className="border-cyan-500/30 text-cyan-200 hover:bg-cyan-500/10" onClick={() => setAnnounceOpen(true)}>
                <Megaphone className="h-4 w-4 mr-1.5" /> Anuncio al grupo
              </Button>
            </TeacherHint>
            <TeacherHint content="Crea cuentas con usuario y clave temporal imprimible para niños sin email." side="bottom">
              <Button size="sm" variant="outline" className="border-white/15" onClick={() => { setCreatedCredentials([]); setBulkOpen(true); }}>
                <UserPlus className="h-4 w-4 mr-1.5 text-emerald-400" /> Alumnos sin correo
              </Button>
            </TeacherHint>
            <TeacherHint
              content={
                singleGroupCategoryName
                  ? `Abre el mapa de ${singleGroupCategoryName} en Modo Parcial para elegir temas visualmente.`
                  : "Elige un mapa del grupo para seleccionar los temas del parcial visualmente (o ármalo por lista)."
              }
              side="bottom"
            >
              <Button size="sm" variant="outline" className="border-purple-500/30 text-purple-200 hover:bg-purple-500/10" onClick={handleOpenExamBuilder}>
                <Sparkles className="h-4 w-4 mr-1.5" /> Armar Parcial
              </Button>
            </TeacherHint>
            <TeacherHint
              content={
                singleGroupCategoryName
                  ? `Abre el mapa de ${singleGroupCategoryName} para elegir actividades visualmente.`
                  : "Elige actividades desde un mapa o asigna uno de tus quizzes propios."
              }
              side="bottom"
            >
              <Button size="sm" className="bg-cyan-600 hover:bg-cyan-500" onClick={handleOpenAssignActivity}>
                <Plus className="h-4 w-4 mr-1.5" /> Asignar Actividad
              </Button>
            </TeacherHint>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-white/10 pb-3">
          {[
            { id: "students", label: `Estudiantes (${members.length})`, icon: Users, hint: "Lista de alumnos, materias asignadas y controles de chat del grupo." },
            { id: "assignments", label: `Actividades (${assignments.length})`, icon: BookOpen, hint: "Tareas y parciales asignados actualmente a este grupo." },
            { id: "gradebook", label: "Libro de Notas", icon: Table2, hint: "Tabla consolidada de puntajes de todos tus estudiantes por actividad." },
            { id: "radar", label: "Radar de Errores", icon: AlertTriangle, hint: "Detecta los temas donde más falla el grupo y asigna refuerzo en 1 clic." },
            { id: "map", label: "Personalizar Mapa", icon: MapIcon, hint: "Oculta temas que no verás (el mapa se compacta solo) o marca metas ★." },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <TeacherHint key={t.id} content={t.hint} side="bottom">
                <Button
                  size="sm"
                  variant={tab === t.id ? "default" : "ghost"}
                  onClick={() => handleSelectTab(t.id as TabId)}
                  className={tab === t.id ? "bg-cyan-600 hover:bg-cyan-500 text-white" : "text-slate-300 hover:text-white"}
                >
                  <Icon className="h-4 w-4 mr-1.5" /> {t.label}
                </Button>
              </TeacherHint>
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
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-900/55 border border-white/10 rounded-xl px-4 py-3">
              <p className="text-xs text-slate-300">
                Asigna navegando directamente el mapa de tu grupo o busca un cuestionario privado por texto.
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  size="sm"
                  className="bg-emerald-600 hover:bg-emerald-500 text-white"
                  onClick={handleOpenAssignActivity}
                >
                  <MapIcon className="h-4 w-4 mr-1.5" /> Asignar desde el mapa
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="border-white/15"
                  onClick={() => {
                    setAssignModalTab("text");
                    setAssignOpen(true);
                  }}
                >
                  <Plus className="h-4 w-4 mr-1.5" /> Quiz privado / por texto
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="border-purple-500/35 text-purple-200 hover:bg-purple-500/15"
                  onClick={() => {
                    if (classroomMaps.length > 0 && !examForm.categoryId) {
                      setExamForm((prev) => ({ ...prev, categoryId: String(classroomMaps[0].categoryId) }));
                    }
                    setExamModalTab("text");
                    setExamOpen(true);
                  }}
                >
                  <Sparkles className="h-4 w-4 mr-1.5" /> Parcial por lista
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {assignments.length === 0 ? (
              <Card className="md:col-span-2 bg-slate-900/60 border-white/10">
                <CardContent className="py-14 text-center text-slate-400">
                  No hay actividades asignadas. Usa "Asignar desde el mapa" o "Armar Parcial".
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
                          const isTargeted =
                            !Array.isArray(a.targetStudentIds) ||
                            a.targetStudentIds.length === 0 ||
                            a.targetStudentIds.map(Number).includes(Number(st.id));
                          if (!isTargeted) {
                            return (
                              <td
                                key={a.id}
                                className="p-2 text-center text-slate-600/70 italic text-[10.5px]"
                                title="No asignado a este estudiante"
                              >
                                N/A
                              </td>
                            );
                          }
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
                          setQuizSearch("");
                          setRadarAssignFallback({ id: String(t.quizId), title: String(t.quizTitle || `Cuestionario #${t.quizId}`) });
                          setAssignForm({ quizId: String(t.quizId), responseMode: "multiple_choice", dueAt: "", notes: "Refuerzo recomendado por Radar de Errores" });
                          setAssignScope("all");
                          setAssignStudentIds([]);
                          setAssignModalTab("text");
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
            <CardHeader className="pb-4">
              <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
                <div>
                  <CardTitle className="text-lg text-white flex items-center gap-2">
                    <MapIcon className="h-5 w-5 text-emerald-400" /> Personalizar Mapa para este Grupo
                  </CardTitle>
                  <p className="text-xs text-slate-400 mt-1">
                    Adapta únicamente los mapas asignados a <strong className="text-slate-200">{cls.name}</strong> sin afectar otros grupos ni el Mapa Oficial.
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setEditClassroomOpen(true)}
                  className="h-8 text-xs border-white/15 text-slate-200 hover:border-cyan-400/50 hover:text-cyan-200 shrink-0 self-start"
                >
                  <Pencil className="h-3.5 w-3.5 mr-1.5" /> Editar materias del grupo
                </Button>
              </div>

              {classroomMaps.length > 1 && (
                <div className="flex flex-wrap items-center gap-2 pt-3 mt-3 border-t border-white/10">
                  <span className="text-[11px] font-semibold text-slate-400 mr-1">
                    Mapas de {cls.name}:
                  </span>
                  {classroomMaps.map((m) => {
                    const isActive = selectedMap?.scopeKey === m.scopeKey;
                    return (
                      <button
                        key={m.scopeKey}
                        type="button"
                        onClick={() => handleSwitchMapKey(m.scopeKey)}
                        className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-full text-xs font-semibold border transition cursor-pointer ${
                          isActive
                            ? "bg-teal-500/25 border-teal-400/60 text-white shadow-sm"
                            : "bg-slate-950/70 border-white/10 text-slate-300 hover:border-white/25 hover:text-white"
                        }`}
                      >
                        <MapIcon className="h-3 w-3 shrink-0 text-teal-300" />
                        <span>{m.label}</span>
                        {m.isCustomized && (
                          <span className="text-[9.5px] px-1.5 py-0 rounded-full bg-teal-950/90 text-teal-300 border border-teal-400/35">
                            {m.statusLabel}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </CardHeader>
            <CardContent className="space-y-5">
              {classroomMaps.length === 0 ? (
                <div className="rounded-xl border border-dashed border-white/15 bg-slate-950/50 p-10 text-center space-y-3">
                  <MapIcon className="h-10 w-10 mx-auto text-slate-600" />
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-white">Este grupo aún no tiene mapas asignados</p>
                    <p className="text-xs text-slate-400 max-w-md mx-auto">
                      Asigna al menos una materia (con su grado específico y/o Súper Mapa) para poder personalizar qué temas verán sus estudiantes.
                    </p>
                  </div>
                  <Button
                    size="sm"
                    onClick={() => setEditClassroomOpen(true)}
                    className="bg-cyan-600 hover:bg-cyan-500 text-white font-semibold"
                  >
                    <Plus className="h-4 w-4 mr-1.5" /> Asignar materias a este grupo
                  </Button>
                </div>
              ) : (
                <>
              {mapCatId && (
                <div className="grid grid-cols-1 lg:grid-cols-[1fr_auto_1fr] items-stretch gap-3">
                  {/* Card 1: Mapa Oficial (Base) */}
                  <div className="rounded-xl p-4 bg-slate-950/70 border border-blue-500/25 flex flex-col justify-between gap-3">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10.5px] uppercase tracking-wider font-extrabold text-blue-300">
                          Mapa Oficial (Base)
                        </span>
                        <Badge variant="outline" className="border-blue-400/35 text-blue-200 bg-blue-500/10 text-[10px]">
                          Original
                        </Badge>
                      </div>
                      <div className="text-base font-bold text-white">{selectedMapDisplayLabel}</div>
                      <div className="text-xs text-slate-300">
                        {editableMapNodes.length} tema{editableMapNodes.length === 1 ? "" : "s"} totales · 0 ocultos
                      </div>
                      <div className="text-[11px] text-slate-400">
                        Inmutable para todos los grupos
                      </div>
                    </div>
                    <div className="pt-1">
                      <Link href={`/category/${mapCatId}?view=roadmap${mapGrade ? `&grade=${mapGrade}` : ""}`} className="inline-flex">
                        <Button size="sm" variant="outline" className="h-8 text-xs border-blue-400/35 text-blue-200 hover:bg-blue-500/15">
                          <Eye className="h-3.5 w-3.5 mr-1.5" /> Ver oficial
                        </Button>
                      </Link>
                    </div>
                  </div>

                  {/* Connector arrow */}
                  <div className="flex lg:flex-col items-center justify-center gap-1.5 py-1 lg:py-0 px-1">
                    <div className="w-9 h-9 rounded-full border border-teal-400/35 bg-teal-500/10 text-teal-300 flex items-center justify-center shrink-0">
                      <ArrowRight className="h-4 w-4 hidden lg:block" />
                      <ArrowDown className="h-4 w-4 lg:hidden" />
                    </div>
                    <span className="text-[10px] font-semibold uppercase tracking-wide text-teal-300/80 whitespace-nowrap">
                      Adaptado a
                    </span>
                  </div>

                  {/* Card 2: Versión del grupo */}
                  <div className="rounded-xl p-4 bg-teal-950/25 border border-teal-400/40 flex flex-col justify-between gap-3">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10.5px] uppercase tracking-wider font-extrabold text-teal-300">
                          Versión de {cls.name}
                        </span>
                        {isCurrentMapCustomized ? (
                          <Badge className="bg-teal-500/20 text-teal-200 border border-teal-400/35 text-[10px]">
                            Personalizado
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="bg-slate-800/80 text-slate-300 border-white/15 text-[10px]">
                            Igual al oficial
                          </Badge>
                        )}
                      </div>
                      <div className="text-base font-bold text-white">
                        {visibleEditableCount} visibles · {hiddenEditableCount} ocultos
                        {requiredEditableCount > 0 && ` · ★ ${requiredEditableCount} metas`}
                        {attachedCustomQuizCount > 0 && ` · ${attachedCustomQuizCount} quiz${attachedCustomQuizCount === 1 ? "" : "zes"} propio${attachedCustomQuizCount === 1 ? "" : "s"}`}
                      </div>
                      <div className="text-[11px] text-teal-200/80">
                        Así ven este mapa los estudiantes de {cls.name}. No altera el Mapa Oficial.
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <TeacherHint content="Abre el mapa visual con el modo de edición activado para ocultar o marcar temas.">
                        <Button
                          size="sm"
                          disabled={saveMapConfigMutation.isPending || isFetchingMapConfig}
                          onClick={() => openMapFromTab5(false)}
                          className="h-8 text-xs bg-teal-600 hover:bg-teal-500 text-white font-semibold"
                        >
                          {isFetchingMapConfig ? <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> : <MapIcon className="h-3.5 w-3.5 mr-1.5" />} Personalizar sobre el mapa
                        </Button>
                      </TeacherHint>
                      <TeacherHint content="Muestra exactamente cómo ven este mapa los estudiantes (según lo guardado actualmente).">
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={saveMapConfigMutation.isPending || isFetchingMapConfig}
                          onClick={() => openMapFromTab5(true)}
                          className="h-8 text-xs border-cyan-400/50 text-cyan-200 hover:bg-cyan-500/20"
                        >
                          {isFetchingMapConfig ? <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> : <Eye className="h-3.5 w-3.5 mr-1.5" />} Ver como estudiante
                        </Button>
                      </TeacherHint>
                    </div>
                  </div>
                </div>
              )}

              {/* Collapsible manual text-list editor */}
              <div className="rounded-xl border border-white/10 bg-slate-950/45 overflow-hidden">
                <button
                  type="button"
                  onClick={() => setManualEditorOpen((prev) => !prev)}
                  className="w-full px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-left hover:bg-white/[0.03] transition cursor-pointer"
                >
                  <div className="space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <List className="h-4 w-4 text-slate-300 shrink-0" />
                      <span className="text-sm font-semibold text-white">Edición manual en lista</span>
                      <Badge variant="outline" className="border-white/15 text-slate-300 text-[10px]">
                        Alternativa por texto
                      </Badge>
                      {tab5HasChanges && !manualEditorOpen && (
                        <Badge className="bg-amber-500/20 text-amber-300 border border-amber-400/35 text-[10px]">
                          Cambios sin guardar
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-slate-400">
                      Opcional: cambia temas a Normal, ★ Meta u Ocultar desde una lista, o adjunta tus propios quizzes a cada nodo.
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-white/15 bg-slate-900/70 text-xs font-medium text-slate-200 shrink-0 self-start sm:self-center">
                    {manualEditorOpen ? (
                      <>Ocultar lista <ChevronUp className="h-3.5 w-3.5" /></>
                    ) : (
                      <>Abrir lista <ChevronDown className="h-3.5 w-3.5" /></>
                    )}
                  </span>
                </button>

                {manualEditorOpen && (
                  <div className="border-t border-white/10 p-4 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-white/5">
                      <p className="text-xs text-slate-400">
                        {editableMapNodes.length} tema{editableMapNodes.length === 1 ? "" : "s"} editable{editableMapNodes.length === 1 ? "" : "s"} en <strong className="text-slate-200">{selectedMapDisplayLabel}</strong>. Los cambios de esta lista se aplican al pulsar Guardar cambios.
                      </p>
                      <div className="shrink-0">
                        {tab5HasChanges || saveMapConfigMutation.isPending ? (
                          <Button
                            size="sm"
                            onClick={() => saveMapConfigMutation.mutate()}
                            disabled={saveMapConfigMutation.isPending || isFetchingMapConfig || !mapCatId}
                            className="h-8 bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold"
                          >
                            {saveMapConfigMutation.isPending ? <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> : <Save className="h-3.5 w-3.5 mr-1.5" />}
                            Guardar cambios
                          </Button>
                        ) : (
                          <span className="inline-flex items-center gap-1 h-8 px-3 rounded-lg bg-emerald-500/10 border border-emerald-400/30 text-emerald-300 text-xs font-semibold">
                            <Check className="h-3.5 w-3.5" /> Al día
                          </span>
                        )}
                      </div>
                    </div>

                    {isFetchingMapConfig ? (
                      <div className="flex items-center justify-center gap-2 py-8 text-xs text-slate-400">
                        <Loader2 className="h-4 w-4 animate-spin text-teal-400" />
                        Cargando configuración de {selectedMapDisplayLabel}...
                      </div>
                    ) : editableMapNodes.length === 0 ? (
                      <p className="text-sm text-slate-400 py-8 text-center">Esta materia no tiene nodos de Súper Mapa definidos aún.</p>
                    ) : (
                      <div className="space-y-2 max-h-[520px] overflow-y-auto pr-1">
                        {editableMapNodes.map((node) => {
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
                                    {isHidden && <Badge variant="outline" className="border-white/20 text-slate-400 text-[10px]">Oculto</Badge>}
                                  </div>
                                  <div className="text-[11px] text-slate-500 font-mono">{node.id}</div>
                                </div>
                                <div className="flex gap-1.5">
                                  <Button
                                    size="sm"
                                    disabled={isFetchingMapConfig}
                                    variant={!isHidden && !isRequired ? "default" : "outline"}
                                    className={!isHidden && !isRequired ? "h-7 text-xs bg-slate-700" : "h-7 text-xs border-white/15"}
                                    onClick={() => setNodeState(node.id, "normal")}
                                  >
                                    Normal
                                  </Button>
                                  <Button
                                    size="sm"
                                    disabled={isFetchingMapConfig}
                                    variant={isRequired ? "default" : "outline"}
                                    className={isRequired ? "h-7 text-xs bg-amber-600 hover:bg-amber-500" : "h-7 text-xs border-amber-500/30 text-amber-300"}
                                    onClick={() => setNodeState(node.id, "required")}
                                  >
                                    <Star className="h-3 w-3 mr-1" /> Meta
                                  </Button>
                                  <Button
                                    size="sm"
                                    disabled={isFetchingMapConfig}
                                    variant={isHidden ? "default" : "outline"}
                                    className={isHidden ? "h-7 text-xs bg-slate-600" : "h-7 text-xs border-white/15 text-slate-400"}
                                    onClick={() => setNodeState(node.id, "hidden")}
                                  >
                                    <EyeOff className="h-3 w-3 mr-1" /> Ocultar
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
                                        disabled={isFetchingMapConfig}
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
                  </div>
                )}
              </div>
                </>
              )}
            </CardContent>
          </Card>
        )}

        {/* ASSIGN QUIZ DIALOG (Maps first + Private/Text fallback) */}
        <Dialog open={assignOpen} onOpenChange={(open) => { setAssignOpen(open); if (!open) setRadarAssignFallback(null); }}>
          <DialogContent className="bg-slate-900 border-white/10 text-white w-[95vw] sm:max-w-xl max-h-[88dvh] p-4 sm:p-6 flex flex-col rounded-xl">
            <DialogHeader className="pr-8 text-left shrink-0">
              <DialogTitle>Asignar Actividad — {cls.name}</DialogTitle>
              <DialogDescription className="text-slate-400 text-xs sm:text-sm">
                Navega un mapa para elegir actividades visualmente o asigna uno de tus cuestionarios privados por texto.
              </DialogDescription>
            </DialogHeader>

            {/* Mode Switch */}
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-950/70 border border-white/10 shrink-0">
              <button
                type="button"
                onClick={() => setAssignModalTab("maps")}
                className={`h-9 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  assignModalTab === "maps"
                    ? "bg-emerald-600 text-white shadow-sm"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                <MapIcon className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">Desde un Mapa</span>
              </button>
              <button
                type="button"
                onClick={() => setAssignModalTab("text")}
                className={`h-9 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  assignModalTab === "text"
                    ? "bg-cyan-600 text-white shadow-sm"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                <BookOpen className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">Buscar o quiz propio</span>
              </button>
            </div>

            {assignModalTab === "maps" ? (
              <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain space-y-2.5 py-2">
                <p className="text-xs text-slate-400">
                  {classroomMaps.length > 0
                    ? "Selecciona uno de los mapas asignados al grupo para abrirlo en Modo Asignar:"
                    : "Este grupo aún no tiene mapas asignados. Puedes elegir cualquier mapa de tu plan:"}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {classroomMaps.length > 0
                    ? classroomMaps.map((m) => (
                        <button
                          key={m.scopeKey}
                          type="button"
                          onClick={() => {
                            setAssignOpen(false);
                            setLocation(`${m.mapHref}&assignClassroomId=${cls.id}`);
                          }}
                          className="text-left p-3.5 rounded-xl bg-slate-950/70 border border-white/10 hover:border-emerald-400/60 hover:bg-emerald-500/10 transition-all cursor-pointer flex flex-col gap-1.5 group"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-sm text-white group-hover:text-emerald-200 truncate">
                              {m.categoryName}
                            </span>
                            <Badge variant="outline" className="border-cyan-500/35 text-cyan-300 text-[10px] shrink-0">
                              {m.shortScope}
                            </Badge>
                          </div>
                          <span className="text-[11px] font-semibold text-emerald-400">
                            Abrir mapa para asignar →
                          </span>
                        </button>
                      ))
                    : unlockedCategories.map((c: any) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => {
                            setAssignOpen(false);
                            setLocation(getFallbackMapHref(Number(c.id), `assignClassroomId=${cls.id}`));
                          }}
                          className="text-left p-3.5 rounded-xl bg-slate-950/70 border border-white/10 hover:border-emerald-400/60 hover:bg-emerald-500/10 transition-all cursor-pointer flex flex-col gap-1.5 group"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-sm text-white group-hover:text-emerald-200 truncate">
                              {c.name}
                            </span>
                          </div>
                          <span className="text-[11px] font-semibold text-emerald-400">
                            Abrir mapa para asignar →
                          </span>
                        </button>
                      ))}
                </div>
                <div className="pt-2 border-t border-white/5 flex justify-end">
                  <Button variant="outline" size="sm" onClick={() => setAssignOpen(false)}>
                    Cerrar
                  </Button>
                </div>
              </div>
            ) : (
              <>
                <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain space-y-3 py-2 pr-0.5">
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

                  {/* Recipients: Whole group vs specific students */}
                  <div className="space-y-2">
                    <Label className="text-xs font-bold text-slate-300">Destinatarios</Label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setAssignScope("all")}
                        className={`h-9 px-2.5 rounded-lg border text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                          assignScope === "all"
                            ? "bg-emerald-600/25 border-emerald-400 text-emerald-100"
                            : "bg-slate-950/60 border-white/10 text-slate-400 hover:text-white"
                        }`}
                      >
                        <Users className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">Todo el grupo ({activeGroupStudents.length})</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setAssignScope("specific")}
                        className={`h-9 px-2.5 rounded-lg border text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                          assignScope === "specific"
                            ? "bg-cyan-600/25 border-cyan-400 text-cyan-100"
                            : "bg-slate-950/60 border-white/10 text-slate-400 hover:text-white"
                        }`}
                      >
                        <UserPlus className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">
                          Específicos{assignStudentIds.length > 0 ? ` (${assignStudentIds.length})` : ""}
                        </span>
                      </button>
                    </div>
                    {assignScope === "specific" && (
                      <div className="rounded-lg border border-white/10 bg-slate-950/60 p-2 max-h-36 overflow-y-auto space-y-1">
                        {activeGroupStudents.length === 0 ? (
                          <p className="text-xs text-slate-500 text-center py-2">No hay estudiantes activos.</p>
                        ) : (
                          activeGroupStudents.map((m: any) => {
                            const sid = Number(m.studentId);
                            const checked = assignStudentIds.includes(sid);
                            return (
                              <button
                                key={sid}
                                type="button"
                                onClick={() =>
                                  setAssignStudentIds((prev) =>
                                    prev.includes(sid) ? prev.filter((id) => id !== sid) : [...prev, sid]
                                  )
                                }
                                className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-md text-left text-xs border transition-colors cursor-pointer ${
                                  checked
                                    ? "bg-cyan-500/15 border-cyan-400/50 text-white"
                                    : "border-transparent text-slate-300 hover:bg-white/5"
                                }`}
                              >
                                <span className="truncate font-medium">{m.name}</span>
                                <span className="text-[11px] font-bold shrink-0">{checked ? "✓" : "+"}</span>
                              </button>
                            );
                          })
                        )}
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
                <DialogFooter className="shrink-0 pt-2 border-t border-white/10">
                  <Button variant="ghost" onClick={() => setAssignOpen(false)}>Cancelar</Button>
                  <Button
                    onClick={() => assignMutation.mutate()}
                    disabled={
                      assignMutation.isPending ||
                      !assignForm.quizId ||
                      (assignScope === "specific" && assignStudentIds.length === 0)
                    }
                    className="bg-cyan-600 hover:bg-cyan-500"
                  >
                    {assignMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                    Asignar
                  </Button>
                </DialogFooter>
              </>
            )}
          </DialogContent>
        </Dialog>

        {/* CUSTOM EXAM DIALOG (Maps first + Text/list fallback) */}
        <Dialog open={examOpen} onOpenChange={setExamOpen}>
          <DialogContent className="bg-slate-900 border-white/10 text-white w-[95vw] sm:max-w-xl max-h-[88dvh] p-4 sm:p-6 flex flex-col rounded-xl">
            <DialogHeader className="pr-8 text-left shrink-0">
              <DialogTitle className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-purple-400 shrink-0" /> Armar Parcial para {cls.name}
              </DialogTitle>
              <DialogDescription className="text-slate-400 text-xs sm:text-sm">
                Elige los temas visualmente sobre el mapa del grupo o combínalos desde una lista de cuestionarios.
              </DialogDescription>
            </DialogHeader>

            {/* Mode Switch */}
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-950/70 border border-white/10 shrink-0">
              <button
                type="button"
                onClick={() => setExamModalTab("maps")}
                className={`h-9 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  examModalTab === "maps"
                    ? "bg-amber-500 text-slate-950 shadow-sm"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                <MapIcon className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">Desde un Mapa</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  if (classroomMaps.length > 0 && !examForm.categoryId) {
                    setExamForm((prev) => ({ ...prev, categoryId: String(classroomMaps[0].categoryId) }));
                  }
                  setExamModalTab("text");
                }}
                className={`h-9 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  examModalTab === "text"
                    ? "bg-purple-600 text-white shadow-sm"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                <BookOpen className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">Por lista (texto)</span>
              </button>
            </div>

            {examModalTab === "maps" ? (
              <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain space-y-2.5 py-2">
                <p className="text-xs text-slate-400">
                  {classroomMaps.length > 0
                    ? "Selecciona uno de los mapas asignados al grupo para abrirlo en Modo Parcial:"
                    : "Este grupo aún no tiene mapas asignados. Puedes elegir cualquier mapa de tu plan:"}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {classroomMaps.length > 0
                    ? classroomMaps.map((m) => (
                        <button
                          key={m.scopeKey}
                          type="button"
                          onClick={() => {
                            setExamOpen(false);
                            setLocation(`${m.mapHref}&examClassroomId=${cls.id}`);
                          }}
                          className="text-left p-3.5 rounded-xl bg-slate-950/70 border border-white/10 hover:border-amber-400/60 hover:bg-amber-500/10 transition-all cursor-pointer flex flex-col gap-1.5 group"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-sm text-white group-hover:text-amber-200 truncate">
                              {m.categoryName}
                            </span>
                            <Badge variant="outline" className="border-cyan-500/35 text-cyan-300 text-[10px] shrink-0">
                              {m.shortScope}
                            </Badge>
                          </div>
                          <span className="text-[11px] font-semibold text-amber-400">
                            Abrir en Modo Parcial →
                          </span>
                        </button>
                      ))
                    : unlockedCategories.map((c: any) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => {
                            setExamOpen(false);
                            setLocation(getFallbackMapHref(Number(c.id), `examClassroomId=${cls.id}`));
                          }}
                          className="text-left p-3.5 rounded-xl bg-slate-950/70 border border-white/10 hover:border-amber-400/60 hover:bg-amber-500/10 transition-all cursor-pointer flex flex-col gap-1.5 group"
                        >
                          <span className="font-bold text-sm text-white group-hover:text-amber-200 truncate">
                            {c.name}
                          </span>
                          <span className="text-[11px] font-semibold text-amber-400">
                            Abrir en Modo Parcial →
                          </span>
                        </button>
                      ))}
                </div>
                <div className="pt-2 border-t border-white/5 flex justify-end">
                  <Button variant="outline" size="sm" onClick={() => setExamOpen(false)}>
                    Cerrar
                  </Button>
                </div>
              </div>
            ) : (
              <>
                <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain space-y-3 py-2 pr-0.5">
                  <div>
                    <Label>Título del parcial *</Label>
                    <Input value={examForm.title} onChange={(e) => setExamForm({ ...examForm, title: e.target.value })} className="bg-slate-950 border-white/10 mt-1" placeholder="Ej: Parcial 1 - Álgebra" />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <Label>Materia *</Label>
                      <select
                        value={examForm.categoryId}
                        onChange={(e) => setExamForm({ ...examForm, categoryId: e.target.value, sourceQuizIds: [] })}
                        className="w-full h-10 mt-1 rounded-md bg-slate-950 border border-white/10 px-3 text-sm text-white"
                      >
                        <option value="">Selecciona...</option>
                        {(classroomMaps.length > 0
                          ? Array.from(new Map(classroomMaps.map((m) => [m.categoryId, { id: m.categoryId, name: m.categoryName }])).values())
                          : unlockedCategories
                        ).map((c: any) => (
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
                        {(() => {
                          const matchingQuizzes = quizPool.filter((q: any) => {
                            if (String(q.categoryId) !== examForm.categoryId) return false;
                            if (q._isMine || Boolean(q.isPublic) || q.createdByUserId == null) return true;
                            if (Number(q.createdByUserId) === Number(session?.userId)) return true;
                            return false;
                          });
                          if (matchingQuizzes.length === 0) {
                            return (
                              <p className="text-xs text-slate-500 text-center py-4">
                                No hay cuestionarios disponibles para esta materia todavía.
                              </p>
                            );
                          }
                          return matchingQuizzes.map((q: any) => {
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
                          });
                        })()}
                      </div>
                    </div>
                  )}
                  <div>
                    <Label>Fecha límite (opcional)</Label>
                    <Input type="date" value={examForm.dueAt} onChange={(e) => setExamForm({ ...examForm, dueAt: e.target.value })} className="bg-slate-950 border-white/10 mt-1" />
                  </div>
                </div>
                <DialogFooter className="shrink-0 pt-2 border-t border-white/10">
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
              </>
            )}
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

        {/* STUDENT CATEGORIES & GRADES DIALOG */}
        <UserCategoriesDialog
          mode="teacher"
          classroomId={classroomId}
          userId={catStudent?.studentId ?? null}
          username={catStudent?.name ?? null}
          isOpen={!!catStudent}
          onClose={() => setCatStudent(null)}
          initialCategoryIds={Array.isArray(catStudent?.categoryIds) ? catStudent.categoryIds : []}
          initialCategoryGrades={catStudent?.categoryGrades || {}}
          planAccess={detail?.teacherCategoryAccess || null}
          onSaved={handleMemberSavedCategories}
        />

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

        <ClassroomFormDialog
          open={editClassroomOpen}
          onOpenChange={setEditClassroomOpen}
          mode="edit"
          classroom={classroomForForm}
          categories={categories}
          profile={teacherProfile}
          isTeacherRole={isTeacherRole}
          onSaved={() => {
            refetchDetail();
          }}
        />
      </div>
    </div>
    </TooltipProvider>
  );
}
