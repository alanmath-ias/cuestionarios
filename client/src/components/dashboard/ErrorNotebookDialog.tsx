import { useState, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  RotateCcw,
  CheckCircle2,
  Loader2,
  AlertTriangle,
  Flame,
  BookOpen,
} from "lucide-react";
import { ContentRenderer } from "@/components/ContentRenderer";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";
import { cn } from "@/lib/utils";

interface ErrorNotebookItem {
  questionId: number;
  content: string;
  imageUrl: string | null;
  difficulty: number;
  categoryId: number;
  categoryName: string;
  quizTitle: string;
  failCount: number;
  streakToGraduate: number;
  lastFailedAt: string | null;
}

export interface ErrorNotebookResponse {
  totalActiveErrors: number;
  byCategory: Array<{ categoryId: number; categoryName: string; count: number }>;
  items: ErrorNotebookItem[];
}

interface ErrorNotebookDialogProps {
  isOpen: boolean;
  onClose: () => void;
  initialCategoryId?: number | null;
  categoryName?: string;
}

export function ErrorNotebookDialog({
  isOpen,
  onClose,
  initialCategoryId = null,
  categoryName,
}: ErrorNotebookDialogProps) {
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(initialCategoryId);
  const [questionCount, setQuestionCount] = useState<5 | 8 | 10>(8);
  const [isCreating, setIsCreating] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setSelectedCategoryId(initialCategoryId ?? null);
    }
  }, [isOpen, initialCategoryId]);

  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();

  const { data, isLoading, error } = useQuery<ErrorNotebookResponse>({
    queryKey: ["/api/user/error-notebook"],
    queryFn: async () => {
      const res = await fetch("/api/user/error-notebook", { credentials: "include" });
      if (!res.ok) throw new Error("No se pudo cargar tu cuaderno de errores.");
      return res.json();
    },
    enabled: isOpen,
  });

  const filteredItems = (data?.items || []).filter((item) =>
    selectedCategoryId === null ? true : item.categoryId === selectedCategoryId
  );

  const handleStartReview = async () => {
    if (filteredItems.length === 0) return;
    setIsCreating(true);
    try {
      const res = await apiRequest("POST", "/api/quizzes/create-error-review", {
        categoryId: selectedCategoryId,
        questionCount,
      });
      const result = await res.json();
      toast({
        title: "¡Zona de Revancha lista!",
        description: `Se armó tu repaso con ${result.totalQuestions} pregunta(s) pendiente(s).`,
      });
      queryClient.invalidateQueries({ queryKey: ["/api/user/quizzes"] });
      queryClient.invalidateQueries({ queryKey: ["user-quizzes"] });
      queryClient.invalidateQueries({ queryKey: ["/api/user/error-notebook"] });
      onClose();
      setTimeout(() => setLocation(`/quiz/${result.quizId}`), 250);
    } catch (err: any) {
      let message = "No se pudo iniciar el cuestionario de revancha.";
      if (err?.message) {
        try {
          const jsonPart = err.message.split(": ").slice(1).join(": ");
          if (jsonPart) {
            const parsed = JSON.parse(jsonPart);
            message = parsed.message || message;
          } else {
            message = err.message;
          }
        } catch {
          message = err.message;
        }
      }
      toast({
        title: "Error al crear revancha",
        description: message,
        variant: "destructive",
      });
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && !isCreating && onClose()}>
      <DialogContent className="w-[95vw] sm:max-w-[680px] max-h-[88vh] flex flex-col bg-slate-950 border border-rose-500/30 text-white p-0 overflow-hidden">
        {/* Header */}
        <div className="px-6 pt-6 pb-4 border-b border-white/10 bg-gradient-to-r from-slate-950 via-rose-950/30 to-slate-950 shrink-0">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2.5 text-xl font-extrabold text-white">
              <div className="w-9 h-9 rounded-xl bg-rose-500/15 border border-rose-400/35 flex items-center justify-center shrink-0">
                <RotateCcw className="w-5 h-5 text-rose-400" />
              </div>
              Cuaderno de Errores{selectedCategoryId !== null && (data?.byCategory.find((c) => c.categoryId === selectedCategoryId)?.categoryName || categoryName) ? ` · ${data?.byCategory.find((c) => c.categoryId === selectedCategoryId)?.categoryName || categoryName}` : " · Zona de Revancha"}
            </DialogTitle>
            <DialogDescription className="text-slate-400 text-xs sm:text-sm pt-1 flex flex-wrap items-center gap-2">
              <span>Preguntas que fallaste y aún no has dominado.</span>
              <Badge
                variant="outline"
                className="bg-emerald-500/10 border-emerald-500/30 text-emerald-300 text-[10px] font-semibold"
              >
                Acierta 2 veces seguidas para graduarla
              </Badge>
            </DialogDescription>
          </DialogHeader>

          {/* Category filter pills */}
          {data && data.byCategory.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-4">
              <button
                type="button"
                onClick={() => setSelectedCategoryId(null)}
                className={cn(
                  "text-xs font-bold px-3 py-1 rounded-full border transition-colors",
                  selectedCategoryId === null
                    ? "bg-rose-500/20 border-rose-400 text-rose-200"
                    : "bg-slate-900 border-white/10 text-slate-400 hover:text-white"
                )}
              >
                Todas ({data.totalActiveErrors})
              </button>
              {data.byCategory.map((cat) => (
                <button
                  key={cat.categoryId}
                  type="button"
                  onClick={() => setSelectedCategoryId(cat.categoryId)}
                  className={cn(
                    "text-xs font-bold px-3 py-1 rounded-full border transition-colors",
                    selectedCategoryId === cat.categoryId
                      ? "bg-rose-500/20 border-rose-400 text-rose-200"
                      : "bg-slate-900 border-white/10 text-slate-400 hover:text-white"
                  )}
                >
                  {cat.categoryName} ({cat.count})
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-3 custom-scrollbar min-h-0">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-14 text-slate-400 gap-3">
              <Loader2 className="w-8 h-8 animate-spin text-rose-400" />
              <p className="text-sm">Revisando tu historial de respuestas...</p>
            </div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center py-12 text-center gap-2 text-red-400">
              <AlertTriangle className="w-8 h-8" />
              <p className="text-sm">No se pudo cargar el cuaderno de errores.</p>
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-14 text-center space-y-3">
              <div className="w-16 h-16 rounded-2xl bg-emerald-500/15 border border-emerald-400/35 flex items-center justify-center">
                <CheckCircle2 className="w-9 h-9 text-emerald-400" />
              </div>
              <h4 className="text-lg font-bold text-white">¡Cuaderno limpio!</h4>
              <p className="text-sm text-slate-400 max-w-sm">
                {selectedCategoryId === null
                  ? "No tienes errores pendientes por dominar en este momento. ¡Sigue practicando!"
                  : `Ya dominaste todos los errores pendientes${categoryName ? ` en ${categoryName}` : " en esta materia"}.`}
              </p>
            </div>
          ) : (
            filteredItems.slice(0, 40).map((item) => (
              <div
                key={item.questionId}
                className="rounded-xl border border-white/10 bg-slate-900/70 p-4 space-y-2.5 hover:border-rose-400/35 transition-colors"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 min-w-0">
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-indigo-500/15 border border-indigo-400/30 text-indigo-300">
                      {item.categoryName}
                    </span>
                    <span className="text-xs text-slate-400 truncate max-w-[240px] flex items-center gap-1">
                      <BookOpen className="w-3 h-3 shrink-0" />
                      {item.quizTitle}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-500/15 border border-rose-400/30 text-rose-300">
                      <Flame className="w-2.5 h-2.5" />
                      {item.failCount} fallo{item.failCount !== 1 ? "s" : ""}
                    </span>
                    <span
                      className={cn(
                        "text-[10px] font-bold px-2 py-0.5 rounded-full border",
                        item.streakToGraduate > 0
                          ? "bg-amber-500/15 border-amber-400/35 text-amber-300"
                          : "bg-slate-800 border-white/10 text-slate-400"
                      )}
                      title="Aciertos seguidos tras el último fallo"
                    >
                      {item.streakToGraduate}/2 para dominar
                    </span>
                  </div>
                </div>
                <div className="text-sm text-slate-200 leading-relaxed max-h-24 overflow-hidden">
                  <ContentRenderer content={item.content} />
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer CTA */}
        {filteredItems.length > 0 && (
          <div className="px-6 py-4 border-t border-white/10 bg-slate-950/95 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-400">Preguntas:</span>
              {([5, 8, 10] as const).map((cnt) => (
                <button
                  key={cnt}
                  type="button"
                  disabled={isCreating}
                  onClick={() => setQuestionCount(cnt)}
                  className={cn(
                    "px-2.5 py-1 rounded-lg border text-xs font-bold transition-colors",
                    questionCount === cnt
                      ? "bg-rose-500/20 border-rose-400 text-rose-200"
                      : "bg-slate-900 border-white/10 text-slate-400 hover:text-white"
                  )}
                >
                  {cnt}
                </button>
              ))}
            </div>
            <Button
              type="button"
              disabled={isCreating}
              onClick={handleStartReview}
              className="bg-gradient-to-r from-rose-600 to-orange-500 hover:from-rose-500 hover:to-orange-400 text-white font-extrabold text-sm px-5 shadow-lg shadow-rose-500/20"
            >
              {isCreating ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Armando revancha...
                </>
              ) : (
                <>
                  <RotateCcw className="w-4 h-4 mr-2" />
                  Practicar mis errores ahora
                </>
              )}
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
