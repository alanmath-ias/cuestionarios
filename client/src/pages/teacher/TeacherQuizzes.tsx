import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Link } from "wouter";
import { useSmartBack } from "@/lib/smart-back";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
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
  ArrowLeft,
  Plus,
  Sparkles,
  Trash2,
  Pencil,
  Send,
  Loader2,
  FilePlus2,
  CheckCircle2,
  BookOpen,
} from "lucide-react";

interface DraftAnswer {
  content: string;
  isCorrect: boolean;
}

const emptyQuestionDraft = () => ({
  content: "",
  difficulty: 2,
  points: 5,
  explanation: "",
  answers: [
    { content: "", isCorrect: true },
    { content: "", isCorrect: false },
    { content: "", isCorrect: false },
    { content: "", isCorrect: false },
  ] as DraftAnswer[],
});

const formatQuizMinutes = (raw?: number | null) => {
  const n = Number(raw || 0);
  if (!Number.isFinite(n) || n <= 0) return 20;
  return n >= 60 ? Math.round(n / 60) : Math.round(n);
};

export default function TeacherQuizzes() {
  const { toast } = useToast();
  const goBack = useSmartBack("/teacher");
  const [createOpen, setCreateOpen] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [editingQuizId, setEditingQuizId] = useState<number | null>(null);
  const [assignQuiz, setAssignQuiz] = useState<any>(null);
  const [assignClassroomId, setAssignClassroomId] = useState("");
  const [assignDueAt, setAssignDueAt] = useState("");
  const [assignNotes, setAssignNotes] = useState("");

  const [createForm, setCreateForm] = useState({
    title: "",
    description: "",
    categoryId: "",
    difficulty: "intermediate",
    timeLimit: "20",
  });

  const [aiForm, setAiForm] = useState({
    title: "",
    topic: "",
    categoryId: "",
    difficulty: "medium",
    questionCount: "8",
  });

  const [questionDraft, setQuestionDraft] = useState(emptyQuestionDraft());
  const [editingQuestionId, setEditingQuestionId] = useState<number | null>(null);

  const { data: quizzes = [], isLoading } = useQuery<any[]>({
    queryKey: ["/api/teacher/quizzes"],
  });

  const { data: categories = [] } = useQuery<any[]>({
    queryKey: ["/api/categories"],
  });

  const { data: classroomsData } = useQuery<any>({
    queryKey: ["/api/teacher/classrooms"],
  });
  const classrooms: any[] = classroomsData?.classrooms || [];

  const { data: editingQuiz, refetch: refetchEditingQuiz, isLoading: editingLoading } = useQuery<any>({
    queryKey: [`/api/teacher/quizzes/${editingQuizId}`],
    enabled: !!editingQuizId,
  });

  const createQuizMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/teacher/quizzes", {
        ...createForm,
        categoryId: Number(createForm.categoryId),
        timeLimit: Number(createForm.timeLimit) || 20,
        questions: [],
      });
      return res.json();
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ["/api/teacher/quizzes"] });
      setCreateOpen(false);
      setCreateForm({ title: "", description: "", categoryId: "", difficulty: "intermediate", timeLimit: "20" });
      if (data?.quiz?.id) {
        setEditingQuizId(data.quiz.id);
      }
      toast({ title: "Cuestionario creado", description: "Ahora puedes agregar preguntas manualmente." });
    },
    onError: (err: any) => {
      toast({ title: "Error", description: err?.message || "No se pudo crear.", variant: "destructive" });
    },
  });

  const aiMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/teacher/quizzes/generate-ai", {
        ...aiForm,
        categoryId: Number(aiForm.categoryId),
        questionCount: Number(aiForm.questionCount) || 8,
      });
      return res.json();
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ["/api/teacher/quizzes"] });
      setAiOpen(false);
      setAiForm({ title: "", topic: "", categoryId: "", difficulty: "medium", questionCount: "8" });
      toast({
        title: "¡Quiz generado con IA!",
        description: `Se crearon ${data?.questionCount || 0} preguntas listas para asignar.`,
      });
    },
    onError: (err: any) => {
      toast({ title: "Error con IA", description: err?.message || "No se pudo generar el quiz.", variant: "destructive" });
    },
  });

  const deleteQuizMutation = useMutation({
    mutationFn: async (id: number) => apiRequest("DELETE", `/api/teacher/quizzes/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/teacher/quizzes"] });
      if (editingQuizId) setEditingQuizId(null);
      toast({ title: "Cuestionario eliminado" });
    },
  });

  const saveQuestionMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        content: questionDraft.content,
        difficulty: questionDraft.difficulty,
        points: questionDraft.points,
        explanation: questionDraft.explanation || null,
        answers: questionDraft.answers.filter((a) => a.content.trim().length > 0),
      };
      if (editingQuestionId) {
        return apiRequest("PUT", `/api/teacher/questions/${editingQuestionId}`, payload);
      }
      return apiRequest("POST", `/api/teacher/quizzes/${editingQuizId}/questions`, payload);
    },
    onSuccess: () => {
      refetchEditingQuiz();
      queryClient.invalidateQueries({ queryKey: ["/api/teacher/quizzes"] });
      setQuestionDraft(emptyQuestionDraft());
      setEditingQuestionId(null);
      toast({ title: editingQuestionId ? "Pregunta actualizada" : "Pregunta agregada" });
    },
    onError: (err: any) => {
      toast({ title: "Error", description: err?.message || "No se pudo guardar la pregunta.", variant: "destructive" });
    },
  });

  const deleteQuestionMutation = useMutation({
    mutationFn: async (qId: number) => apiRequest("DELETE", `/api/teacher/questions/${qId}`),
    onSuccess: () => {
      refetchEditingQuiz();
      queryClient.invalidateQueries({ queryKey: ["/api/teacher/quizzes"] });
      toast({ title: "Pregunta eliminada" });
    },
  });

  const assignMutation = useMutation({
    mutationFn: async () => {
      const targetClassroomId = Number(assignClassroomId);
      await apiRequest("POST", `/api/teacher/classrooms/${targetClassroomId}/assignments`, {
        quizId: assignQuiz.id,
        responseMode: "multiple_choice",
        dueAt: assignDueAt || null,
        notes: assignNotes || null,
      });
      return targetClassroomId;
    },
    onSuccess: (targetClassroomId) => {
      queryClient.invalidateQueries({ queryKey: ["/api/teacher/classrooms"] });
      queryClient.invalidateQueries({ queryKey: ["/api/teacher/dashboard"] });
      queryClient.invalidateQueries({ queryKey: [`/api/teacher/classrooms/${targetClassroomId}/detail`] });
      queryClient.invalidateQueries({ queryKey: [`/api/teacher/classrooms/${targetClassroomId}/gradebook`] });
      setAssignQuiz(null);
      setAssignClassroomId("");
      setAssignDueAt("");
      setAssignNotes("");
      toast({ title: "Actividad asignada", description: "El cuestionario ya aparece a los estudiantes del grupo." });
    },
    onError: (err: any) => {
      toast({ title: "Error", description: err?.message || "No se pudo asignar.", variant: "destructive" });
    },
  });

  const setCorrectIndex = (idx: number) => {
    setQuestionDraft((prev) => ({
      ...prev,
      answers: prev.answers.map((a, i) => ({ ...a, isCorrect: i === idx })),
    }));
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
                <FilePlus2 className="h-7 w-7 text-blue-400" />
                Mis Cuestionarios Privados
              </h1>
              <p className="text-sm text-slate-400">
                Crea evaluaciones propias (manuales o con IA) sin modificar el banco oficial de AlanMath.
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <Button onClick={() => setAiOpen(true)} className="bg-purple-600 hover:bg-purple-500">
              <Sparkles className="h-4 w-4 mr-2" /> Generar con IA
            </Button>
            <Button onClick={() => setCreateOpen(true)} className="bg-blue-600 hover:bg-blue-500">
              <Plus className="h-4 w-4 mr-2" /> Crear Manual
            </Button>
          </div>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="h-8 w-8 animate-spin text-blue-400" />
          </div>
        ) : quizzes.length === 0 ? (
          <Card className="bg-slate-900/60 border-white/10">
            <CardContent className="py-14 text-center space-y-3 text-slate-400">
              <BookOpen className="h-12 w-12 mx-auto text-slate-600" />
              <p>Aún no has creado cuestionarios propios.</p>
              <div className="flex justify-center gap-2">
                <Button onClick={() => setAiOpen(true)} className="bg-purple-600 hover:bg-purple-500">
                  <Sparkles className="h-4 w-4 mr-2" /> Probar con IA
                </Button>
                <Button variant="outline" onClick={() => setCreateOpen(true)} className="border-white/15">
                  Crear manualmente
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {quizzes.map((q) => (
              <Card key={q.id} className="bg-slate-900/70 border-white/10 hover:border-blue-500/40 transition flex flex-col justify-between">
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="text-base text-white">{q.title}</CardTitle>
                    {q.isAiGenerated && (
                      <Badge className="bg-purple-500/20 text-purple-300 border-purple-500/30 shrink-0 text-[10px]">
                        <Sparkles className="h-2.5 w-2.5 mr-1" /> IA
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-slate-400 line-clamp-2">{q.description}</p>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex flex-wrap gap-1.5 text-[11px]">
                    <Badge variant="outline" className="border-white/10 text-slate-300">{q.categoryName || "General"}</Badge>
                    <Badge variant="outline" className="border-white/10 text-slate-300">{q.totalQuestions} preg.</Badge>
                    <Badge variant="outline" className="border-white/10 text-slate-300">{formatQuizMinutes(q.timeLimit)} min</Badge>
                  </div>
                  <div className="flex items-center gap-2 pt-2 border-t border-white/5">
                    <Button size="sm" variant="outline" className="flex-1 border-white/15" onClick={() => { setEditingQuizId(q.id); setQuestionDraft(emptyQuestionDraft()); setEditingQuestionId(null); }}>
                      <Pencil className="h-3.5 w-3.5 mr-1.5" /> Preguntas
                    </Button>
                    <Button size="sm" className="flex-1 bg-cyan-600 hover:bg-cyan-500" onClick={() => setAssignQuiz(q)}>
                      <Send className="h-3.5 w-3.5 mr-1.5" /> Asignar
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-8 w-8 text-red-400 hover:text-red-300"
                      onClick={() => {
                        if (confirm(`¿Eliminar "${q.title}"?`)) deleteQuizMutation.mutate(q.id);
                      }}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Create Manual Quiz Dialog */}
        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogContent className="bg-slate-900 border-white/10 text-white max-w-md">
            <DialogHeader className="pr-10">
              <DialogTitle>Nuevo Cuestionario Privado</DialogTitle>
              <DialogDescription className="text-slate-400">
                Configura los datos básicos y luego agrega tus preguntas.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-3 py-2">
              <div>
                <Label>Título *</Label>
                <Input value={createForm.title} onChange={(e) => setCreateForm({ ...createForm, title: e.target.value })} className="bg-slate-950 border-white/10 mt-1" placeholder="Ej: Taller de Fracciones 6°B" />
              </div>
              <div>
                <Label>Materia *</Label>
                <select
                  value={createForm.categoryId}
                  onChange={(e) => setCreateForm({ ...createForm, categoryId: e.target.value })}
                  className="w-full h-10 mt-1 rounded-md bg-slate-950 border border-white/10 px-3 text-sm text-white"
                >
                  <option value="">Selecciona una materia</option>
                  {categories.map((c: any) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Dificultad</Label>
                  <select
                    value={createForm.difficulty}
                    onChange={(e) => setCreateForm({ ...createForm, difficulty: e.target.value })}
                    className="w-full h-10 mt-1 rounded-md bg-slate-950 border border-white/10 px-3 text-sm text-white"
                  >
                    <option value="beginner">Básica</option>
                    <option value="intermediate">Intermedia</option>
                    <option value="advanced">Avanzada</option>
                  </select>
                </div>
                <div>
                  <Label>Tiempo (min)</Label>
                  <Input type="number" value={createForm.timeLimit} onChange={(e) => setCreateForm({ ...createForm, timeLimit: e.target.value })} className="bg-slate-950 border-white/10 mt-1" />
                </div>
              </div>
              <div>
                <Label>Descripción</Label>
                <Textarea value={createForm.description} onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })} rows={2} className="bg-slate-950 border-white/10 mt-1" />
              </div>
            </div>
            <DialogFooter>
              <Button variant="ghost" onClick={() => setCreateOpen(false)}>Cancelar</Button>
              <Button onClick={() => createQuizMutation.mutate()} disabled={createQuizMutation.isPending || !createForm.title || !createForm.categoryId} className="bg-blue-600 hover:bg-blue-500">
                {createQuizMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                Crear y agregar preguntas
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Generate AI Quiz Dialog */}
        <Dialog open={aiOpen} onOpenChange={setAiOpen}>
          <DialogContent className="bg-slate-900 border-white/10 text-white max-w-md">
            <DialogHeader className="pr-10">
              <DialogTitle className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-purple-400" /> Generar Cuestionario con IA
              </DialogTitle>
              <DialogDescription className="text-slate-400">
                Describe el tema y crearemos un cuestionario privado listo para revisar y asignar.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-3 py-2">
              <div>
                <Label>Título (opcional)</Label>
                <Input value={aiForm.title} onChange={(e) => setAiForm({ ...aiForm, title: e.target.value })} className="bg-slate-950 border-white/10 mt-1" placeholder="Ej: Repaso Ecuaciones Lineales" />
              </div>
              <div>
                <Label>Materia *</Label>
                <select
                  value={aiForm.categoryId}
                  onChange={(e) => setAiForm({ ...aiForm, categoryId: e.target.value })}
                  className="w-full h-10 mt-1 rounded-md bg-slate-950 border border-white/10 px-3 text-sm text-white"
                >
                  <option value="">Selecciona una materia</option>
                  {categories.map((c: any) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <Label>Tema específico e instrucciones *</Label>
                <Textarea
                  value={aiForm.topic}
                  onChange={(e) => setAiForm({ ...aiForm, topic: e.target.value })}
                  rows={3}
                  className="bg-slate-950 border-white/10 mt-1"
                  placeholder="Ej: Problemas verbales de regla de tres simple directa e inversa para grado 7"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Dificultad</Label>
                  <select
                    value={aiForm.difficulty}
                    onChange={(e) => setAiForm({ ...aiForm, difficulty: e.target.value })}
                    className="w-full h-10 mt-1 rounded-md bg-slate-950 border border-white/10 px-3 text-sm text-white"
                  >
                    <option value="easy">Básica</option>
                    <option value="medium">Intermedia</option>
                    <option value="hard">Avanzada</option>
                  </select>
                </div>
                <div>
                  <Label>N° preguntas</Label>
                  <Input type="number" min={3} max={20} value={aiForm.questionCount} onChange={(e) => setAiForm({ ...aiForm, questionCount: e.target.value })} className="bg-slate-950 border-white/10 mt-1" />
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="ghost" onClick={() => setAiOpen(false)}>Cancelar</Button>
              <Button onClick={() => aiMutation.mutate()} disabled={aiMutation.isPending || !aiForm.topic || !aiForm.categoryId} className="bg-purple-600 hover:bg-purple-500">
                {aiMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                {aiMutation.isPending ? "Generando..." : "Generar Quiz"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Questions Editor Dialog */}
        <Dialog open={!!editingQuizId} onOpenChange={(o) => !o && setEditingQuizId(null)}>
          <DialogContent className="bg-slate-900 border-white/10 text-white max-w-3xl max-h-[88vh] overflow-y-auto">
            <DialogHeader className="pr-10">
              <DialogTitle>{editingQuiz?.title || "Editor de Preguntas"}</DialogTitle>
              <DialogDescription className="text-slate-400">
                Agrega, edita o elimina las preguntas de tu cuestionario privado.
              </DialogDescription>
            </DialogHeader>
            {editingLoading ? (
              <div className="py-10 flex justify-center">
                <Loader2 className="h-6 w-6 animate-spin text-blue-400" />
              </div>
            ) : (
              <div className="space-y-5">
                {/* New / Edit Question Form */}
                <div className="bg-slate-950/70 border border-white/10 rounded-xl p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-bold text-cyan-300">
                      {editingQuestionId ? "Editando pregunta" : "Agregar nueva pregunta"}
                    </h4>
                    {editingQuestionId && (
                      <Button size="sm" variant="ghost" onClick={() => { setEditingQuestionId(null); setQuestionDraft(emptyQuestionDraft()); }}>
                        Cancelar edición
                      </Button>
                    )}
                  </div>
                  <Textarea
                    value={questionDraft.content}
                    onChange={(e) => setQuestionDraft({ ...questionDraft, content: e.target.value })}
                    placeholder="Enunciado de la pregunta (puedes usar ¡...¡ para fórmulas LaTeX)"
                    rows={2}
                    className="bg-slate-900 border-white/10"
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {questionDraft.answers.map((ans, idx) => (
                      <div key={idx} className={`flex items-center gap-2 p-1.5 rounded-lg border ${ans.isCorrect ? "border-emerald-500/50 bg-emerald-950/20" : "border-white/10 bg-slate-900"}`}>
                        <button
                          type="button"
                          onClick={() => setCorrectIndex(idx)}
                          className={`h-6 w-6 rounded-full flex items-center justify-center shrink-0 border ${ans.isCorrect ? "bg-emerald-500 border-emerald-400 text-white" : "border-slate-600 text-slate-500"}`}
                          title="Marcar como correcta"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        </button>
                        <Input
                          value={ans.content}
                          onChange={(e) => {
                            const val = e.target.value;
                            setQuestionDraft((prev) => ({
                              ...prev,
                              answers: prev.answers.map((a, i) => (i === idx ? { ...a, content: val } : a)),
                            }));
                          }}
                          placeholder={`Opción ${idx + 1}`}
                          className="h-8 bg-transparent border-none text-sm focus-visible:ring-0"
                        />
                      </div>
                    ))}
                  </div>
                  <Input
                    value={questionDraft.explanation}
                    onChange={(e) => setQuestionDraft({ ...questionDraft, explanation: e.target.value })}
                    placeholder="Explicación / solución (opcional)"
                    className="bg-slate-900 border-white/10 text-sm"
                  />
                  <Button
                    size="sm"
                    disabled={saveQuestionMutation.isPending || !questionDraft.content.trim()}
                    onClick={() => saveQuestionMutation.mutate()}
                    className="bg-blue-600 hover:bg-blue-500"
                  >
                    {saveQuestionMutation.isPending && <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />}
                    {editingQuestionId ? "Guardar cambios" : "Agregar pregunta"}
                  </Button>
                </div>

                {/* Existing Questions */}
                <div className="space-y-2">
                  <h4 className="text-xs font-bold uppercase text-slate-400">
                    Preguntas actuales ({editingQuiz?.questions?.length || 0})
                  </h4>
                  {(editingQuiz?.questions || []).map((q: any, i: number) => (
                    <div key={q.id} className="p-3 rounded-lg bg-slate-950/50 border border-white/5 flex items-start justify-between gap-3">
                      <div className="space-y-1 min-w-0">
                        <div className="text-sm font-medium text-white">
                          <span className="text-slate-500 mr-1.5">{i + 1}.</span>
                          {q.content}
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {(q.answers || []).map((a: any) => (
                            <Badge key={a.id} variant="outline" className={a.isCorrect ? "border-emerald-500/40 text-emerald-300 text-[10px]" : "border-white/10 text-slate-400 text-[10px]"}>
                              {a.content}
                            </Badge>
                          ))}
                        </div>
                      </div>
                      <div className="flex gap-1 shrink-0">
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-7 w-7 text-cyan-300"
                          onClick={() => {
                            setEditingQuestionId(q.id);
                            const padded = [...(q.answers || []).map((a: any) => ({ content: a.content, isCorrect: !!a.isCorrect }))];
                            while (padded.length < 4) padded.push({ content: "", isCorrect: false });
                            setQuestionDraft({
                              content: q.content || "",
                              difficulty: q.difficulty || 2,
                              points: q.points || 5,
                              explanation: q.explanation || "",
                              answers: padded.slice(0, 4),
                            });
                          }}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-7 w-7 text-red-400"
                          onClick={() => deleteQuestionMutation.mutate(q.id)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* Assign Quiz to Classroom Dialog */}
        <Dialog open={!!assignQuiz} onOpenChange={(o) => !o && setAssignQuiz(null)}>
          <DialogContent className="bg-slate-900 border-white/10 text-white max-w-md">
            <DialogHeader className="pr-10">
              <DialogTitle>Asignar a un grupo</DialogTitle>
              <DialogDescription className="text-slate-400">
                {assignQuiz?.title}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-3 py-2">
              <div>
                <Label>Grupo *</Label>
                <select
                  value={assignClassroomId}
                  onChange={(e) => setAssignClassroomId(e.target.value)}
                  className="w-full h-10 mt-1 rounded-md bg-slate-950 border border-white/10 px-3 text-sm text-white"
                >
                  <option value="">Selecciona un grupo</option>
                  {classrooms.map((c) => (
                    <option key={c.id} value={c.id}>{c.name} ({c.studentCount} alum.)</option>
                  ))}
                </select>
              </div>
              <div>
                <Label>Fecha límite (opcional)</Label>
                <Input type="date" value={assignDueAt} onChange={(e) => setAssignDueAt(e.target.value)} className="bg-slate-950 border-white/10 mt-1" />
              </div>
              <div>
                <Label>Notas para los estudiantes</Label>
                <Textarea value={assignNotes} onChange={(e) => setAssignNotes(e.target.value)} rows={2} className="bg-slate-950 border-white/10 mt-1" />
              </div>
            </div>
            <DialogFooter>
              <Button variant="ghost" onClick={() => setAssignQuiz(null)}>Cancelar</Button>
              <Button onClick={() => assignMutation.mutate()} disabled={assignMutation.isPending || !assignClassroomId} className="bg-cyan-600 hover:bg-cyan-500">
                {assignMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                Asignar
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
