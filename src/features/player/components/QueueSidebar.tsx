import React, { useCallback, useMemo } from "react";
import { Heart, Keyboard, ListMusic, Search, X } from "lucide-react";
import { usePlayerStore } from "../store/usePlayerStore";
import { VirtualizedPlaylist } from "./VirtualizedPlaylist";
import { cn } from "../utils/cn";
import { Button } from "../../../components/ui/Button";

export interface QueueSidebarProps {
  isLoading?: boolean;
  className?: string;
}

export const QueueSidebar = React.memo(function QueueSidebar({
  isLoading = false,
  className,
}: QueueSidebarProps) {
  const tracks = usePlayerStore((state) => state.tracks);
  const currentTrackIndex = usePlayerStore((state) => state.currentTrackIndex);
  const isPlaying = usePlayerStore((state) => state.isPlaying);
  const likedTrackIds = usePlayerStore((state) => state.likedTrackIds);
  const searchQuery = usePlayerStore((state) => state.searchQuery);
  const activeTab = usePlayerStore((state) => state.activeTab);
  const autoSkipOnError = usePlayerStore((state) => state.autoSkipOnError);

  const selectTrackById = usePlayerStore((state) => state.selectTrackById);
  const togglePlayPause = usePlayerStore((state) => state.togglePlayPause);
  const toggleLikeTrack = usePlayerStore((state) => state.toggleLikeTrack);
  const setSearchQuery = usePlayerStore((state) => state.setSearchQuery);
  const setActiveTab = usePlayerStore((state) => state.setActiveTab);
  const setAutoSkipOnError = usePlayerStore((state) => state.setAutoSkipOnError);
  const setShortcutsOpen = usePlayerStore((state) => state.setShortcutsOpen);

  const activeTrackId = tracks[currentTrackIndex]?.id ?? null;

  const likedSet = useMemo(() => new Set(likedTrackIds), [likedTrackIds]);

  const filteredTracks = useMemo(() => {
    const base =
      activeTab === "favorites"
        ? tracks.filter((t) => likedSet.has(t.id))
        : tracks;

    const query = searchQuery.trim().toLowerCase();
    if (!query) return base;

    return base.filter(
      (t) =>
        t.name.toLowerCase().includes(query) ||
        t.artist.toLowerCase().includes(query)
    );
  }, [tracks, activeTab, likedSet, searchQuery]);

  const handleSelectTrack = useCallback(
    (id: string) => {
      if (id === activeTrackId) {
        togglePlayPause();
      } else {
        selectTrackById(id, true);
      }
    },
    [activeTrackId, togglePlayPause, selectTrackById]
  );

  const handleClearFilter = useCallback(() => {
    if (searchQuery.trim()) {
      setSearchQuery("");
    } else {
      setActiveTab("queue");
    }
  }, [searchQuery, setSearchQuery, setActiveTab]);

  const emptyVariant = searchQuery.trim()
    ? "search"
    : activeTab === "favorites"
    ? "favorites"
    : "library";

  return (
    <aside
      aria-label="Library and playback queue"
      className={cn(
        "flex flex-col h-full bg-neutral-950/60 backdrop-blur-2xl border border-white/10 rounded-3xl overflow-hidden",
        className
      )}
    >
      {/* Header */}
      <div className="p-4 border-b border-white/8 space-y-3 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-pink-500/15 border border-pink-500/25 flex items-center justify-center text-pink-400">
              <ListMusic className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white leading-tight">
                Up Next
              </h2>
              <p className="text-[11px] text-neutral-400 tabular-nums">
                {filteredTracks.length} {filteredTracks.length === 1 ? "track" : "tracks"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setAutoSkipOnError(!autoSkipOnError)}
              aria-pressed={autoSkipOnError}
              title="Automatically skip broken or unplayable tracks"
              className={cn(
                "px-2.5 min-h-[36px] rounded-full text-[11px] font-medium border transition-colors cursor-pointer",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-400",
                autoSkipOnError
                  ? "bg-pink-500/15 border-pink-500/35 text-pink-300"
                  : "bg-white/5 border-white/10 text-neutral-400 hover:text-white"
              )}
            >
              Auto-skip
            </button>
            <Button
              variant="icon"
              size="icon"
              onClick={() => setShortcutsOpen(true)}
              aria-label="Keyboard shortcuts"
              title="Keyboard shortcuts (?)"
              className="hidden sm:inline-flex"
            >
              <Keyboard className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Search Input */}
        <div className="relative">
          <Search
            className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter songs or artists..."
            aria-label="Filter songs or artists"
            className="w-full h-11 pl-10 pr-10 rounded-2xl bg-white/[0.06] border border-white/10 text-sm text-white placeholder:text-neutral-500 focus:outline-none focus:ring-2 focus:ring-pink-400 focus:border-transparent"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              aria-label="Clear search"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 h-9 w-9 flex items-center justify-center rounded-full text-neutral-400 hover:text-white hover:bg-white/10 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Tabs */}
        <div
          role="tablist"
          aria-label="Playlist views"
          className="grid grid-cols-2 gap-1 p-1 rounded-2xl bg-white/[0.05] border border-white/5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "queue"}
            onClick={() => setActiveTab("queue")}
            className={cn(
              "min-h-[38px] rounded-xl text-xs font-semibold transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-400",
              activeTab === "queue"
                ? "bg-white/12 text-white shadow-sm"
                : "text-neutral-400 hover:text-white"
            )}
          >
            All Tracks ({tracks.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "favorites"}
            onClick={() => setActiveTab("favorites")}
            className={cn(
              "min-h-[38px] rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-400",
              activeTab === "favorites"
                ? "bg-white/12 text-white shadow-sm"
                : "text-neutral-400 hover:text-white"
            )}
          >
            <Heart className="w-3.5 h-3.5 text-pink-400" />
            Favorites ({likedTrackIds.length})
          </button>
        </div>
      </div>

      {/* Skeleton or Virtualized Track List */}
      {isLoading ? (
        <div className="flex-1 p-3 space-y-2.5 overflow-hidden" aria-busy="true" aria-label="Loading tracks">
          {Array.from({ length: 7 }).map((_, i) => (
            <div
              key={i}
              className="flex items-center gap-3 p-2 rounded-2xl bg-white/[0.03]"
            >
              <div className="w-11 h-11 rounded-xl bg-white/10 animate-pulse shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="h-3.5 w-2/3 rounded bg-white/10 animate-pulse" />
                <div className="h-3 w-1/2 rounded bg-white/5 animate-pulse" />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <VirtualizedPlaylist
          tracks={filteredTracks}
          activeTrackId={activeTrackId}
          isPlaying={isPlaying}
          likedSet={likedSet}
          emptyVariant={emptyVariant}
          onClearFilter={handleClearFilter}
          onSelectTrack={handleSelectTrack}
          onToggleLike={toggleLikeTrack}
        />
      )}
    </aside>
  );
});
