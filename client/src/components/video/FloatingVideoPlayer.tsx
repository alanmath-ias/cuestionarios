import React, { createContext, useContext, useState, useCallback, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { X, Maximize2, Minimize2, ExternalLink, Youtube, PictureInPicture2, GripHorizontal } from "lucide-react";
import { parseYoutubeUrl } from "@/lib/youtube";
import { cn } from "@/lib/utils";

export type VideoPlayerSize = "mini" | "medium" | "large";

export interface VideoPayload {
  url: string;
  title?: string;
  subtitle?: string;
  sourceLabel?: string;
  initialSize?: VideoPlayerSize;
}

interface VideoContextValue {
  activeVideo: VideoPayload | null;
  size: VideoPlayerSize;
  openVideo: (payload: VideoPayload) => void;
  closeVideo: () => void;
  setSize: (size: VideoPlayerSize) => void;
}

const VideoContext = createContext<VideoContextValue | null>(null);

export function useVideoPlayer() {
  const ctx = useContext(VideoContext);
  if (!ctx) {
    throw new Error("useVideoPlayer must be used within VideoProvider");
  }
  return ctx;
}

export function VideoProvider({ children }: { children: React.ReactNode }) {
  const [activeVideo, setActiveVideo] = useState<VideoPayload | null>(null);
  const [size, setSize] = useState<VideoPlayerSize>("medium");
  const [position, setPosition] = useState<{ x: number; y: number } | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const playerRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null);

  const clampPosition = useCallback((x: number, y: number) => {
    const el = playerRef.current;
    const width = el?.offsetWidth || 340;
    const height = el?.offsetHeight || 260;
    const margin = 8;
    const maxX = Math.max(margin, window.innerWidth - width - margin);
    const maxY = Math.max(margin, window.innerHeight - height - margin);
    return {
      x: Math.min(Math.max(margin, x), maxX),
      y: Math.min(Math.max(margin, y), maxY),
    };
  }, []);

  const openVideo = useCallback((payload: VideoPayload) => {
    setActiveVideo(payload);
    setPosition(null);
    if (payload.initialSize) {
      setSize(payload.initialSize);
    } else if (window.location.pathname.startsWith("/quiz/")) {
      setSize("mini");
    } else if (window.innerWidth < 640) {
      setSize("mini");
    } else {
      setSize("medium");
    }
  }, []);

  const closeVideo = useCallback(() => {
    setActiveVideo(null);
    setPosition(null);
    setIsDragging(false);
    dragStateRef.current = null;
  }, []);

  const handleSetSize = useCallback((nextSize: VideoPlayerSize) => {
    setSize(nextSize);
    if (nextSize === "large") {
      setPosition(null);
    } else {
      // Re-clamp existing custom position on next frame after width changes
      setTimeout(() => {
        setPosition((prev) => (prev ? clampPosition(prev.x, prev.y) : null));
      }, 40);
    }
  }, [clampPosition]);

  // Keep player inside viewport on window resize
  useEffect(() => {
    if (!activeVideo || size === "large") return;
    const onResize = () => {
      setPosition((prev) => (prev ? clampPosition(prev.x, prev.y) : null));
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [activeVideo, size, clampPosition]);

  // Escape shrinks from theater mode
  useEffect(() => {
    if (!activeVideo) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && size === "large") {
        handleSetSize("medium");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeVideo, size, handleSetSize]);

  // Drag handlers (grab hand on header bar in mini / medium modes)
  useEffect(() => {
    if (!isDragging) return;

    const onPointerMove = (e: PointerEvent) => {
      const ds = dragStateRef.current;
      if (!ds) return;
      const nextX = ds.origX + (e.clientX - ds.startX);
      const nextY = ds.origY + (e.clientY - ds.startY);
      setPosition(clampPosition(nextX, nextY));
    };

    const onPointerUp = () => {
      setIsDragging(false);
      dragStateRef.current = null;
    };

    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
    };
  }, [isDragging, clampPosition]);

  const handleHeaderPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (size === "large") return;
    if (e.button !== 0 && e.pointerType === "mouse") return;
    e.stopPropagation();

    const rect = playerRef.current?.getBoundingClientRect();
    if (!rect) return;

    dragStateRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: rect.left,
      origY: rect.top,
    };
    setPosition({ x: rect.left, y: rect.top });
    setIsDragging(true);
  };

  const parsed = activeVideo ? parseYoutubeUrl(activeVideo.url, true) : null;

  const stopAll = (e: React.SyntheticEvent) => {
    e.stopPropagation();
  };

  const overlay = activeVideo && parsed?.embedUrl ? (
    <>
      {/* Dim backdrop only in large theater mode */}
      {size === "large" && (
        <div
          data-floating-video="true"
          className="fixed inset-0 z-[240] bg-black/75 backdrop-blur-sm animate-in fade-in duration-200 pointer-events-auto"
          onPointerDown={stopAll}
          onMouseDown={stopAll}
          onClick={(e) => {
            e.stopPropagation();
            handleSetSize("medium");
          }}
        />
      )}

      <div
        ref={playerRef}
        data-floating-video="true"
        onPointerDown={stopAll}
        onMouseDown={stopAll}
        onClick={stopAll}
        style={
          size !== "large" && position
            ? { left: `${position.x}px`, top: `${position.y}px`, bottom: "auto", right: "auto" }
            : undefined
        }
        className={cn(
          // Crucial: pointer-events-auto overrides Radix Dialog's body { pointer-events: none }!
          "fixed z-[250] pointer-events-auto bg-slate-950 border border-white/15 shadow-2xl shadow-black/70 overflow-hidden flex flex-col",
          !isDragging && "transition-[width,border-radius] duration-200",
          size === "large"
            ? "top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[95vw] max-w-4xl rounded-2xl"
            : size === "medium"
              ? cn(
                  !position && "bottom-4 left-4",
                  "w-[calc(100vw-2rem)] sm:w-[500px] md:w-[540px] rounded-2xl"
                )
              : cn(
                  !position && "bottom-4 left-4",
                  "w-[calc(100vw-2rem)] max-w-[340px] rounded-xl"
                )
        )}
      >
        {/* Header Bar (Draggable with grab cursor in mini/medium) */}
        <div
          onPointerDown={handleHeaderPointerDown}
          title={size === "large" ? undefined : "Arrastra para mover el reproductor"}
          className={cn(
            "flex items-center justify-between gap-2 px-3 py-2 bg-slate-900/95 border-b border-white/10 select-none",
            size !== "large" && "touch-none",
            size !== "large" ? (isDragging ? "cursor-grabbing" : "cursor-grab") : ""
          )}
        >
          <div className="flex items-center gap-2 min-w-0">
            {size !== "large" && (
              <GripHorizontal className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            )}
            <div className="w-6 h-6 rounded-md bg-red-500/20 border border-red-500/30 flex items-center justify-center shrink-0">
              <Youtube className="w-3.5 h-3.5 text-red-400" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-white truncate">
                {activeVideo.title || "Video de la clase"}
              </p>
              {(activeVideo.sourceLabel || activeVideo.subtitle) && size !== "mini" && (
                <p className="text-[10px] text-slate-400 truncate">
                  {activeVideo.sourceLabel || activeVideo.subtitle}
                </p>
              )}
            </div>
          </div>

          <div
            className="flex items-center gap-1 shrink-0"
            onPointerDown={stopAll}
            onMouseDown={stopAll}
          >
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); handleSetSize("mini"); }}
              title="Mini reproductor"
              className={cn(
                "p-1.5 rounded-lg transition-colors cursor-pointer",
                size === "mini"
                  ? "bg-red-500/20 text-red-300"
                  : "text-slate-400 hover:text-white hover:bg-white/10"
              )}
            >
              <Minimize2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); handleSetSize("medium"); }}
              title="Tamaño mediano"
              className={cn(
                "p-1.5 rounded-lg transition-colors hidden sm:inline-flex cursor-pointer",
                size === "medium"
                  ? "bg-red-500/20 text-red-300"
                  : "text-slate-400 hover:text-white hover:bg-white/10"
              )}
            >
              <PictureInPicture2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); handleSetSize(size === "large" ? "medium" : "large"); }}
              title={size === "large" ? "Reducir" : "Modo teatro (grande)"}
              className={cn(
                "p-1.5 rounded-lg transition-colors cursor-pointer",
                size === "large"
                  ? "bg-red-500/20 text-red-300"
                  : "text-slate-400 hover:text-white hover:bg-white/10"
              )}
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); closeVideo(); }}
              title="Cerrar video"
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-red-500/20 transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Responsive 16:9 YouTube Iframe (nocookie). Disable pointer events while dragging so fast drags aren't swallowed */}
        <div className="relative w-full pb-[56.25%] bg-black">
          <iframe
            key={parsed.embedUrl}
            src={parsed.embedUrl}
            title={activeVideo.title || "Video de AlanMath"}
            frameBorder="0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
            className={cn("absolute inset-0 w-full h-full", isDragging && "pointer-events-none")}
          />
        </div>

        {/* Subtle footer supporting channel growth without forcing exit */}
        <div className="flex items-center justify-between gap-2 px-3 py-1.5 bg-slate-900/90 border-t border-white/5 text-[11px] text-slate-400">
          <span className="truncate">
            {size === "mini"
              ? activeVideo.sourceLabel || "AlanMath"
              : "¿Te sirvió la explicación? Apoya el canal con tu 👍"}
          </span>
          <a
            href={parsed.openUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={stopAll}
            className="inline-flex items-center gap-1 text-red-400 hover:text-red-300 font-semibold shrink-0 transition-colors cursor-pointer"
          >
            YouTube <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </div>
    </>
  ) : null;

  return (
    <VideoContext.Provider value={{ activeVideo, size, openVideo, closeVideo, setSize: handleSetSize }}>
      {children}
      {typeof document !== "undefined" && overlay ? createPortal(overlay, document.body) : null}
    </VideoContext.Provider>
  );
}
