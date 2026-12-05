import { PlayerPreferences, RepeatMode } from "../../../types";
import { clamp } from "./format";

const STORAGE_KEY = "music-player-preferences-v1";
const PREFERENCES_VERSION = 1;

const VALID_REPEAT_MODES: readonly RepeatMode[] = ["shuffle", "repeat", "repeat_one"];

export const DEFAULT_PREFERENCES: PlayerPreferences = {
  version: PREFERENCES_VERSION,
  volume: 0.8,
  isMuted: false,
  repeatMode: "repeat",
  likedTrackIds: [],
  lastTrackId: null,
  lastTimestamp: 0,
  autoSkipOnError: false,
};

function isRepeatMode(value: unknown): value is RepeatMode {
  return typeof value === "string" && VALID_REPEAT_MODES.includes(value as RepeatMode);
}

/**
 * Safely parses and validates persisted preferences from localStorage.
 * Falls back cleanly on corrupt JSON, schema mismatch, or restricted storage.
 */
export function loadPlayerPreferences(): PlayerPreferences {
  if (typeof window === "undefined") return { ...DEFAULT_PREFERENCES };

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PREFERENCES };

    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") {
      return { ...DEFAULT_PREFERENCES };
    }

    const record = parsed as Record<string, unknown>;
    if (record.version !== PREFERENCES_VERSION) {
      return { ...DEFAULT_PREFERENCES };
    }

    const volume =
      typeof record.volume === "number" && Number.isFinite(record.volume)
        ? clamp(record.volume, 0, 1)
        : DEFAULT_PREFERENCES.volume;

    const isMuted = typeof record.isMuted === "boolean" ? record.isMuted : DEFAULT_PREFERENCES.isMuted;

    const repeatMode = isRepeatMode(record.repeatMode)
      ? record.repeatMode
      : DEFAULT_PREFERENCES.repeatMode;

    const likedTrackIds = Array.isArray(record.likedTrackIds)
      ? Array.from(
          new Set(
            record.likedTrackIds.filter((id): id is string => typeof id === "string" && id.length > 0)
          )
        )
      : DEFAULT_PREFERENCES.likedTrackIds;

    const lastTrackId =
      typeof record.lastTrackId === "string" && record.lastTrackId.length > 0
        ? record.lastTrackId
        : null;

    const lastTimestamp =
      typeof record.lastTimestamp === "number" && Number.isFinite(record.lastTimestamp) && record.lastTimestamp >= 0
        ? record.lastTimestamp
        : 0;

    const autoSkipOnError =
      typeof record.autoSkipOnError === "boolean"
        ? record.autoSkipOnError
        : DEFAULT_PREFERENCES.autoSkipOnError;

    return {
      version: PREFERENCES_VERSION,
      volume,
      isMuted,
      repeatMode,
      likedTrackIds,
      lastTrackId,
      lastTimestamp,
      autoSkipOnError,
    };
  } catch {
    return { ...DEFAULT_PREFERENCES };
  }
}

export function savePlayerPreferences(prefs: PlayerPreferences): void {
  if (typeof window === "undefined") return;

  try {
    const sanitized: PlayerPreferences = {
      version: PREFERENCES_VERSION,
      volume: clamp(prefs.volume, 0, 1),
      isMuted: Boolean(prefs.isMuted),
      repeatMode: isRepeatMode(prefs.repeatMode) ? prefs.repeatMode : "repeat",
      likedTrackIds: Array.from(new Set(prefs.likedTrackIds)).slice(0, 500),
      lastTrackId: prefs.lastTrackId,
      lastTimestamp: Number.isFinite(prefs.lastTimestamp) && prefs.lastTimestamp >= 0 ? prefs.lastTimestamp : 0,
      autoSkipOnError: Boolean(prefs.autoSkipOnError),
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(sanitized));
  } catch {
    // Ignore storage quota or private-mode security errors
  }
}
