export interface Track {
  id: string;
  name: string;
  artist: string;
  img?: string;
  src: string;
  album?: string;
  durationHint?: number;
}

export type RepeatMode = "shuffle" | "repeat" | "repeat_one";

export type PlaybackStatus =
  | "idle"
  | "loading"
  | "playing"
  | "paused"
  | "buffering"
  | "error";

export type AudioErrorCode =
  | "AUTOPLAY_BLOCKED"
  | "MEDIA_ERR_ABORTED"
  | "MEDIA_ERR_NETWORK"
  | "MEDIA_ERR_DECODE"
  | "MEDIA_ERR_SRC_NOT_SUPPORTED"
  | "STALLED"
  | "UNKNOWN";

export interface AudioErrorInfo {
  code: AudioErrorCode;
  message: string;
  trackId: string;
  recoverable: boolean;
}

export interface PlayerPreferences {
  version: number;
  volume: number;
  isMuted: boolean;
  repeatMode: RepeatMode;
  likedTrackIds: string[];
  lastTrackId: string | null;
  lastTimestamp: number;
  autoSkipOnError: boolean;
}

export interface ToastItem {
  id: string;
  type: "info" | "warning" | "error" | "success";
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  secondaryActionLabel?: string;
  onSecondaryAction?: () => void;
  durationMs?: number;
}
