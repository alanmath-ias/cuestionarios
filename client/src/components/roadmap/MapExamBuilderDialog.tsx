import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Slider } from "@/components/ui/slider";
import {
  Database,
  Wand2,
  X,
  Clock,
  Loader2,
  Sparkles,
  CheckCircle2,
  Coins,
  Layers,
  Lock,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useLocation } from "wouter";
import { cn } from "@/lib/utils";

export interface SelectedExamTopic {
  nodeId: string;
  label: string;
  description?: string;
  subcategoryIds: number[];
  quizIds: number[];
}

interface MapExamBuilderDialogProps {
  isOpen: boolean;
  onClose: () => void;
  categoryId: number;
  categoryTitle: string;
  selectedTopics: SelectedExamTopic[];
  onRemoveTopic: (nodeId: string) => void;
  onClearSelection: () => void;
  canUseAi: boolean;
  credits: number;
  userId?: number;
  userRole?: string;
}

export function MapExamBuilderDialog({
  isOpen,
  onClose,
  categoryId,
  categoryTitle,
  selectedTopics,
  onRemoveTopic,
  onClearSelection,
  canUseAi,
  credits,
  userId,
  userRole,
}: MapExamBuilderDialogProps) {
  const [mode, setMode] = useState<"bank" | "ai">("bank");
  const [bankCount, setBankCount] = useState<10 | 15 | 20>(15);
  const [bankMinutes, setBankMinutes] = useState<15 | 25 | 40>(25);

  const [aiCount, setAiCount] = useState<5 | 10 | 15>(10);
  const [aiDifficulty, setAiDifficulty] = useState<"easy" | "medium" | "hard">("medium");
  const [aiMinutes, setAiMinutes] = useState<number>(20);

  const [isCreating, setIsCreating] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();

  const isAdminOrFree = userRole === "admin" || userId === 1 || userId === 2;
  const aiCost = isAdminOrFree ? 0 : 10;
  const canGenerateWithAi = isAdminOrFree || canUseAi;

  const handleCreateFromBank = async () => {
    if (selectedTopics.length === 0) return;
    setIsCreating(true);
    try {
      const res = await apiRequest("POST", "/api/quizzes/create-from-nodes", {
        categoryId,
        topics: selectedTopics.map((t) => ({
          nodeId: t.nodeId,
          label: t.label,
          subcategoryIds: t.subcategoryIds,
          quizIds: t.quizIds,
        })),
        questionCount: bankCount,
        timeLimitMinutes: bankMinutes,
      });
      const data = await res.json();
      toast({
        title: "¡Simulacro listo!",
        description: `Se armó tu parcial con ${data.totalQuestions} preguntas reales de AlanMath.`,
      });
      queryClient.invalidateQueries({ queryKey: ["/api/user/quizzes"] });
      queryClient.invalidateQueries({ queryKey: ["user-quizzes"] });
      onClearSelection();
      onClose();
      setTimeout(() => setLocation(`/quiz/${data.quizId}`), 250);
    } catch (error: any) {
      let message = "No se pudo crear el simulacro.";
      if (error?.message) {
        try {
          const jsonPart = error.message.split(": ").slice(1).join(": ");
          if (jsonPart) {
            const parsed = JSON.parse(jsonPart);
            message = parsed.message || message;
          } else {
            message = error.message;
          }
        } catch {
          message = error.message;
        }
      }
      toast({
        title: "No se pudo crear el simulacro",
        description: message,
        variant: "destructive",
      });
    } finally {
      setIsCreating(false);
    }
  };

  const handleCreateWithAi = async () => {
    if (selectedTopics.length === 0) return;
    if (!canGenerateWithAi) {
      toast({
        title: "Permiso requerido",
        description: "Solicita acceso al Cuestionario Mágico IA al administrador.",
        variant: "destructive",
      });
      return;
    }
    if (credits < aiCost) {
      toast({
        title: "Créditos insuficientes",
        description: `Necesitas ${aiCost} créditos para generar un parcial con IA.`,
        variant: "destructive",
      });
      return;
    }

    const topicSummary = selectedTopics
      .map((t) => (t.description ? `${t.label} (${t.description.slice(0, 90)})` : t.label))
      .join("; ");

    setIsCreating(true);
    try {
      const res = await apiRequest("POST", "/api/ai/generate-quiz", {
        categoryId,
        subcategoryId: null,
        topicDescription: `Simulacro combinado de los siguientes temas de ${categoryTitle}: ${topicSummary}`,
        questionCount: aiCount,
        difficulty: aiDifficulty,
        timeLimit: aiMinutes,
      });
      const data = await res.json();
      toast({
        title: "¡Parcial Mágico creado!",
        description: "La IA generó ejercicios inéditos combinando tus temas seleccionados.",
      });
      queryClient.invalidateQueries({ queryKey: ["current-user"] });
      queryClient.invalidateQueries({ queryKey: ["/api/user/quizzes"] });
      queryClient.invalidateQueries({ queryKey: ["user-quizzes"] });
      onClearSelection();
      onClose();
      setTimeout(() => setLocation(`/quiz/${data.quizId}`), 300);
    } catch (error: any) {
      let message = "Hubo un problema al contactar con la IA.";
      if (error?.message) {
        try {
          const jsonPart = error.message.split(": ").slice(1).join(": ");
          if (jsonPart) {
            const parsed = JSON.parse(jsonPart);
            message = parsed.message || message;
          } else {
            message = error.message;
          }
        } catch {
          message = error.message;
        }
      }
      toast({
        title: "Error mágico",
        description: message,
        variant: "destructive",
      });
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && !isCreating && onClose()}>
      <DialogContent className="z-[200] w-[95vw] sm:max-w-[560px] max-h-[90vh] overflow-y-auto bg-slate-950 border border-amber-500/30 text-white p-0">
        <div className="p-6 space-y-5">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-xl font-extrabold text-white">
              <Layers className="w-5 h-5 text-amber-400" />
              Armar Parcial / Simulacro
            </DialogTitle>
            <DialogDescription className="text-slate-400 text-sm">
              Combina los nodos seleccionados de <span className="text-slate-200 font-medium">{categoryTitle}</span> en un solo examen privado y cronometrado.
            </DialogDescription>
          </DialogHeader>

          {/* Selected topics chips */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Temas seleccionados ({selectedTopics.length})
              </span>
              {selectedTopics.length > 0 && (
                <button
                  type="button"
                  disabled={isCreating}
                  onClick={onClearSelection}
                  className="text-xs text-slate-400 hover:text-red-400 transition-colors"
                >
                  Limpiar todo
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-2 max-h-28 overflow-y-auto pr-1">
              {selectedTopics.map((topic) => (
                <Badge
                  key={topic.nodeId}
                  variant="outline"
                  className="bg-amber-500/10 border-amber-400/35 text-amber-200 text-xs py-1 pl-2.5 pr-1.5 flex items-center gap-1.5"
                >
                  <span className="truncate max-w-[200px]">{topic.label}</span>
                  <button
                    type="button"
                    disabled={isCreating}
                    onClick={() => onRemoveTopic(topic.nodeId)}
                    className="rounded-full p-0.5 hover:bg-amber-500/20 text-amber-300"
                    title="Quitar tema"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </Badge>
              ))}
            </div>
          </div>

          {/* Mode selector cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              disabled={isCreating}
              onClick={() => setMode("bank")}
              className={cn(
                "text-left p-4 rounded-2xl border-2 transition-all space-y-1.5 relative",
                mode === "bank"
                  ? "bg-emerald-500/10 border-emerald-400 shadow-[0_0_20px_rgba(16,185,129,0.18)]"
                  : "bg-slate-900/70 border-white/10 hover:border-white/25"
              )}
            >
              <div className="flex items-center justify-between">
                <Database className={cn("w-5 h-5", mode === "bank" ? "text-emerald-400" : "text-slate-400")} />
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300">
                  Gratis
                </span>
              </div>
              <div className="font-bold text-sm text-white">Banco Real AlanMath</div>
              <p className="text-[11px] text-slate-400 leading-snug">
                Instantáneo, con imágenes reales, pistas verificadas y desglose por tema al finalizar.
              </p>
            </button>

            <button
              type="button"
              disabled={isCreating}
              onClick={() => setMode("ai")}
              className={cn(
                "text-left p-4 rounded-2xl border-2 transition-all space-y-1.5 relative",
                mode === "ai"
                  ? "bg-amber-500/10 border-amber-400 shadow-[0_0_20px_rgba(245,158,11,0.18)]"
                  : "bg-slate-900/70 border-white/10 hover:border-white/25"
              )}
            >
              <div className="flex items-center justify-between">
                <Wand2 className={cn("w-5 h-5", mode === "ai" ? "text-amber-400" : "text-slate-400")} />
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 flex items-center gap-1">
                  <Coins className="w-2.5 h-2.5" />
                  {aiCost === 0 ? "Admin" : `${aiCost} créd.`}
                </span>
              </div>
              <div className="font-bold text-sm text-white">Cuestionario Mágico IA</div>
              <p className="text-[11px] text-slate-400 leading-snug">
                Genera ejercicios inéditos combinando automáticamente todos tus temas elegidos.
              </p>
            </button>
          </div>

          {/* Mode configuration */}
          {mode === "bank" ? (
            <div className="rounded-2xl bg-slate-900/70 border border-white/10 p-4 space-y-4">
              <div className="space-y-2">
                <span className="text-xs font-bold text-slate-300">Cantidad de preguntas</span>
                <div className="grid grid-cols-3 gap-2">
                  {([10, 15, 20] as const).map((cnt) => (
                    <button
                      key={cnt}
                      type="button"
                      onClick={() => setBankCount(cnt)}
                      className={cn(
                        "py-2 rounded-xl border text-sm font-bold transition-all",
                        bankCount === cnt
                          ? "bg-emerald-500/20 border-emerald-400 text-emerald-200"
                          : "bg-slate-950/60 border-white/10 text-slate-400 hover:text-white"
                      )}
                    >
                      {cnt} preg.
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <span className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                  Tiempo límite
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {([15, 25, 40] as const).map((mins) => (
                    <button
                      key={mins}
                      type="button"
                      onClick={() => setBankMinutes(mins)}
                      className={cn(
                        "py-2 rounded-xl border text-sm font-bold transition-all",
                        bankMinutes === mins
                          ? "bg-emerald-500/20 border-emerald-400 text-emerald-200"
                          : "bg-slate-950/60 border-white/10 text-slate-400 hover:text-white"
                      )}
                    >
                      {mins} min
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl bg-slate-900/70 border border-white/10 p-4 space-y-4">
              {!canGenerateWithAi && (
                <div className="flex items-start gap-2.5 text-xs text-amber-200 bg-amber-500/10 border border-amber-400/30 rounded-xl p-3">
                  <Lock className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
                  <span>
                    Tu cuenta aún no tiene habilitado el Cuestionario Mágico IA. Puedes usar el <strong>Banco Real AlanMath</strong> gratis o pedir acceso al administrador.
                  </span>
                </div>
              )}

              <div className="space-y-2">
                <span className="text-xs font-bold text-slate-300">Cantidad de preguntas IA</span>
                <div className="grid grid-cols-3 gap-2">
                  {([5, 10, 15] as const).map((cnt) => (
                    <button
                      key={cnt}
                      type="button"
                      onClick={() => setAiCount(cnt)}
                      className={cn(
                        "py-2 rounded-xl border text-sm font-bold transition-all",
                        aiCount === cnt
                          ? "bg-amber-500/20 border-amber-400 text-amber-200"
                          : "bg-slate-950/60 border-white/10 text-slate-400 hover:text-white"
                      )}
                    >
                      {cnt} preg.
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <span className="text-xs font-bold text-slate-300">Dificultad</span>
                <div className="grid grid-cols-3 gap-2">
                  {([
                    { id: "easy", label: "Básica" },
                    { id: "medium", label: "Intermedia" },
                    { id: "hard", label: "Avanzada" },
                  ] as const).map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => setAiDifficulty(d.id)}
                      className={cn(
                        "py-2 rounded-xl border text-xs font-bold transition-all",
                        aiDifficulty === d.id
                          ? "bg-amber-500/20 border-amber-400 text-amber-200"
                          : "bg-slate-950/60 border-white/10 text-slate-400 hover:text-white"
                      )}
                    >
                      {d.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-300">Tiempo límite</span>
                  <span className="text-amber-300 font-bold">{aiMinutes} min</span>
                </div>
                <Slider
                  value={[aiMinutes]}
                  min={10}
                  max={60}
                  step={5}
                  onValueChange={(v) => setAiMinutes(v[0])}
                />
              </div>
            </div>
          )}

          {/* Action buttons */}
          <div className="flex items-center justify-end gap-2 pt-1">
            <Button
              type="button"
              variant="ghost"
              disabled={isCreating}
              onClick={onClose}
              className="text-slate-400 hover:text-white"
            >
              Cancelar
            </Button>
            <Button
              type="button"
              disabled={
                isCreating ||
                selectedTopics.length === 0 ||
                (mode === "ai" && !canGenerateWithAi)
              }
              onClick={mode === "bank" ? handleCreateFromBank : handleCreateWithAi}
              className={cn(
                "font-bold px-5",
                mode === "bank"
                  ? "bg-emerald-600 hover:bg-emerald-500 text-white"
                  : "bg-amber-500 hover:bg-amber-400 text-slate-950"
              )}
            >
              {isCreating ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  {mode === "bank" ? "Armando simulacro..." : "Generando con IA..."}
                </>
              ) : mode === "bank" ? (
                <>
                  <CheckCircle2 className="w-4 h-4 mr-2" />
                  Iniciar Simulacro
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 mr-2" />
                  Generar con IA
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
