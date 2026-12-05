import { useEffect, useState } from "react";
import { audioEngine, ProgressSnapshot } from "../services/audioEngine";

/**
 * Subscribes only to discrete whole-second ticks (1Hz while playing).
 * Keeps high-frequency frame updates completely decoupled from React renders.
 */
export function useDiscretePlaybackClock(): {
  seconds: number;
  duration: number;
} {
  const [clock, setClock] = useState(() => ({
    seconds: Math.floor(audioEngine.getCurrentTime()),
    duration: audioEngine.getDuration(),
  }));

  useEffect(() => {
    return audioEngine.subscribeSecond((wholeSecond, duration) => {
      setClock((prev) => {
        if (prev.seconds === wholeSecond && prev.duration === duration) {
          return prev;
        }
        return { seconds: wholeSecond, duration };
      });
    });
  }, []);

  return clock;
}

/**
 * Drives DOM progress elements directly at 60fps via refs while playing,
 * avoiding React component re-renders on every animation frame.
 */
export function useProgressBarRefs(options: {
  isDraggingRef: React.MutableRefObject<boolean>;
  onSnapshot?: (snapshot: ProgressSnapshot) => void;
}) {
  const { isDraggingRef, onSnapshot } = options;

  useEffect(() => {
    return audioEngine.subscribeProgress((snapshot) => {
      if (isDraggingRef.current) return;
      onSnapshot?.(snapshot);
    });
  }, [isDraggingRef, onSnapshot]);
}
