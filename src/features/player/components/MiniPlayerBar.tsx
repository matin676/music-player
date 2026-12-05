import React, { useEffect, useRef } from "react";
import {
  ChevronUp,
  Heart,
  Loader2,
  Pause,
  Play,
  SkipForward,
} from "lucide-react";
import { motion } from "framer-motion";
import { ArtworkImage } from "../../../components/ui/ArtworkImage";
import { Button } from "../../../components/ui/Button";
import { audioEngine } from "../services/audioEngine";
import { usePlayerStore } from "../store/usePlayerStore";
import { cn } from "../utils/cn";
import { getTrackDisplayArtist, getTrackDisplayName } from "../utils/format";
import { ProgressBar } from "./ProgressBar";
import { TransportControls } from "./TransportControls";
import { VolumeControl } from "./VolumeControl";

export interface MiniPlayerBarProps {
  onSeek: (time: number) => boolean;
}

export const MiniPlayerBar = React.memo(function MiniPlayerBar({
  onSeek,
}: MiniPlayerBarProps) {
  const currentTrack = usePlayerStore(
    (state) => state.tracks[state.currentTrackIndex] ?? null
  );
  const isPlaying = usePlayerStore((state) => state.isPlaying);
  const status = usePlayerStore((state) => state.status);
  const likedTrackIds = usePlayerStore((state) => state.likedTrackIds);
  const togglePlayPause = usePlayerStore((state) => state.togglePlayPause);
  const nextTrack = usePlayerStore((state) => state.nextTrack);
  const toggleLikeTrack = usePlayerStore((state) => state.toggleLikeTrack);
  const setFullPlayerOpen = usePlayerStore((state) => state.setFullPlayerOpen);

  const miniProgressRef = useRef<HTMLDivElement>(null);

  // 60fps thin progress strip on mobile mini-player without React re-renders
  useEffect(() => {
    return audioEngine.subscribeProgress((snapshot) => {
      if (miniProgressRef.current) {
        miniProgressRef.current.style.transform = `scaleX(${snapshot.progressRatio})`;
      }
    });
  }, []);

  if (!currentTrack) return null;

  const displayName = getTrackDisplayName(currentTrack.name);
  const displayArtist = getTrackDisplayArtist(currentTrack.artist);
  const isLiked = likedTrackIds.includes(currentTrack.id);
  const isBuffering =
    isPlaying && (status === "loading" || status === "buffering");

  return (
    <>
      {/* Mobile Mini-Player Bar (< lg) */}
      <div
        role="region"
        aria-label="Mini audio player"
        className="lg:hidden fixed inset-x-3 bottom-3 z-30 rounded-2xl bg-neutral-900/92 backdrop-blur-2xl border border-white/12 shadow-[0_16px_40px_rgba(0,0,0,0.65)] overflow-hidden"
      >
        {/* 60fps Thin Progress Strip */}
        <div className="h-[2.5px] w-full bg-white/10 overflow-hidden" aria-hidden="true">
          <div
            ref={miniProgressRef}
            className="h-full w-full origin-left bg-linear-to-r from-pink-500 via-rose-500 to-amber-400"
            style={{ transform: "scaleX(0)" }}
          />
        </div>

        <div className="flex items-center justify-between gap-2 px-2.5 py-2">
          <button
            type="button"
            onClick={() => setFullPlayerOpen(true)}
            aria-label={`Expand player for ${displayName} by ${displayArtist}`}
            className="flex-1 min-w-0 flex items-center gap-3 min-h-[44px] text-left rounded-xl px-1 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-400"
          >
            <ArtworkImage
              img={currentTrack.img}
              alt={`${displayName} cover`}
              eager
              className="w-11 h-11 rounded-xl shrink-0 border border-white/10"
            />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-white truncate">
                {displayName}
              </p>
              <p className="text-xs text-neutral-400 truncate">
                {displayArtist}
              </p>
            </div>
            <ChevronUp className="w-4 h-4 text-neutral-400 shrink-0 mr-1" aria-hidden="true" />
          </button>

          <div className="flex items-center gap-1 shrink-0">
            <motion.div whileTap={{ scale: 0.9 }}>
              <Button
                variant="primary"
                size="icon"
                onClick={togglePlayPause}
                aria-label={isPlaying ? "Pause" : "Play"}
                className="bg-linear-to-r from-pink-500 to-red-500 text-white"
              >
                {isBuffering ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : isPlaying ? (
                  <Pause className="w-5 h-5 fill-current" />
                ) : (
                  <Play className="w-5 h-5 fill-current translate-x-[1px]" />
                )}
              </Button>
            </motion.div>

            <Button
              variant="icon"
              size="icon"
              onClick={() => nextTrack()}
              aria-label="Next track"
            >
              <SkipForward className="w-5 h-5 fill-current" />
            </Button>
          </div>
        </div>
      </div>

      {/* Desktop Docked Player Bar (>= lg) */}
      <footer
        aria-label="Audio player controls"
        className="hidden lg:grid grid-cols-[minmax(220px,1fr)_minmax(360px,540px)_minmax(220px,1fr)] items-center gap-6 px-6 py-3 bg-neutral-950/85 backdrop-blur-2xl border-t border-white/10 shrink-0"
      >
        {/* Left: Current Track Summary */}
        <div className="flex items-center gap-3 min-w-0">
          <ArtworkImage
            img={currentTrack.img}
            alt={`${displayName} cover`}
            eager
            className="w-13 h-13 rounded-xl shrink-0 border border-white/10 shadow-md"
          />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-white truncate">
              {displayName}
            </p>
            <p className="text-xs text-neutral-400 truncate mt-0.5">
              {displayArtist}
            </p>
          </div>
          <motion.div whileTap={{ scale: 0.85 }}>
            <Button
              variant="icon"
              size="icon"
              onClick={() => toggleLikeTrack(currentTrack.id)}
              aria-label={isLiked ? "Remove from favorites" : "Save to favorites"}
              aria-pressed={isLiked}
              className={cn(isLiked ? "text-pink-400" : "text-neutral-400")}
            >
              <Heart className={cn("w-4 h-4", isLiked && "fill-current")} />
            </Button>
          </motion.div>
        </div>

        {/* Center: Transport & Smooth Progress Scrubber */}
        <div className="flex flex-col items-center w-full max-w-xl mx-auto">
          <TransportControls size="compact" />
          <ProgressBar onSeek={onSeek} compact />
        </div>

        {/* Right: Volume */}
        <div className="flex items-center justify-end gap-2">
          <VolumeControl />
        </div>
      </footer>
    </>
  );
});
