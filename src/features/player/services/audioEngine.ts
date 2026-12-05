import {
  AudioErrorCode,
  AudioErrorInfo,
  PlaybackStatus,
  Track,
} from "../../../types";
import {
  clamp,
  getTrackDisplayArtist,
  getTrackDisplayName,
  resolveTrackAudioUrl,
  resolveTrackImageUrl,
} from "../utils/format";

export interface ProgressSnapshot {
  currentTime: number;
  duration: number;
  bufferedEnd: number;
  isSeekable: boolean;
  progressRatio: number;
}

export interface AudioEngineCallbacks {
  onStatusChange?: (status: PlaybackStatus) => void;
  onDurationChange?: (duration: number, isSeekable: boolean) => void;
  onEnded?: () => void;
  onError?: (error: AudioErrorInfo) => void;
  onAutoplayBlocked?: () => void;
  onCheckpoint?: (trackId: string, time: number) => void;
}

type ProgressListener = (snapshot: ProgressSnapshot) => void;
type SecondListener = (wholeSecond: number, duration: number) => void;

const FADE_IN_SECONDS = 0.05;
const FADE_OUT_MS = 35;
const STALL_TIMEOUT_MS = 10000;
const CHECKPOINT_INTERVAL_MS = 4000;

class AudioEngine {
  private audio: HTMLAudioElement;
  private audioCtx: AudioContext | null = null;
  private sourceNode: MediaElementAudioSourceNode | null = null;
  private gainNode: GainNode | null = null;
  private analyserNode: AnalyserNode | null = null;
  private webAudioDisabled = false;

  private callbacks: AudioEngineCallbacks = {};
  private progressListeners = new Set<ProgressListener>();
  private secondListeners = new Set<SecondListener>();

  private rafId: number | null = null;
  private pauseTimeoutId: number | null = null;
  private stallTimeoutId: number | null = null;
  private loadSequence = 0;

  private currentTrack: Track | null = null;
  private desiredPlaying = false;
  private targetVolume = 0.8;
  private muted = false;
  private pendingStartTime: number | null = null;
  private lastWholeSecond = -1;
  private lastKnownDuration = 0;
  private lastCheckpointAt = 0;
  private isDestroyed = false;

  constructor() {
    this.audio = this.createAudioElement();
    this.isDestroyed = true;
  }

  private createAudioElement(): HTMLAudioElement {
    const el = new Audio();
    el.preload = "metadata";
    el.crossOrigin = "anonymous";
    return el;
  }

