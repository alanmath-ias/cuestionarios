import React, { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Youtube, Trash2, Check, AlertCircle, Loader2 } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { parseYoutubeUrl, isValidYoutubeUrl, cleanYoutubeUrl } from "@/lib/youtube";

interface AdminYoutubeLinkDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  targetType: "quiz" | "subcategory";
  targetId: number;
  targetTitle: string;
  currentUrl?: string | null;
  inheritedUrl?: string | null;
  categoryId?: number | string | null;
  onSaved?: (newUrl: string | null) => void;
}

export function AdminYoutubeLinkDialog({
  open,
  onOpenChange,
  targetType,
  targetId,
  targetTitle,
  currentUrl,
  inheritedUrl,
  categoryId,
  onSaved,
}: AdminYoutubeLinkDialogProps) {
  const [urlInput, setUrlInput] = useState("");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (open) {
      setUrlInput(cleanYoutubeUrl(currentUrl) || "");
    }
  }, [open, currentUrl]);

  const trimmed = urlInput.trim();
  const hasValidationError = trimmed.length > 0 && !isValidYoutubeUrl(trimmed);
  const preview = !hasValidationError && trimmed.length > 0 ? parseYoutubeUrl(trimmed, false) : null;

  const saveMutation = useMutation({
    mutationFn: async (nextUrl: string | null) => {
      const endpoint =
        targetType === "quiz"
          ? `/api/admin/quizzes/${targetId}/youtube-link`
          : `/api/admin/subcategories/${targetId}/youtube-link`;
      const body =
        targetType === "quiz"
          ? { youtubeLink: nextUrl }
          : { youtube_sublink: nextUrl };
      const res = await apiRequest("PATCH", endpoint, body);
      return res.json();
    },
    onSuccess: (_data, nextUrl) => {
      queryClient.invalidateQueries({ queryKey: ["/api/quizzes"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/subcategories"] });
      queryClient.invalidateQueries({ queryKey: ["/api/user/recommended-video"] });
      if (targetType === "quiz") {
        queryClient.invalidateQueries({ queryKey: [`/api/quizzes/${targetId}`] });
      }
      if (categoryId) {
        queryClient.invalidateQueries({ queryKey: [`/api/categories/${categoryId}/quizzes`] });
        queryClient.invalidateQueries({ queryKey: [`/api/categories/${categoryId}/subcategories`] });
      }
      toast({
        title: nextUrl ? "Video guardado" : "Video eliminado",
        description:
          targetType === "quiz"
            ? nextUrl
              ? "El cuestionario ahora muestra su video propio."
              : "Se quitó el enlace propio del cuestionario."
            : nextUrl
              ? "El tema ahora tiene video para todos sus cuestionarios."
              : "Se quitó el enlace de YouTube del tema.",
      });
      onSaved?.(nextUrl);
      onOpenChange(false);
    },
    onError: (err: any) => {
      toast({
        title: "No se pudo guardar",
        description: err?.message || "Verifica el enlace e intenta de nuevo.",
        variant: "destructive",
      });
    },
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="sm:max-w-md bg-slate-900 border-white/10 text-slate-100 z-[260]"
        onClick={(e) => e.stopPropagation()}
      >
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-white">
            <span className="p-1.5 rounded-lg bg-red-500/15 border border-red-500/30">
              <Youtube className="w-4 h-4 text-red-400" />
            </span>
            {targetType === "quiz" ? "Video del cuestionario" : "Video del tema (nodo completo)"}
          </DialogTitle>
          <DialogDescription className="text-slate-400 text-xs">
            {targetTitle}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 py-2">
          {targetType === "quiz" && !cleanYoutubeUrl(currentUrl) && cleanYoutubeUrl(inheritedUrl) && (
            <div className="text-xs rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-200 px-3 py-2 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <span>
                Actualmente hereda el video del tema. Si pegas un enlace aquí, este cuestionario usará su propio video.
              </span>
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-300">
              Enlace de YouTube (video, short o lista)
            </label>
            <Input
              autoFocus
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="https://www.youtube.com/watch?v=... o https://youtu.be/..."
              className="bg-slate-950 border-slate-700 text-white placeholder:text-slate-600 text-sm"
              onKeyDown={(e) => {
                if (e.key === "Enter" && !hasValidationError && !saveMutation.isPending) {
                  e.preventDefault();
                  saveMutation.mutate(trimmed || null);
                }
              }}
            />
            {hasValidationError && (
              <p className="text-[11px] text-red-400">
                Pega una URL válida que empiece por https://youtube.com o https://youtu.be
              </p>
            )}
          </div>

          {preview?.thumbnailUrl && (
            <div className="rounded-xl overflow-hidden border border-white/10 bg-black relative">
              <img
                src={preview.thumbnailUrl}
                alt="Vista previa del video"
                className="w-full h-40 object-cover"
              />
              <span className="absolute bottom-2 right-2 text-[10px] font-bold bg-black/75 text-emerald-300 px-2 py-0.5 rounded-full border border-emerald-500/30">
                ✓ Enlace válido
              </span>
            </div>
          )}

          {preview && !preview.thumbnailUrl && preview.playlistId && (
            <div className="rounded-lg bg-emerald-500/10 border border-emerald-500/20 px-3 py-2 text-xs text-emerald-300">
              ✓ Lista de reproducción de YouTube válida detectada.
            </div>
          )}
        </div>

        <DialogFooter className="flex flex-row items-center justify-between gap-2 sm:justify-between">
          <div>
            {cleanYoutubeUrl(currentUrl) && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={saveMutation.isPending}
                onClick={() => saveMutation.mutate(null)}
                className="text-red-400 hover:text-red-300 hover:bg-red-500/10 px-2"
              >
                <Trash2 className="w-3.5 h-3.5 mr-1" />
                Quitar
              </Button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={saveMutation.isPending}
              onClick={() => onOpenChange(false)}
              className="text-slate-400 hover:text-white"
            >
              Cancelar
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={hasValidationError || saveMutation.isPending}
              onClick={() => saveMutation.mutate(trimmed || null)}
              className="bg-red-600 hover:bg-red-500 text-white font-semibold"
            >
              {saveMutation.isPending ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin mr-1" />
              ) : (
                <Check className="w-3.5 h-3.5 mr-1" />
              )}
              Aceptar
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
