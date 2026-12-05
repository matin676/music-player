import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Track } from "../../../types";
import { TrackRow } from "./TrackRow";
import { Music2, SearchX } from "lucide-react";
import { Button } from "../../../components/ui/Button";

const ROW_STRIDE_PX = 70; // 64px row + 6px vertical spacing
const OVERSCAN = 5;

export interface VirtualizedPlaylistProps {
  tracks: Track[];
  activeTrackId: string | null;
  isPlaying: boolean;
  likedSet: Set<string>;
  emptyVariant: "search" | "favorites" | "library";
  onClearFilter?: () => void;
  onSelectTrack: (id: string) => void;
  onToggleLike: (id: string) => void;
}

export const VirtualizedPlaylist = React.memo(function VirtualizedPlaylist({
  tracks,
  activeTrackId,
  isPlaying,
  likedSet,
  emptyVariant,
  onClearFilter,
  onSelectTrack,
  onToggleLike,
}: VirtualizedPlaylistProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [viewportHeight, setViewportHeight] = useState(420);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateSize = () => {
      setViewportHeight(el.clientHeight || 420);
    };
    updateSize();

    if (typeof ResizeObserver !== "undefined") {
      const observer = new ResizeObserver(updateSize);
      observer.observe(el);
      return () => observer.disconnect();
    }

    window.addEventListener("resize", updateSize);
    return () => window.removeEventListener("resize", updateSize);
  }, []);

  const handleScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    setScrollTop(e.currentTarget.scrollTop);
  }, []);

  // Keep active track smoothly in view when it changes
  useEffect(() => {
    if (!activeTrackId || !containerRef.current) return;
    const idx = tracks.findIndex((t) => t.id === activeTrackId);
    if (idx < 0) return;

    const container = containerRef.current;
    const itemTop = idx * ROW_STRIDE_PX;
    const itemBottom = itemTop + ROW_STRIDE_PX;
    const viewTop = container.scrollTop;
    const viewBottom = viewTop + container.clientHeight;

    if (itemTop < viewTop || itemBottom > viewBottom) {
      container.scrollTo({
        top: Math.max(0, itemTop - container.clientHeight / 2 + ROW_STRIDE_PX / 2),
        behavior: "smooth",
      });
    }
  }, [activeTrackId, tracks]);

  const { startIndex, visibleTracks, totalHeight, offsetY } = useMemo(() => {
    const total = tracks.length;
    const start = Math.max(0, Math.floor(scrollTop / ROW_STRIDE_PX) - OVERSCAN);
    const visibleCount = Math.ceil(viewportHeight / ROW_STRIDE_PX) + OVERSCAN * 2;
    const end = Math.min(total, start + visibleCount);

    return {
      startIndex: start,
      visibleTracks: tracks.slice(start, end),
      totalHeight: total * ROW_STRIDE_PX,
      offsetY: start * ROW_STRIDE_PX,
    };
  }, [tracks, scrollTop, viewportHeight]);

  if (tracks.length === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center text-center px-6 py-12">
        <div className="w-12 h-12 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center mb-3 text-neutral-400">
          {emptyVariant === "search" ? (
            <SearchX className="w-6 h-6" />
          ) : (
            <Music2 className="w-6 h-6" />
          )}
        </div>
        <p className="text-sm font-semibold text-white">
          {emptyVariant === "search"
            ? "No matching tracks"
            : emptyVariant === "favorites"
            ? "No favorites yet"
            : "Playlist is empty"}
        </p>
        <p className="text-xs text-neutral-400 mt-1 max-w-[220px]">
          {emptyVariant === "search"
            ? "Try a different song title or artist name."
            : emptyVariant === "favorites"
            ? "Tap the heart on any track to save it here."
            : "No tracks are available to play right now."}
        </p>
        {onClearFilter && emptyVariant !== "library" && (
          <Button
            variant="secondary"
            size="sm"
            onClick={onClearFilter}
            className="mt-4"
          >
            {emptyVariant === "search" ? "Clear search" : "Browse all tracks"}
          </Button>
        )}
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      onScroll={handleScroll}
      role="list"
      aria-label="Track queue"
      className="flex-1 overflow-y-auto px-2 py-2 custom-scrollbar relative"
    >
      <div style={{ height: totalHeight, position: "relative" }}>
        <div
          style={{
            transform: `translateY(${offsetY}px)`,
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
          }}
          className="space-y-1.5"
        >
          {visibleTracks.map((track, offset) => {
            const index = startIndex + offset;
            return (
              <TrackRow
                key={track.id}
                id={track.id}
                index={index}
                name={track.name}
                artist={track.artist}
                img={track.img}
                isActive={track.id === activeTrackId}
                isPlaying={isPlaying}
                isLiked={likedSet.has(track.id)}
                onSelect={onSelectTrack}
                onToggleLike={onToggleLike}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
});
