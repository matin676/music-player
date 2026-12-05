import React, { useCallback, useRef, useState } from "react";
import { Slider, SliderHandle } from "../../../components/ui/Slider";
import {
  useDiscretePlaybackClock,
  useProgressBarRefs,
} from "../hooks/usePlaybackProgress";
import { usePlayerStore } from "../store/usePlayerStore";
import { formatTime, formatTimeAccessible } from "../utils/format";

export interface ProgressBarProps {
  onSeek: (time: number) => boolean;
  compact?: boolean;
}

export const ProgressBar = React.memo(function ProgressBar({
  onSeek,
  compact = false,
}: ProgressBarProps) {
  const duration = usePlayerStore((state) => state.duration);
  const isSeekable = usePlayerStore((state) => state.isSeekable);
  const { seconds, duration: engineDuration } = useDiscretePlaybackClock();

  const sliderRef = useRef<SliderHandle>(null);
  const isDraggingRef = useRef(false);
  const [dragPreviewTime, setDragPreviewTime] = useState<number | null>(null);

  const effectiveDuration = duration > 0 ? duration : engineDuration;
  const displayedTime = dragPreviewTime !== null ? dragPreviewTime : seconds;

  const handleSnapshot = useCallback(
    (snapshot: {
      progressRatio: number;
      bufferedEnd: number;
      duration: number;
    }) => {
      const bufferedRatio =
        snapshot.duration > 0 ? snapshot.bufferedEnd / snapshot.duration : 0;
      sliderRef.current?.setVisualProgress(snapshot.progressRatio, bufferedRatio);
    },
    []
  );

  useProgressBarRefs({
    isDraggingRef,
    onSnapshot: handleSnapshot,
  });

  const handleValueChange = useCallback(
    (nextVal: number) => {
      setDragPreviewTime(nextVal);
      if (!isDraggingRef.current) {
        onSeek(nextVal);
        setDragPreviewTime(null);
      }
    },
    [onSeek]
  );

  const handleValueCommit = useCallback(
    (nextVal: number) => {
      onSeek(nextVal);
      setDragPreviewTime(null);
    },
    [onSeek]
  );

  const handleDragStart = useCallback(() => {
    isDraggingRef.current = true;
  }, []);

  const handleDragEnd = useCallback(() => {
    isDraggingRef.current = false;
  }, []);

  const disabled = !isSeekable || effectiveDuration <= 0;

  return (
    <div className={compact ? "w-full" : "w-full space-y-1"}>
      <Slider
        ref={sliderRef}
        value={displayedTime}
        min={0}
        max={effectiveDuration > 0 ? effectiveDuration : 100}
        step={0.5}
        disabled={disabled}
        label="Playback progress"
        valueText={`${formatTimeAccessible(displayedTime)} of ${formatTimeAccessible(effectiveDuration)}`}
        formatTooltip={formatTime}
        onValueChange={handleValueChange}
        onValueCommit={handleValueCommit}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      />

      <div className="flex items-center justify-between text-[11px] text-neutral-400 font-medium tabular-nums -mt-2 px-0.5">
        <span>{formatTime(displayedTime)}</span>
        <span>
          {effectiveDuration > 0 ? formatTime(effectiveDuration) : "--:--"}
        </span>
      </div>
    </div>
  );
});
