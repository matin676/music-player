import React from "react";
import {
  Loader2,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
} from "lucide-react";
import { motion } from "framer-motion";
import { Button } from "../../../components/ui/Button";
import { usePlayerStore } from "../store/usePlayerStore";
import { cn } from "../utils/cn";

export interface TransportControlsProps {
  size?: "compact" | "full";
  className?: string;
}

export const TransportControls = React.memo(function TransportControls({
  size = "full",
  className,
}: TransportControlsProps) {
  const isPlaying = usePlayerStore((state) => state.isPlaying);
  const status = usePlayerStore((state) => state.status);
  const repeatMode = usePlayerStore((state) => state.repeatMode);
  const togglePlayPause = usePlayerStore((state) => state.togglePlayPause);
  const prevTrack = usePlayerStore((state) => state.prevTrack);
  const nextTrack = usePlayerStore((state) => state.nextTrack);
  const cycleRepeatMode = usePlayerStore((state) => state.cycleRepeatMode);

  const isBuffering =
    isPlaying && (status === "loading" || status === "buffering");

  const repeatLabel =
    repeatMode === "shuffle"
      ? "Shuffle on"
      : repeatMode === "repeat_one"
      ? "Repeat current track"
      : "Repeat all tracks";

  return (
    <div
      className={cn(
        "flex items-center justify-center",
        size === "compact" ? "gap-2" : "gap-3 sm:gap-5",
        className
      )}
    >
      <Button
        variant="icon"
        size="icon"
        onClick={cycleRepeatMode}
        aria-label={`Playback mode: ${repeatLabel}. Click to cycle.`}
        title={repeatLabel}
        className={cn(
          repeatMode === "shuffle" || repeatMode === "repeat_one"
            ? "text-pink-400"
            : "text-neutral-400"
        )}
      >
        {repeatMode === "shuffle" ? (
          <Shuffle className="w-4 h-4" />
        ) : repeatMode === "repeat_one" ? (
          <Repeat1 className="w-4 h-4" />
        ) : (
          <Repeat className="w-4 h-4" />
        )}
      </Button>

      <Button
        variant="icon"
        size="icon"
        onClick={prevTrack}
        aria-label="Previous track"
        title="Previous track (P)"
      >
        <SkipBack
          className={cn(
            "fill-current",
            size === "compact" ? "w-5 h-5" : "w-6 h-6"
          )}
        />
      </Button>

      <motion.div whileTap={{ scale: 0.92 }} transition={{ type: "spring", stiffness: 500, damping: 28 }}>
        <Button
          variant="primary"
          size={size === "compact" ? "md" : "lg"}
          onClick={togglePlayPause}
          aria-label={isPlaying ? "Pause" : "Play"}
          title={isPlaying ? "Pause (Space)" : "Play (Space)"}
          className={cn(
            "rounded-full bg-linear-to-r from-pink-500 via-rose-500 to-red-500 text-white shadow-lg shadow-pink-500/25 hover:brightness-110",
            size === "compact" ? "h-11 w-11 p-0" : "h-14 w-14 p-0"
          )}
        >
          {isBuffering ? (
            <Loader2 className="w-6 h-6 animate-spin" />
          ) : isPlaying ? (
            <Pause
              className={cn(
                "fill-current",
                size === "compact" ? "w-5 h-5" : "w-6 h-6"
              )}
            />
          ) : (
            <Play
              className={cn(
                "fill-current translate-x-[1px]",
                size === "compact" ? "w-5 h-5" : "w-6 h-6"
              )}
            />
          )}
        </Button>
      </motion.div>

      <Button
        variant="icon"
        size="icon"
        onClick={() => nextTrack()}
        aria-label="Next track"
        title="Next track (N)"
      >
        <SkipForward
          className={cn(
            "fill-current",
            size === "compact" ? "w-5 h-5" : "w-6 h-6"
          )}
        />
      </Button>
    </div>
  );
});
