import { create } from "zustand";
import {
  AudioErrorInfo,
  PlaybackStatus,
  RepeatMode,
  ToastItem,
  Track,
} from "../../../types";
import { clamp } from "../utils/format";
import {
  loadPlayerPreferences,
  savePlayerPreferences,
} from "../utils/storage";

export type SidebarTab = "queue" | "favorites";

export interface PlayerStore {
  // Library & queue
  tracks: Track[];
  currentTrackIndex: number;
  searchQuery: string;
  activeTab: SidebarTab;

  // Discrete playback state (high-frequency currentTime lives outside React)
  isPlaying: boolean;
  status: PlaybackStatus;
  duration: number;
  isSeekable: boolean;
  error: AudioErrorInfo | null;
  autoplayBlocked: boolean;
  consecutiveErrors: number;

  // Persisted user preferences
  volume: number;
  isMuted: boolean;
  repeatMode: RepeatMode;
  likedTrackIds: string[];
  lastTrackId: string | null;
  lastTimestamp: number;
  autoSkipOnError: boolean;
  hasRestoredSession: boolean;

  // Responsive / modal UI state
  isFullPlayerOpen: boolean;
  isShortcutsOpen: boolean;
  toasts: ToastItem[];

  // Actions
  setTracks: (newTracks: Track[]) => void;
  selectTrackByIndex: (index: number, autoPlay?: boolean) => void;
  selectTrackById: (id: string, autoPlay?: boolean) => void;
  setPlaying: (isPlaying: boolean) => void;
  togglePlayPause: () => void;
  setStatus: (status: PlaybackStatus) => void;
  setMediaMetadata: (duration: number, isSeekable: boolean) => void;
  setError: (error: AudioErrorInfo | null) => void;
  setAutoplayBlocked: (blocked: boolean) => void;
  setRepeatMode: (mode: RepeatMode) => void;
  cycleRepeatMode: () => void;
  setVolume: (volume: number) => void;
  toggleMute: () => void;
  toggleLikeTrack: (trackId: string) => void;
  setAutoSkipOnError: (enabled: boolean) => void;
  saveCheckpoint: (trackId: string, time: number) => void;
  nextTrack: (options?: { fromError?: boolean }) => void;
  prevTrack: () => void;
  setSearchQuery: (query: string) => void;
  setActiveTab: (tab: SidebarTab) => void;
  setFullPlayerOpen: (open: boolean) => void;
  setShortcutsOpen: (open: boolean) => void;
  addToast: (toast: Omit<ToastItem, "id">) => string;
  dismissToast: (id: string) => void;
}

const initialPrefs = loadPlayerPreferences();

function persistFromState(state: PlayerStore): void {
  savePlayerPreferences({
    version: 1,
    volume: state.volume,
    isMuted: state.isMuted,
    repeatMode: state.repeatMode,
    likedTrackIds: state.likedTrackIds,
    lastTrackId: state.lastTrackId,
    lastTimestamp: state.lastTimestamp,
    autoSkipOnError: state.autoSkipOnError,
  });
}

