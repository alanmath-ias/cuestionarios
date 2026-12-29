import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Play, Youtube, Sparkles, Clock, RotateCcw, BookOpen } from "lucide-react";
import { parseYoutubeUrl } from "@/lib/youtube";
import { useVideoPlayer } from "./FloatingVideoPlayer";
import { cn } from "@/lib/utils";

export interface RecommendedVideoData {
  url: string;
  source: "quiz" | "subcategory" | "category";
  reason: "pending" | "last_completed" | "last_error" | "last_category" | "enrolled" | "featured";
  reasonLabel: string;
  quizId: number | null;
  quizTitle: string | null;
  subcategoryId: number | null;
  subcategoryName: string | null;
  categoryId: number | null;
  categoryName: string | null;
  title: string;
  thumbnailUrl?: string | null;
}

export function RecommendedVideoCard({ userId }: { userId?: number }) {
  const { openVideo } = useVideoPlayer();
  const [imgError, setImgError] = useState(false);

  const { data: rec, isLoading } = useQuery<RecommendedVideoData | null>({
    queryKey: ["/api/user/recommended-video"],
    queryFn: async () => {
      const res = await fetch("/api/user/recommended-video", { credentials: "include" });
      if (!res.ok) return null;
      return res.json();
    },
    enabled: !!userId,
    staleTime: 2 * 60 * 1000,
  });

  if (isLoading) {
    return (
      <div className="rounded-3xl bg-slate-900/60 border border-white/10 p-4 animate-pulse space-y-3">
        <div className="h-36 rounded-2xl bg-slate-800/80" />
        <div className="h-4 w-3/4 rounded bg-slate-800" />
        <div className="h-3 w-1/2 rounded bg-slate-800/70" />
      </div>
    );
  }

  if (!rec?.url) return null;

  const parsed = parseYoutubeUrl(rec.url, true);
  if (!parsed) return null;

  const badgeStyles: Record<RecommendedVideoData["reason"], { cls: string; icon: React.ReactNode }> = {
    pending: {
      cls: "bg-amber-500/20 text-amber-200 border-amber-400/30",
      icon: <Clock className="w-3 h-3 shrink-0" />,
    },
    last_completed: {
      cls: "bg-emerald-500/20 text-emerald-200 border-emerald-400/30",
      icon: <Sparkles className="w-3 h-3 shrink-0" />,
    },
    last_error: {
      cls: "bg-rose-500/20 text-rose-200 border-rose-400/30",
      icon: <RotateCcw className="w-3 h-3 shrink-0" />,
    },
    last_category: {
      cls: "bg-purple-500/20 text-purple-200 border-purple-400/30",
      icon: <BookOpen className="w-3 h-3 shrink-0" />,
    },
    enrolled: {
      cls: "bg-red-500/20 text-red-200 border-red-400/30",
      icon: <Youtube className="w-3 h-3 shrink-0" />,
    },
    featured: {
      cls: "bg-red-500/20 text-red-200 border-red-400/30",
      icon: <Youtube className="w-3 h-3 shrink-0" />,
    },
  };

  const badge = badgeStyles[rec.reason] || badgeStyles.featured;
  const sourceBadge =
    rec.source === "quiz"
      ? "Clase del cuestionario"
      : rec.source === "subcategory"
        ? "Video del tema"
        : "Lista de la materia";

  const handleOpen = () => {
    openVideo({
      url: rec.url,
      title: rec.title,
      sourceLabel: `${rec.reasonLabel} · ${sourceBadge}`,
    });
  };

  const effectiveThumb = !imgError ? (parsed.thumbnailUrl || rec.thumbnailUrl || null) : null;

  return (
    <div
      onClick={handleOpen}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); handleOpen(); } }}
      className="group rounded-3xl overflow-hidden bg-slate-900/75 border border-red-500/25 hover:border-red-400/50 shadow-xl shadow-black/40 hover:shadow-red-900/20 transition-all duration-300 cursor-pointer flex flex-col"
    >
      {/* Thumbnail facade (zero iframe bloat until clicked!) */}
      <div className="relative aspect-video w-full overflow-hidden bg-gradient-to-br from-slate-900 via-red-950/60 to-purple-950/60">
        {effectiveThumb ? (
          <img
            src={effectiveThumb}
            alt={rec.title}
            loading="lazy"
            onError={() => setImgError(true)}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center relative">
            <div className="absolute -top-8 -right-8 w-32 h-32 bg-red-500/20 rounded-full blur-2xl" />
            <div className="absolute -bottom-8 -left-8 w-32 h-32 bg-purple-500/20 rounded-full blur-2xl" />
            <Youtube className="w-11 h-11 text-red-400 mb-2 drop-shadow-[0_0_12px_rgba(239,68,68,0.5)]" />
            <span className="text-xs font-bold uppercase tracking-wider text-red-200/90">
              {rec.categoryName || "AlanMath TV"}
            </span>
          </div>
        )}

        {/* Dark gradient overlay for legibility */}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/20 to-black/30" />

        {/* Top-left dynamic reason badge */}
        <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2">
          <span
            className={cn(
              "inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold border backdrop-blur-md truncate max-w-full",
              badge.cls
            )}
          >
            {badge.icon}
            <span className="truncate">{rec.reasonLabel}</span>
          </span>
        </div>

        {/* Center play button */}
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-12 h-12 rounded-full bg-red-600/95 group-hover:bg-red-500 text-white flex items-center justify-center shadow-[0_0_24px_rgba(220,38,38,0.6)] group-hover:scale-110 transition-all duration-300 border border-white/25">
            <Play className="w-5 h-5 fill-white ml-0.5" />
          </div>
        </div>

        {/* Bottom-left source tag */}
        <div className="absolute bottom-2 left-2.5 flex items-center gap-1.5 text-[10px] font-semibold text-white/90">
          <Youtube className="w-3.5 h-3.5 text-red-400" />
          <span>{sourceBadge}</span>
        </div>
      </div>

      {/* Card body */}
      <div className="p-4 flex flex-col gap-1.5">
        <h4 className="text-sm font-bold text-white leading-snug line-clamp-2 group-hover:text-red-200 transition-colors">
          {rec.title}
        </h4>
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="text-slate-400 truncate">
            {rec.categoryName || "AlanMath"}
          </span>
          <span className="text-red-400 font-semibold shrink-0 group-hover:translate-x-0.5 transition-transform">
            Ver ahora →
          </span>
        </div>
      </div>
    </div>
  );
}
