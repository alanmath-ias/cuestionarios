export interface ParsedYoutubeUrl {
  videoId: string | null;
  playlistId: string | null;
  embedUrl: string | null;
  thumbnailUrl: string | null;
  openUrl: string;
}

export function cleanYoutubeUrl(url?: string | null): string | null {
  if (!url) return null;
  const trimmed = String(url).trim();
  if (!trimmed || trimmed.toUpperCase() === "NULL") return null;
  return trimmed;
}

export function isValidYoutubeUrl(url?: string | null): boolean {
  const cleaned = cleanYoutubeUrl(url);
  if (!cleaned) return false;
  return /^https?:\/\/(www\.|m\.)?(youtube\.com|youtu\.be|youtube-nocookie\.com)\//i.test(cleaned);
}

export function parseYoutubeUrl(rawUrl?: string | null, autoplay = false): ParsedYoutubeUrl | null {
  const url = cleanYoutubeUrl(rawUrl);
  if (!url) return null;

  let videoId: string | null = null;
  let playlistId: string | null = null;

  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^(www\.|m\.)/i, "").toLowerCase();

    if (host === "youtu.be") {
      const candidate = parsed.pathname.split("/").filter(Boolean)[0];
      if (candidate && /^[a-zA-Z0-9_-]{11}$/.test(candidate)) videoId = candidate;
    } else if (host === "youtube.com" || host === "youtube-nocookie.com") {
      const vParam = parsed.searchParams.get("v");
      if (vParam && /^[a-zA-Z0-9_-]{11}$/.test(vParam)) {
        videoId = vParam;
      } else {
        const pathMatch = parsed.pathname.match(/^\/(?:embed|shorts|live|v)\/([a-zA-Z0-9_-]{11})/);
        if (pathMatch) videoId = pathMatch[1];
      }
    }

    const listParam = parsed.searchParams.get("list");
    if (listParam && /^[a-zA-Z0-9_-]+$/.test(listParam)) {
      playlistId = listParam;
    }
  } catch {
    // Fallback regex parsing
    const videoMatch = url.match(/(?:v=|youtu\.be\/|\/embed\/|\/shorts\/|\/live\/)([a-zA-Z0-9_-]{11})/);
    const listMatch = url.match(/[?&]list=([a-zA-Z0-9_-]+)/);
    videoId = videoMatch ? videoMatch[1] : null;
    playlistId = listMatch ? listMatch[1] : null;
  }

  let embedUrl: string | null = null;
  if (videoId) {
    const params = new URLSearchParams({ rel: "0", modestbranding: "1" });
    if (playlistId) params.set("list", playlistId);
    if (autoplay) params.set("autoplay", "1");
    embedUrl = `https://www.youtube-nocookie.com/embed/${videoId}?${params.toString()}`;
  } else if (playlistId) {
    const params = new URLSearchParams({ list: playlistId, rel: "0", modestbranding: "1" });
    if (autoplay) params.set("autoplay", "1");
    embedUrl = `https://www.youtube-nocookie.com/embed/videoseries?${params.toString()}`;
  }

  const thumbnailUrl = videoId ? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg` : null;

  return {
    videoId,
    playlistId,
    embedUrl,
    thumbnailUrl,
    openUrl: url,
  };
}