  public init(): void {
    if (!this.isDestroyed) return;
    this.isDestroyed = false;
    this.audio = this.createAudioElement();
    this.attachAudioListeners();
    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", this.handleVisibilityChange);
    }
    if (typeof window !== "undefined") {
      window.addEventListener("pagehide", this.handlePageHide);
    }
  }

  public setCallbacks(callbacks: AudioEngineCallbacks): void {
    this.callbacks = callbacks;
  }

  public subscribeProgress(listener: ProgressListener): () => void {
    this.progressListeners.add(listener);
    listener(this.getProgressSnapshot());
    return () => {
      this.progressListeners.delete(listener);
    };
  }

  public subscribeSecond(listener: SecondListener): () => void {
    this.secondListeners.add(listener);
    const whole = Math.floor(this.getCurrentTime());
    listener(whole, this.getDuration());
    return () => {
      this.secondListeners.delete(listener);
    };
  }

  public getAnalyserNode(): AnalyserNode | null {
    return this.analyserNode;
  }

  public getCurrentTime(): number {
    const t = this.audio.currentTime;
    return Number.isFinite(t) && t >= 0 ? t : 0;
  }

  public getDuration(): number {
    const d = this.audio.duration;
    return Number.isFinite(d) && d > 0 ? d : 0;
  }

  public isSeekable(): boolean {
    const duration = this.getDuration();
    if (duration <= 0) return false;
    try {
      return this.audio.seekable.length > 0;
    } catch {
      return duration > 0;
    }
  }

  public getBufferedEnd(): number {
    try {
      const { buffered } = this.audio;
      if (buffered.length === 0) return 0;
      const current = this.getCurrentTime();
      for (let i = 0; i < buffered.length; i += 1) {
        if (current >= buffered.start(i) && current <= buffered.end(i)) {
          return buffered.end(i);
        }
      }
      return buffered.end(buffered.length - 1);
    } catch {
      return 0;
    }
  }

  public getProgressSnapshot(): ProgressSnapshot {
    const currentTime = this.getCurrentTime();
    const duration = this.getDuration();
    const bufferedEnd = this.getBufferedEnd();
    const seekable = this.isSeekable();
    const progressRatio = duration > 0 ? clamp(currentTime / duration, 0, 1) : 0;

    return {
      currentTime,
      duration,
      bufferedEnd,
      isSeekable: seekable,
      progressRatio,
    };
  }

  /**
   * Lazily initializes the single shared AudioContext on first user gesture.
   * Falls back cleanly to native HTMLAudioElement volume if Web Audio fails.
   */
  private ensureAudioGraph(): void {
    if (this.webAudioDisabled || typeof window === "undefined") return;
    if (this.audioCtx) return;

    const AudioContextCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;

    if (!AudioContextCtor) {
      this.webAudioDisabled = true;
      return;
    }

    try {
      const ctx = new AudioContextCtor();
      const source = ctx.createMediaElementSource(this.audio);
      const gain = ctx.createGain();
      const analyser = ctx.createAnalyser();

      analyser.fftSize = 64;
      analyser.smoothingTimeConstant = 0.82;

      const initialGain = this.muted ? 0 : this.targetVolume;
      gain.gain.setValueAtTime(initialGain, ctx.currentTime);

      source.connect(gain);
      gain.connect(analyser);
      analyser.connect(ctx.destination);

      this.audioCtx = ctx;
      this.sourceNode = source;
      this.gainNode = gain;
      this.analyserNode = analyser;
      // Let GainNode own volume attenuation when Web Audio is active
      this.audio.volume = 1;
      this.audio.muted = false;
    } catch {
      this.webAudioDisabled = true;
      this.audioCtx = null;
      this.sourceNode = null;
      this.gainNode = null;
      this.analyserNode = null;
      this.syncNativeVolume();
    }
  }

  private async resumeContextIfNeeded(): Promise<void> {
    this.ensureAudioGraph();
    if (this.audioCtx && this.audioCtx.state === "suspended") {
      try {
        await this.audioCtx.resume();
      } catch {
        // Ignore resume rejection outside gesture
      }
    }
  }

  private suspendContextIfPaused(): void {
    if (this.audioCtx && this.audioCtx.state === "running" && !this.desiredPlaying) {
      this.audioCtx.suspend().catch(() => {});
    }
  }

  private getEffectiveVolume(): number {
    return this.muted ? 0 : clamp(this.targetVolume, 0, 1);
  }

  private syncNativeVolume(): void {
    this.audio.volume = clamp(this.targetVolume, 0, 1);
    this.audio.muted = this.muted;
  }

  private rampGainTo(value: number, durationSec = 0.035): void {
    if (!this.gainNode || !this.audioCtx) {
      this.syncNativeVolume();
      return;
    }

    const now = this.audioCtx.currentTime;
    const clamped = clamp(value, 0, 1);
    try {
      this.gainNode.gain.cancelScheduledValues(now);
      this.gainNode.gain.setValueAtTime(this.gainNode.gain.value, now);
      this.gainNode.gain.linearRampToValueAtTime(clamped, now + durationSec);
    } catch {
      this.gainNode.gain.value = clamped;
    }
  }

  public setVolume(volume: number): void {
    this.targetVolume = clamp(volume, 0, 1);
    if (this.gainNode && this.audioCtx) {
      this.rampGainTo(this.getEffectiveVolume(), 0.03);
    } else {
      this.syncNativeVolume();
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.gainNode && this.audioCtx) {
      this.rampGainTo(this.getEffectiveVolume(), 0.03);
    } else {
      this.syncNativeVolume();
    }
  }

  public async loadTrack(
    track: Track,
    options: { autoPlay?: boolean; startTime?: number } = {}
  ): Promise<void> {
    const { autoPlay = false, startTime = 0 } = options;
    const seq = ++this.loadSequence;

    this.clearTimers();
    this.stopProgressLoop();

    const nextSrc = resolveTrackAudioUrl(track.src);
    const isSameTrack = this.currentTrack?.id === track.id && Boolean(this.audio.src);

    this.currentTrack = track;
    this.updateMediaSession(track);

    if (!nextSrc) {
      this.desiredPlaying = false;
      this.callbacks.onStatusChange?.("error");
      this.callbacks.onError?.({
        code: "MEDIA_ERR_SRC_NOT_SUPPORTED",
        message: "This track has an empty or invalid audio source.",
        trackId: track.id,
        recoverable: false,
      });
      return;
    }

    if (!isSameTrack) {
      // Soft fade-out before switching source if currently playing
      if (!this.audio.paused && this.gainNode && this.audioCtx) {
        this.rampGainTo(0, FADE_OUT_MS / 1000);
        await new Promise((resolve) => window.setTimeout(resolve, FADE_OUT_MS));
        if (seq !== this.loadSequence || this.isDestroyed) return;
      }

      this.audio.pause();
      this.pendingStartTime = Number.isFinite(startTime) && startTime > 0 ? startTime : null;
      this.lastWholeSecond = -1;
      this.lastKnownDuration = 0;

      this.callbacks.onStatusChange?.(autoPlay ? "loading" : "paused");
      this.callbacks.onDurationChange?.(0, false);

      this.audio.src = nextSrc;
      this.audio.load();
      this.emitProgressSnapshot(true);
    } else if (Number.isFinite(startTime) && startTime >= 0) {
      this.seek(startTime);
    }

    if (autoPlay) {
      await this.play();
    } else {
      this.desiredPlaying = false;
      this.suspendContextIfPaused();
    }
  }

  public async play(): Promise<void> {
    if (!this.currentTrack || this.isDestroyed) return;

    this.clearPauseTimer();
    this.desiredPlaying = true;
    await this.resumeContextIfNeeded();

    if (this.gainNode && this.audioCtx) {
      const now = this.audioCtx.currentTime;
      this.gainNode.gain.cancelScheduledValues(now);
      this.gainNode.gain.setValueAtTime(0.0001, now);
    } else {
      this.syncNativeVolume();
    }

    if (this.audio.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) {
      this.callbacks.onStatusChange?.("loading");
    }

    this.startStallWatchdog();

    try {
      await this.audio.play();
      if (!this.desiredPlaying || this.isDestroyed) {
        this.audio.pause();
        return;
      }
      this.clearStallTimer();
      this.rampGainTo(this.getEffectiveVolume(), FADE_IN_SECONDS);
      this.callbacks.onStatusChange?.("playing");
      this.startProgressLoop();
    } catch (err) {
      this.clearStallTimer();
      const errorName = err instanceof DOMException ? err.name : "";

      if (errorName === "AbortError") {
        // Expected when user rapidly switches tracks or pauses mid-load
        return;
      }

      this.desiredPlaying = false;
      this.stopProgressLoop();
      this.suspendContextIfPaused();

      if (errorName === "NotAllowedError") {
        this.callbacks.onStatusChange?.("paused");
        this.callbacks.onAutoplayBlocked?.();
        return;
      }

      this.callbacks.onStatusChange?.("error");
      this.callbacks.onError?.({
        code: "UNKNOWN",
        message: "Unable to start audio playback. Please try again.",
        trackId: this.currentTrack.id,
        recoverable: true,
      });
    }
  }

  public pause(): void {
    this.desiredPlaying = false;
    this.clearTimers();
    this.stopProgressLoop();

    if (this.currentTrack) {
      this.callbacks.onCheckpoint?.(this.currentTrack.id, this.getCurrentTime());
    }

    if (this.audio.paused) {
      this.callbacks.onStatusChange?.("paused");
      this.suspendContextIfPaused();
      return;
    }

    if (this.gainNode && this.audioCtx && this.audioCtx.state === "running") {
      this.rampGainTo(0.0001, FADE_OUT_MS / 1000);
      this.pauseTimeoutId = window.setTimeout(() => {
        if (!this.desiredPlaying && !this.isDestroyed) {
          this.audio.pause();
          this.suspendContextIfPaused();
          this.callbacks.onStatusChange?.("paused");
          this.emitProgressSnapshot(true);
        }
      }, FADE_OUT_MS);
    } else {
      this.audio.pause();
      this.callbacks.onStatusChange?.("paused");
      this.emitProgressSnapshot(true);
    }
  }

  public seek(time: number): boolean {
    const duration = this.getDuration();
    if (!Number.isFinite(time) || duration <= 0 || !this.isSeekable()) {
      return false;
    }

    const target = clamp(time, 0, duration);
    try {
      this.audio.currentTime = target;
      this.emitProgressSnapshot(true);
      if (this.currentTrack) {
        this.callbacks.onCheckpoint?.(this.currentTrack.id, target);
      }
      return true;
    } catch {
      return false;
    }
  }

  public retry(): void {
    if (!this.currentTrack) return;
    const resumeAt = this.getCurrentTime();
    void this.loadTrack(this.currentTrack, { autoPlay: true, startTime: resumeAt });
  }

  private startProgressLoop(): void {
    if (this.rafId !== null) return;
    if (typeof document !== "undefined" && document.hidden) return;
    if (!this.desiredPlaying || this.audio.paused) return;

    const tick = () => {
      this.rafId = null;
      if (this.isDestroyed || !this.desiredPlaying || this.audio.paused) {
        return;
      }
      if (typeof document !== "undefined" && document.hidden) {
        return;
      }

      this.emitProgressSnapshot(false);
      this.maybeEmitCheckpoint();
      this.rafId = window.requestAnimationFrame(tick);
    };

    this.rafId = window.requestAnimationFrame(tick);
  }

  private stopProgressLoop(): void {
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  private emitProgressSnapshot(forceSecondUpdate: boolean): void {
    const snapshot = this.getProgressSnapshot();

    this.progressListeners.forEach((listener) => {
      listener(snapshot);
    });

    const wholeSecond = Math.floor(snapshot.currentTime);
    if (
      forceSecondUpdate ||
      wholeSecond !== this.lastWholeSecond ||
      snapshot.duration !== this.lastKnownDuration
    ) {
      this.lastWholeSecond = wholeSecond;
      this.lastKnownDuration = snapshot.duration;
      this.secondListeners.forEach((listener) => {
        listener(wholeSecond, snapshot.duration);
      });
    }
  }

  private maybeEmitCheckpoint(): void {
    if (!this.currentTrack) return;
    const now = Date.now();
    if (now - this.lastCheckpointAt >= CHECKPOINT_INTERVAL_MS) {
      this.lastCheckpointAt = now;
      this.callbacks.onCheckpoint?.(this.currentTrack.id, this.getCurrentTime());
    }
  }

  private startStallWatchdog(): void {
    this.clearStallTimer();
    this.stallTimeoutId = window.setTimeout(() => {
      if (!this.desiredPlaying || this.isDestroyed || !this.currentTrack) return;
      if (this.audio.readyState < HTMLMediaElement.HAVE_FUTURE_DATA || this.audio.paused) {
        this.callbacks.onStatusChange?.("error");
        this.callbacks.onError?.({
          code: "STALLED",
          message: "Audio stream stalled. Check your connection or try another track.",
          trackId: this.currentTrack.id,
          recoverable: true,
        });
      }
    }, STALL_TIMEOUT_MS);
  }

  private clearStallTimer(): void {
    if (this.stallTimeoutId !== null) {
      window.clearTimeout(this.stallTimeoutId);
      this.stallTimeoutId = null;
    }
  }

  private clearPauseTimer(): void {
    if (this.pauseTimeoutId !== null) {
      window.clearTimeout(this.pauseTimeoutId);
      this.pauseTimeoutId = null;
    }
  }

  private clearTimers(): void {
    this.clearPauseTimer();
    this.clearStallTimer();
  }

  private handleVisibilityChange = (): void => {
    if (document.hidden) {
      this.stopProgressLoop();
      if (!this.desiredPlaying) {
        this.suspendContextIfPaused();
      }
      if (this.currentTrack) {
        this.callbacks.onCheckpoint?.(this.currentTrack.id, this.getCurrentTime());
      }
    } else if (this.desiredPlaying && !this.audio.paused) {
      this.emitProgressSnapshot(true);
      this.startProgressLoop();
    }
  };

  private handlePageHide = (): void => {
    if (this.currentTrack) {
      this.callbacks.onCheckpoint?.(this.currentTrack.id, this.getCurrentTime());
    }
  };

  private handleLoadedMetadata = (): void => {
    const duration = this.getDuration();
    const seekable = this.isSeekable();

    if (this.pendingStartTime !== null && duration > 0 && seekable) {
      const clampedStart = clamp(this.pendingStartTime, 0, Math.max(0, duration - 1));
      this.pendingStartTime = null;
      try {
        this.audio.currentTime = clampedStart;
      } catch {
        // Ignore seek failure before ready
      }
    } else {
      this.pendingStartTime = null;
    }

    this.callbacks.onDurationChange?.(duration, seekable);
    this.emitProgressSnapshot(true);
  };

  private handleDurationChange = (): void => {
    this.callbacks.onDurationChange?.(this.getDuration(), this.isSeekable());
    this.emitProgressSnapshot(true);
  };

  private handlePlaying = (): void => {
    this.clearStallTimer();
    this.callbacks.onStatusChange?.("playing");
    this.startProgressLoop();
  };

  private handleWaiting = (): void => {
    if (!this.desiredPlaying) return;
    this.callbacks.onStatusChange?.("buffering");
    this.startStallWatchdog();
  };

  private handleCanPlay = (): void => {
    this.clearStallTimer();
    if (this.desiredPlaying && !this.audio.paused) {
      this.callbacks.onStatusChange?.("playing");
    } else if (!this.desiredPlaying) {
      this.callbacks.onStatusChange?.("paused");
    }
  };

  private handleTimeUpdate = (): void => {
    // Fallback sync for background tabs where rAF is paused
    if (typeof document !== "undefined" && document.hidden) {
      this.maybeEmitCheckpoint();
      return;
    }
    if (!this.desiredPlaying || this.audio.paused) {
      this.emitProgressSnapshot(true);
    }
  };

  private handleProgress = (): void => {
    this.emitProgressSnapshot(false);
  };

  private handleEnded = (): void => {
    this.clearTimers();
    this.stopProgressLoop();
    this.emitProgressSnapshot(true);
    this.callbacks.onEnded?.();
  };

  private handleAudioError = (): void => {
    this.clearTimers();
    this.stopProgressLoop();
    this.desiredPlaying = false;
    this.suspendContextIfPaused();

    if (!this.currentTrack) return;

    const mediaError = this.audio.error;
    let code: AudioErrorCode = "UNKNOWN";
    let message = "Failed to load this audio track.";
    let recoverable = true;

    if (mediaError) {
      switch (mediaError.code) {
        case MediaError.MEDIA_ERR_ABORTED:
          code = "MEDIA_ERR_ABORTED";
          message = "Audio loading was interrupted.";
          break;
        case MediaError.MEDIA_ERR_NETWORK:
          code = "MEDIA_ERR_NETWORK";
          message = "Network error interrupted audio streaming.";
          break;
        case MediaError.MEDIA_ERR_DECODE:
          code = "MEDIA_ERR_DECODE";
          message = "This audio file could not be decoded.";
          recoverable = false;
          break;
        case MediaError.MEDIA_ERR_SRC_NOT_SUPPORTED:
          code = "MEDIA_ERR_SRC_NOT_SUPPORTED";
          message = "Audio file is unavailable or unsupported.";
          recoverable = false;
          break;
      }
    }

    this.callbacks.onStatusChange?.("error");
    this.callbacks.onError?.({
      code,
      message,
      trackId: this.currentTrack.id,
      recoverable,
    });
  };

  private updateMediaSession(track: Track): void {
    if (typeof navigator === "undefined" || !("mediaSession" in navigator)) return;

    try {
      const imageUrl = resolveTrackImageUrl(track.img);
      navigator.mediaSession.metadata = new MediaMetadata({
        title: getTrackDisplayName(track.name),
        artist: getTrackDisplayArtist(track.artist),
        album: track.album || "Curated Mix",
        artwork: imageUrl
          ? [{ src: imageUrl, sizes: "512x512", type: "image/webp" }]
          : [],
      });
    } catch {
      // Ignore MediaMetadata errors in unsupported browsers
    }
  }

  private attachAudioListeners(): void {
    this.audio.addEventListener("loadedmetadata", this.handleLoadedMetadata);
    this.audio.addEventListener("durationchange", this.handleDurationChange);
    this.audio.addEventListener("playing", this.handlePlaying);
    this.audio.addEventListener("waiting", this.handleWaiting);
    this.audio.addEventListener("stalled", this.handleWaiting);
    this.audio.addEventListener("canplay", this.handleCanPlay);
    this.audio.addEventListener("timeupdate", this.handleTimeUpdate);
    this.audio.addEventListener("progress", this.handleProgress);
    this.audio.addEventListener("ended", this.handleEnded);
    this.audio.addEventListener("error", this.handleAudioError);
  }

  private detachAudioListeners(): void {
    this.audio.removeEventListener("loadedmetadata", this.handleLoadedMetadata);
    this.audio.removeEventListener("durationchange", this.handleDurationChange);
    this.audio.removeEventListener("playing", this.handlePlaying);
    this.audio.removeEventListener("waiting", this.handleWaiting);
    this.audio.removeEventListener("stalled", this.handleWaiting);
    this.audio.removeEventListener("canplay", this.handleCanPlay);
    this.audio.removeEventListener("timeupdate", this.handleTimeUpdate);
    this.audio.removeEventListener("progress", this.handleProgress);
    this.audio.removeEventListener("ended", this.handleEnded);
    this.audio.removeEventListener("error", this.handleAudioError);
  }

  public destroy(): void {
    if (this.isDestroyed) return;
    this.isDestroyed = true;

    this.clearTimers();
    this.stopProgressLoop();
    this.detachAudioListeners();

    if (typeof document !== "undefined") {
      document.removeEventListener("visibilitychange", this.handleVisibilityChange);
    }
    if (typeof window !== "undefined") {
      window.removeEventListener("pagehide", this.handlePageHide);
    }

    this.desiredPlaying = false;
    this.currentTrack = null;
    this.audio.pause();
    this.audio.removeAttribute("src");
    this.audio.load();

    try {
      this.sourceNode?.disconnect();
      this.gainNode?.disconnect();
      this.analyserNode?.disconnect();
      if (this.audioCtx && this.audioCtx.state !== "closed") {
        void this.audioCtx.close();
      }
    } catch {
      // Ignore cleanup errors
    } finally {
      this.audioCtx = null;
      this.sourceNode = null;
      this.gainNode = null;
      this.analyserNode = null;
      this.webAudioDisabled = false;
    }
  }
}

export const audioEngine = new AudioEngine();