export const usePlayerStore = create<PlayerStore>((set, get) => ({
  tracks: [],
  currentTrackIndex: 0,
  searchQuery: "",
  activeTab: "queue",

  isPlaying: false,
  status: "idle",
  duration: 0,
  isSeekable: false,
  error: null,
  autoplayBlocked: false,
  consecutiveErrors: 0,

  volume: initialPrefs.volume,
  isMuted: initialPrefs.isMuted,
  repeatMode: initialPrefs.repeatMode,
  likedTrackIds: initialPrefs.likedTrackIds,
  lastTrackId: initialPrefs.lastTrackId,
  lastTimestamp: initialPrefs.lastTimestamp,
  autoSkipOnError: initialPrefs.autoSkipOnError,
  hasRestoredSession: false,

  isFullPlayerOpen: false,
  isShortcutsOpen: false,
  toasts: [],

  setTracks: (newTracks) => {
    const state = get();
    let restoredIndex = 0;

    if (!state.hasRestoredSession && state.lastTrackId && newTracks.length > 0) {
      const foundIndex = newTracks.findIndex((t) => t.id === state.lastTrackId);
      if (foundIndex >= 0) {
        restoredIndex = foundIndex;
      }
    }

    const activeTrack = newTracks[restoredIndex] ?? null;

    set({
      tracks: newTracks,
      currentTrackIndex: restoredIndex,
      hasRestoredSession: true,
      // Never autoplay unmuted on initial load
      isPlaying: false,
      status: activeTrack ? "paused" : "idle",
      lastTrackId: activeTrack ? activeTrack.id : state.lastTrackId,
    });
  },

  selectTrackByIndex: (index, autoPlay = true) => {
    const state = get();
    if (state.tracks.length === 0) return;
    const safeIndex = clamp(Math.floor(index), 0, state.tracks.length - 1);
    const track = state.tracks[safeIndex];
    if (!track) return;

    set({
      currentTrackIndex: safeIndex,
      isPlaying: autoPlay,
      status: autoPlay ? "loading" : "paused",
      error: null,
      autoplayBlocked: false,
      lastTrackId: track.id,
      lastTimestamp: 0,
    });
    persistFromState(get());
  },

  selectTrackById: (id, autoPlay = true) => {
    const idx = get().tracks.findIndex((t) => t.id === id);
    if (idx >= 0) {
      get().selectTrackByIndex(idx, autoPlay);
    }
  },

  setPlaying: (isPlaying) =>
    set({
      isPlaying,
      autoplayBlocked: isPlaying ? false : get().autoplayBlocked,
      error: isPlaying ? null : get().error,
    }),

  togglePlayPause: () => {
    const state = get();
    if (state.tracks.length === 0) return;
    const nextPlaying = !state.isPlaying;
    set({
      isPlaying: nextPlaying,
      autoplayBlocked: false,
      error: nextPlaying ? null : state.error,
    });
  },

  setStatus: (status) =>
    set((state) => ({
      status,
      consecutiveErrors: status === "playing" ? 0 : state.consecutiveErrors,
    })),

  setMediaMetadata: (duration, isSeekable) =>
    set({
      duration: Number.isFinite(duration) && duration > 0 ? duration : 0,
      isSeekable,
    }),

  setError: (error) =>
    set((state) => ({
      error,
      isPlaying: error ? false : state.isPlaying,
      consecutiveErrors: error ? state.consecutiveErrors + 1 : 0,
    })),

  setAutoplayBlocked: (blocked) =>
    set({
      autoplayBlocked: blocked,
      isPlaying: blocked ? false : get().isPlaying,
    }),

  setRepeatMode: (repeatMode) => {
    set({ repeatMode });
    persistFromState(get());
  },

  cycleRepeatMode: () => {
    const current = get().repeatMode;
    const next: RepeatMode =
      current === "shuffle"
        ? "repeat"
        : current === "repeat"
        ? "repeat_one"
        : "shuffle";
    set({ repeatMode: next });
    persistFromState(get());
  },

  setVolume: (volume) => {
    const safeVolume = clamp(volume, 0, 1);
    set({
      volume: safeVolume,
      isMuted: safeVolume === 0 ? true : false,
    });
    persistFromState(get());
  },

  toggleMute: () => {
    const state = get();
    const nextMuted = !state.isMuted;
    // If unmuting while volume was 0, restore a sensible level
    const nextVolume = !nextMuted && state.volume === 0 ? 0.5 : state.volume;
    set({ isMuted: nextMuted, volume: nextVolume });
    persistFromState(get());
  },

  toggleLikeTrack: (trackId) => {
    const current = get().likedTrackIds;
    const exists = current.includes(trackId);
    const nextLiked = exists
      ? current.filter((id) => id !== trackId)
      : [...current, trackId];
    set({ likedTrackIds: nextLiked });
    persistFromState(get());
  },

  setAutoSkipOnError: (enabled) => {
    set({ autoSkipOnError: enabled });
    persistFromState(get());
  },

  saveCheckpoint: (trackId, time) => {
    const safeTime = Number.isFinite(time) && time >= 0 ? time : 0;
    set({
      lastTrackId: trackId,
      lastTimestamp: safeTime,
    });
    persistFromState(get());
  },

  nextTrack: (options) => {
    const state = get();
    const len = state.tracks.length;
    if (len === 0) return;

    if (options?.fromError && state.consecutiveErrors >= len) {
      return;
    }

    let nextIndex = (state.currentTrackIndex + 1) % len;
    if (state.repeatMode === "shuffle" && len > 1) {
      let randIndex = Math.floor(Math.random() * len);
      while (randIndex === state.currentTrackIndex) {
        randIndex = Math.floor(Math.random() * len);
      }
      nextIndex = randIndex;
    }

    const next = state.tracks[nextIndex];
    set({
      currentTrackIndex: nextIndex,
      isPlaying: true,
      status: "loading",
      error: null,
      autoplayBlocked: false,
      lastTrackId: next?.id ?? null,
      lastTimestamp: 0,
    });
    persistFromState(get());
  },

  prevTrack: () => {
    const state = get();
    const len = state.tracks.length;
    if (len === 0) return;

    const prevIndex =
      state.currentTrackIndex === 0 ? len - 1 : state.currentTrackIndex - 1;
    const prev = state.tracks[prevIndex];

    set({
      currentTrackIndex: prevIndex,
      isPlaying: true,
      status: "loading",
      error: null,
      autoplayBlocked: false,
      lastTrackId: prev?.id ?? null,
      lastTimestamp: 0,
    });
    persistFromState(get());
  },

  setSearchQuery: (searchQuery) => set({ searchQuery }),
  setActiveTab: (activeTab) => set({ activeTab }),
  setFullPlayerOpen: (isFullPlayerOpen) => set({ isFullPlayerOpen }),
  setShortcutsOpen: (isShortcutsOpen) => set({ isShortcutsOpen }),

  addToast: (toast) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    set((state) => ({
      toasts: [...state.toasts.slice(-2), { ...toast, id }],
    }));
    return id;
  },

  dismissToast: (id) => {
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id),
    }));
  },
}));
