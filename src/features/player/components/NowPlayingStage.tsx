import React, { Suspense, lazy, useCallback, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, Heart, Play, RotateCcw, SkipForward } from "lucide-react";
import { ArtworkImage } from "../../../components/ui/ArtworkImage";
import { Button } from "../../../components/ui/Button";
import { usePlayerStore } from "../store/usePlayerStore";
import { extractAndApplyPalette } from "../utils/colorPalette";
import { getTrackDisplayArtist, getTrackDisplayName } from "../utils/format";
import { cn } from "../utils/cn";

const AudioVisualizer = lazy(() => import("./AudioVisualizer"));

export interface NowPlayingStageProps {
  onRetry?: () => void;
  compact?: boolean;
}

export const NowPlayingStage = React.memo(function NowPlayingStage({
  onRetry,
  compact = false,
}: NowPlayingStageProps) {
  const currentTrack = usePlayerStore(
    (state) => state.tracks[state.currentTrackIndex] ?? null
  );
  const isPlaying = usePlayerStore((state) => state.isPlaying);
  const status = usePlayerStore((state) => state.status);
  const error = usePlayerStore((state) => state.error);
  const autoplayBlocked = usePlayerStore((state) => state.autoplayBlocked);
  const likedTrackIds = usePlayerStore((state) => state.likedTrackIds);
  const toggleLikeTrack = usePlayerStore((state) => state.toggleLikeTrack);
  const togglePlayPause = usePlayerStore((state) => state.togglePlayPause);
  const nextTrack = usePlayerStore((state) => state.nextTrack);
  const setPlaying = usePlayerStore((state) => state.setPlaying);

  const imgRef = useRef<HTMLImageElement>(null);

  const handleImageLoad = useCallback(() => {
    if (imgRef.current && currentTrack) {
      void extractAndApplyPalette(
        imgRef.current,
        currentTrack.img || currentTrack.id
      );
    }
  }, [currentTrack]);

  if (!currentTrack) {
    return null;
  }

  const displayName = getTrackDisplayName(currentTrack.name);
  const displayArtist = getTrackDisplayArtist(currentTrack.artist);
  const isLiked = likedTrackIds.includes(currentTrack.id);

  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center w-full",
        compact ? "gap-5" : "gap-7"
      )}
    >
      {/* Album Artwork Stage */}
      <AnimatePresence mode="wait">
        <motion.div
          key={currentTrack.id}
          initial={{ opacity: 0, scale: 0.92, y: 10 }}
          animate={{ opacity: 1, scale: isPlaying ? 1.02 : 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.94, y: -10 }}
          transition={{ type: "spring", stiffness: 280, damping: 24 }}
          className={cn(
            "relative rounded-3xl overflow-hidden border border-white/15 shadow-[0_24px_60px_-12px_rgba(0,0,0,0.75)] group",
            compact ? "w-60 h-60 sm:w-72 sm:h-72" : "w-64 h-64 xl:w-80 xl:h-80"
          )}
        >
          {/* Ambient glow layer */}
          <div
            aria-hidden="true"
            className="absolute -inset-4 bg-linear-to-tr from-(--primary-glow,#ec4899) to-(--secondary-glow,#6366f1) opacity-35 blur-2xl pointer-events-none transition-opacity duration-500"
          />

          <button
            type="button"
            onClick={togglePlayPause}
            aria-label={isPlaying ? `Pause ${displayName}` : `Play ${displayName}`}
            className="relative z-10 w-full h-full block cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-400"
          >
            <ArtworkImage
              img={currentTrack.img}
              alt={`${displayName} album artwork`}
              eager
              imgRef={imgRef}
              onImageLoad={handleImageLoad}
              className="w-full h-full"
            />

            {/* Subtle hover play/pause affordance */}
            <div className="absolute inset-0 bg-black/25 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center justify-center">
              <span className="px-3.5 py-1.5 rounded-full bg-black/65 backdrop-blur-md border border-white/15 text-xs font-medium text-white">
                {isPlaying ? "Pause" : "Play"}
              </span>
            </div>
          </button>
        </motion.div>
      </AnimatePresence>

      {/* Track Metadata & Favorite Action */}
      <div className="w-full max-w-sm flex items-center justify-between gap-3 px-2">
        <div className="min-w-0 flex-1">
          <AnimatePresence mode="wait">
            <motion.h1
              key={`${currentTrack.id}-title`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
              className="text-xl sm:text-2xl font-bold text-white tracking-tight truncate"
            >
              {displayName}
            </motion.h1>
          </AnimatePresence>
          <AnimatePresence mode="wait">
            <motion.p
              key={`${currentTrack.id}-artist`}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2, delay: 0.04 }}
              className="text-sm sm:text-base text-neutral-300 truncate mt-0.5"
            >
              {displayArtist}
            </motion.p>
          </AnimatePresence>
        </div>

        <motion.div whileTap={{ scale: 0.85 }}>
          <Button
            variant="icon"
            size="icon"
            onClick={() => toggleLikeTrack(currentTrack.id)}
            aria-label={isLiked ? "Remove from favorites" : "Save to favorites"}
            aria-pressed={isLiked}
            className={cn(
              "border border-white/10",
              isLiked
                ? "text-pink-400 bg-pink-500/15 border-pink-500/30"
                : "text-neutral-300 bg-white/5"
            )}
          >
            <Heart className={cn("w-5 h-5", isLiked && "fill-current")} />
          </Button>
        </motion.div>
      </div>

      {/* Inline Status / Recovery Feedback */}
      {error && (
        <div
          role="alert"
          className="w-full max-w-sm rounded-2xl bg-rose-500/10 border border-rose-500/30 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs text-rose-200"
        >
          <div className="flex items-center gap-2 min-w-0">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            <span className="truncate">{error.message}</span>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            {onRetry && (
              <Button
                variant="secondary"
                size="sm"
                onClick={onRetry}
                aria-label="Retry track"
                className="h-8 px-2.5 text-xs"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Retry
              </Button>
            )}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => nextTrack({ fromError: true })}
              aria-label="Skip to next track"
              className="h-8 px-2 text-xs"
            >
              <SkipForward className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>
      )}

      {autoplayBlocked && !error && (
        <div
          role="status"
          className="w-full max-w-sm rounded-2xl bg-amber-500/10 border border-amber-500/30 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs text-amber-100"
        >
          <span>Browser blocked autoplay. Tap play to listen.</span>
          <Button
            variant="primary"
            size="sm"
            onClick={() => setPlaying(true)}
            className="h-8 px-3 text-xs shrink-0"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            Play
          </Button>
        </div>
      )}

      {/* Lazy-loaded lightweight spectrum visualizer */}
      <div className="w-full max-w-xs px-2">
        <Suspense fallback={<div className="h-7 w-full" aria-hidden="true" />}>
          <AudioVisualizer
            isPlaying={isPlaying && status === "playing"}
            className="opacity-85"
          />
        </Suspense>
      </div>
    </div>
  );
});
