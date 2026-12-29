import React, { useState } from "react";
import { Youtube, Pencil, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { cleanYoutubeUrl } from "@/lib/youtube";
import { useVideoPlayer } from "./FloatingVideoPlayer";
import { AdminYoutubeLinkDialog } from "./AdminYoutubeLinkDialog";

interface SmartVideoButtonProps {
  targetType: "quiz" | "subcategory";
  targetId: number;
  targetTitle: string;
  ownUrl?: string | null;
  inheritedUrl?: string | null;
  categoryId?: number | string | null;
  isAdmin?: boolean;
  showOnlyOwnForAdmin?: boolean;
  label?: string;
  compact?: boolean;
  className?: string;
  onSaved?: (newUrl: string | null) => void;
}

export function SmartVideoButton({
  targetType,
  targetId,
  targetTitle,
  ownUrl,
  inheritedUrl,
  categoryId,
  isAdmin = false,
  showOnlyOwnForAdmin = false,
  label = "Video",
  compact = true,
  className,
  onSaved,
}: SmartVideoButtonProps) {
  const { openVideo } = useVideoPlayer();
  const [editOpen, setEditOpen] = useState(false);

  const cleanOwn = cleanYoutubeUrl(ownUrl);
  const cleanInherited = cleanYoutubeUrl(inheritedUrl);
  const effectiveUrl = isAdmin && showOnlyOwnForAdmin ? cleanOwn : (cleanOwn || cleanInherited);
  const isInherited = !(isAdmin && showOnlyOwnForAdmin) && !cleanOwn && !!cleanInherited;

  // Regular users ONLY see the button when there is an actual YouTube URL
  if (!effectiveUrl && !isAdmin) {
    return null;
  }

  const sourceLabel =
    targetType === "subcategory"
      ? "Video del tema"
      : isInherited
        ? "Video del tema"
        : "Video del cuestionario";

  const handlePlay = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!effectiveUrl) {
      if (isAdmin) setEditOpen(true);
      return;
    }
    openVideo({
      url: effectiveUrl,
      title: targetTitle,
      sourceLabel,
    });
  };

  const handleEdit = (e: React.MouseEvent) => {
    e.stopPropagation();
    setEditOpen(true);
  };

  return (
    <>
      <div className={cn("inline-flex items-center shrink-0", className)} onClick={(e) => e.stopPropagation()}>
        {effectiveUrl ? (
          <div className="inline-flex items-center rounded-lg overflow-hidden border border-red-500/35 bg-red-500/15 shadow-sm">
            <button
              type="button"
              onClick={handlePlay}
              title={
                isInherited
                  ? `Ver video del tema: ${targetTitle}`
                  : `Ver video: ${targetTitle}`
              }
              className={cn(
                "inline-flex items-center gap-1 font-semibold transition-all cursor-pointer select-none",
                compact ? "h-7 px-2 text-xs" : "h-8 px-2.5 text-xs",
                isInherited
                  ? "text-red-300/90 hover:bg-red-500/20 hover:text-white"
                  : "text-red-300 hover:bg-red-500/25 hover:text-white"
              )}
            >
              <Youtube className="w-3.5 h-3.5 text-red-400 shrink-0" />
              <span className={compact ? "hidden sm:inline" : ""}>{label}</span>
              {isInherited && isAdmin && (
                <span className="text-[9px] text-amber-300/90 font-normal hidden md:inline">
                  (tema)
                </span>
              )}
            </button>
            {isAdmin && (
              <button
                type="button"
                onClick={handleEdit}
                title={
                  isInherited
                    ? "Asignar video propio a este cuestionario"
                    : "Editar o quitar enlace de YouTube"
                }
                className={cn(
                  "border-l border-red-500/25 px-1.5 flex items-center justify-center text-red-300/80 hover:text-white hover:bg-red-500/30 transition-colors cursor-pointer",
                  compact ? "h-7" : "h-8"
                )}
              >
                <Pencil className="w-3 h-3" />
              </button>
            )}
          </div>
        ) : (
          // Admin-only empty slot
          <button
            type="button"
            onClick={handleEdit}
            title="Agregar enlace de YouTube (solo admin)"
            className={cn(
              "inline-flex items-center gap-1 rounded-lg border border-dashed border-red-500/35 bg-red-500/5 hover:bg-red-500/15 text-red-400/80 hover:text-red-300 font-medium transition-all cursor-pointer select-none",
              compact ? "h-7 px-2 text-[11px]" : "h-8 px-2.5 text-xs"
            )}
          >
            <Plus className="w-3 h-3 shrink-0" />
            <Youtube className="w-3.5 h-3.5 shrink-0" />
            <span className={compact ? "hidden sm:inline" : ""}>{label}</span>
          </button>
        )}
      </div>

      {isAdmin && (
        <AdminYoutubeLinkDialog
          open={editOpen}
          onOpenChange={setEditOpen}
          targetType={targetType}
          targetId={targetId}
          targetTitle={targetTitle}
          currentUrl={cleanOwn}
          inheritedUrl={cleanInherited}
          categoryId={categoryId}
          onSaved={onSaved}
        />
      )}
    </>
  );
}
