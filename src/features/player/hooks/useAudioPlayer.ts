import { useCallback, useEffect, useRef } from "react";
import { audioEngine } from "../services/audioEngine";
import { usePlayerStore } from "../store/usePlayerStore";
import { AudioErrorInfo } from "../../../types";

export function useAudioPlayer() {
  const currentTrack = usePlayerStore(
    (state) => state.tracks[state.currentTrackIndex] ?? null
  );
  const isPlaying = usePlayerStore((state) => state.isPlaying);
  const volume = usePlayerStore((state) => state.volume);
  const isMuted = usePlayerStore((state) => state.isMuted);
  const repeatMode = usePlayerStore((state) => state.repeatMode);

  const restoredFirstTrackRef = useRef(false);
  const loadedTrackIdRef = useRef<string | null>(null);
  const autoSkipTimerRef = useRef<number | null>(null);

  const clearAutoSkipTimer = useCallback(() => {
    if (autoSkipTimerRef.current !== null) {
      window.clearTimeout(autoSkipTimerRef.current);
      autoSkipTimerRef.current = null;
    }
  }, []);

  // Initialize shared audio engine & callbacks on mount, dispose cleanly on unmount
  useEffect(() => {
    audioEngine.init();

    audioEngine.setCallbacks({
      onStatusChange: (status) => {
        usePlayerStore.getState().setStatus(status);
      },
      onDurationChange: (duration, isSeekable) => {
        usePlayerStore.getState().setMediaMetadata(duration, isSeekable);
      },
      onEnded: () => {
        const store = usePlayerStore.getState();
        if (store.repeatMode === "repeat_one") {
          audioEngine.seek(0);
          void audioEngine.play();
        } else {
          store.nextTrack();
        }
      },
      onAutoplayBlocked: () => {
        const store = usePlayerStore.getState();
        store.setAutoplayBlocked(true);
        store.addToast({
          type: "info",
          title: "Playback paused by browser",
          description: "Tap Play to resume audio with sound.",
          actionLabel: "Play",
          onAction: () => {
            usePlayerStore.getState().setPlaying(true);
          },
          durationMs: 6000,
        });
      },
      onError: (err: AudioErrorInfo) => {
        const store = usePlayerStore.getState();
        store.setError(err);

        const canAutoSkip =
          store.autoSkipOnError &&
          store.tracks.length > 1 &&
          store.consecutiveErrors < store.tracks.length;

        store.addToast({
          type: "error",
          title: "Playback error",
          description: canAutoSkip
            ? `${err.message} Skipping to next track...`
            : err.message,
          actionLabel: err.recoverable ? "Retry" : "Next track",
          onAction: () => {
            clearAutoSkipTimer();
            if (err.recoverable) {
              usePlayerStore.getState().setError(null);
              usePlayerStore.getState().setPlaying(true);
              audioEngine.retry();
            } else {
              usePlayerStore.getState().nextTrack({ fromError: true });
            }
          },
          secondaryActionLabel: err.recoverable ? "Skip" : undefined,
          onSecondaryAction: err.recoverable
            ? () => {
                clearAutoSkipTimer();
                usePlayerStore.getState().nextTrack({ fromError: true });
              }
            : undefined,
          durationMs: 7000,
        });

        if (canAutoSkip) {
          clearAutoSkipTimer();
          autoSkipTimerRef.current = window.setTimeout(() => {
            usePlayerStore.getState().nextTrack({ fromError: true });
          }, 1500);
        }
      },
      onCheckpoint: (trackId, time) => {
        usePlayerStore.getState().saveCheckpoint(trackId, time);
      },
    });

    // Wire Media Session API controls
    if (typeof navigator !== "undefined" && "mediaSession" in navigator) {
      const ms = navigator.mediaSession;
      const safeSetHandler = (
        action: MediaSessionAction,
        handler: MediaSessionActionHandler | null
      ) => {
        try {
          ms.setActionHandler(action, handler);
        } catch {
          // Ignore unsupported actions
        }
      };

      safeSetHandler("play", () => usePlayerStore.getState().setPlaying(true));
      safeSetHandler("pause", () => usePlayerStore.getState().setPlaying(false));
      safeSetHandler("previoustrack", () => usePlayerStore.getState().prevTrack());
      safeSetHandler("nexttrack", () => usePlayerStore.getState().nextTrack());
      safeSetHandler("seekto", (details) => {
        if (typeof details.seekTime === "number") {
          audioEngine.seek(details.seekTime);
        }
      });
      safeSetHandler("seekbackward", (details) => {
        const offset = details.seekOffset ?? 10;
        audioEngine.seek(audioEngine.getCurrentTime() - offset);
      });
      safeSetHandler("seekforward", (details) => {
        const offset = details.seekOffset ?? 10;
        audioEngine.seek(audioEngine.getCurrentTime() + offset);
      });
    }

    return () => {
      clearAutoSkipTimer();
      audioEngine.destroy();
    };
  }, [clearAutoSkipTimer]);

  // Sync volume & mute smoothly through GainNode
  useEffect(() => {
    audioEngine.setVolume(volume);
  }, [volume]);

  useEffect(() => {
    audioEngine.setMuted(isMuted);
  }, [isMuted]);

  // Load track on track change (restoring persisted timestamp safely on initial session load)
  useEffect(() => {
    if (!currentTrack) return;

    const isSameTrack = loadedTrackIdRef.current === currentTrack.id;
    if (isSameTrack) return;

    clearAutoSkipTimer();
    loadedTrackIdRef.current = currentTrack.id;

    const store = usePlayerStore.getState();
    const isInitialRestore = !restoredFirstTrackRef.current;
    restoredFirstTrackRef.current = true;

    const startTime =
      isInitialRestore && store.lastTrackId === currentTrack.id
        ? store.lastTimestamp
        : 0;

    void audioEngine.loadTrack(currentTrack, {
      autoPlay: isInitialRestore ? false : store.isPlaying,
      startTime,
    });
  }, [currentTrack, clearAutoSkipTimer]);

  // Sync play/pause transitions
  useEffect(() => {
    if (!currentTrack) return;
    if (isPlaying) {
      void audioEngine.play();
    } else {
      audioEngine.pause();
    }
  }, [isPlaying, currentTrack]);

  // Ensure repeat_one doesn't rely on stale closure
  useEffect(() => {
    void repeatMode;
  }, [repeatMode]);

  const seek = useCallback((time: number) => {
    return audioEngine.seek(time);
  }, []);

  const retry = useCallback(() => {
    usePlayerStore.getState().setError(null);
    usePlayerStore.getState().setPlaying(true);
    audioEngine.retry();
  }, []);

  return { seek, retry };
}
