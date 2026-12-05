import React from "react";
import { Heart, Pause, Play } from "lucide-react";
import { motion } from "framer-motion";
import { ArtworkImage } from "../../../components/ui/ArtworkImage";
import { cn } from "../utils/cn";
import { getTrackDisplayArtist, getTrackDisplayName } from "../utils/format";

export interface TrackRowProps {
  id: string;
  index: number;
  name: string;
  artist: string;
  img?: string;
  isActive: boolean;
  isPlaying: boolean;
  isLiked: boolean;
  onSelect: (id: string) => void;
  onToggleLike: (id: string) => void;
}

export const TrackRow = React.memo(function TrackRow({
  id,
  index,
  name,
  artist,
  img,
  isActive,
  isPlaying,
  isLiked,
  onSelect,
  onToggleLike,
}: TrackRowProps) {
  const displayName = getTrackDisplayName(name);
  const displayArtist = getTrackDisplayArtist(artist);
  const isTrackPlaying = isActive && isPlaying;

  return (
    <div
      role="listitem"
      data-active={isActive}
      className={cn(
        "group flex items-center gap-2 px-2.5 py-1.5 rounded-2xl h-[64px] transition-colors duration-150 border",
        isActive
          ? "bg-white/12 border-white/15 shadow-lg shadow-black/25"
          : "bg-transparent border-transparent hover:bg-white/[0.06]"
      )}
    >
      <button
        type="button"
        onClick={() => onSelect(id)}
        aria-label={`${isTrackPlaying ? "Pause" : "Play"} ${displayName} by ${displayArtist}`}
        aria-current={isActive ? "true" : undefined}
        className="flex-1 min-w-0 flex items-center gap-3 min-h-[44px] text-left rounded-xl px-1 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-400"
      >
        {/* Index or Playing Equalizer */}
        <div className="w-6 shrink-0 flex items-center justify-center text-xs font-medium tabular-nums">
          {isTrackPlaying ? (
            <div className="flex gap-0.5 items-end h-3.5" aria-hidden="true">
              <span className="w-0.5 bg-pink-400 rounded-full animate-music-bar-1 h-2" />
              <span className="w-0.5 bg-pink-400 rounded-full animate-music-bar-2 h-3.5" />
              <span className="w-0.5 bg-pink-400 rounded-full animate-music-bar-3 h-1.5" />
            </div>
          ) : (
            <span
              className={cn(
                "group-hover:hidden",
                isActive ? "text-pink-400 font-semibold" : "text-neutral-500"
              )}
            >
              {String(index + 1).padStart(2, "0")}
            </span>
          )}
          {!isTrackPlaying && (
            <span className="hidden group-hover:inline-flex text-white">
              {isActive ? (
                <Pause className="w-3.5 h-3.5 fill-current text-pink-400" />
              ) : (
                <Play className="w-3.5 h-3.5 fill-current" />
              )}
            </span>
          )}
        </div>

        {/* Cover Thumbnail */}
        <ArtworkImage
          img={img}
          alt={`${displayName} cover`}
          className="w-11 h-11 rounded-xl shrink-0 border border-white/10"
        />

        {/* Metadata */}
        <div className="min-w-0 flex-1">
          <p
            className={cn(
              "text-sm font-semibold truncate leading-tight",
              isActive ? "text-pink-400" : "text-white"
            )}
          >
            {displayName}
          </p>
          <p className="text-xs text-neutral-400 truncate mt-0.5 group-hover:text-neutral-300">
            {displayArtist}
          </p>
        </div>
      </button>

      {/* Like / Save Button */}
      <motion.button
        type="button"
        whileTap={{ scale: 0.84 }}
        onClick={() => onToggleLike(id)}
        aria-label={isLiked ? `Remove ${displayName} from favorites` : `Save ${displayName} to favorites`}
        aria-pressed={isLiked}
        className={cn(
          "h-11 w-11 min-h-[44px] min-w-[44px] shrink-0 flex items-center justify-center rounded-full transition-colors cursor-pointer",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-400",
          isLiked
            ? "text-pink-400 hover:bg-pink-500/15"
            : "text-neutral-500 hover:text-white hover:bg-white/10 sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100"
        )}
      >
        <Heart className={cn("w-4 h-4", isLiked && "fill-current")} />
      </motion.button>
    </div>
  );
});
