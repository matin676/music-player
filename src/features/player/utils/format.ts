export function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

/**
 * Formats seconds as m:ss or h:mm:ss with defensive NaN/Infinity handling.
 */
export function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const totalSeconds = Math.floor(seconds);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;

  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  return `${minutes}:${String(secs).padStart(2, "0")}`;
}

/**
 * Human-readable duration description for ARIA valuetext.
 */
export function formatTimeAccessible(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0 seconds";
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  if (mins === 0) return `${secs} ${secs === 1 ? "second" : "seconds"}`;
  return `${mins} ${mins === 1 ? "minute" : "minutes"} ${secs} ${secs === 1 ? "second" : "seconds"}`;
}

export function resolveBaseUrl(): string {
  const base = import.meta.env.BASE_URL || "/";
  return base.endsWith("/") ? base : `${base}/`;
}

export function resolveTrackAudioUrl(src: string): string {
  if (!src) return "";
  if (/^(https?:|blob:|data:|\/)/i.test(src)) return src;
  return `${resolveBaseUrl()}music/${src}.mp3`;
}

export function resolveTrackImageUrl(img?: string): string {
  if (!img) return "";
  if (/^(https?:|blob:|data:|\/)/i.test(img)) return img;
  return `${resolveBaseUrl()}images/${img}.webp`;
}

export function getTrackDisplayName(name?: string): string {
  const trimmed = name?.trim();
  return trimmed && trimmed.length > 0 ? trimmed : "Untitled Track";
}

export function getTrackDisplayArtist(artist?: string): string {
  const trimmed = artist?.trim();
  return trimmed && trimmed.length > 0 ? trimmed : "Unknown Artist";
}
