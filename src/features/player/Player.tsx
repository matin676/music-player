import { Suspense, lazy, useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, Disc3, Keyboard, RotateCcw } from "lucide-react";
import { fetchTracks } from "../../api/tracks";
import { Button } from "../../components/ui/Button";
import ToastContainer from "../../components/ui/ToastContainer";
import { MiniPlayerBar } from "./components/MiniPlayerBar";
import { NowPlayingStage } from "./components/NowPlayingStage";
import { QueueSidebar } from "./components/QueueSidebar";
import { useAudioPlayer } from "./hooks/useAudioPlayer";
import { usePlayerStore } from "./store/usePlayerStore";

const FullPlayerSheet = lazy(() => import("./components/FullPlayerSheet"));
const ShortcutsModal = lazy(() => import("./components/ShortcutsModal"));

export default function Player() {
  const {
    data: tracks,
    isLoading,
    isError,
    error: queryError,
    refetch,
  } = useQuery({
    queryKey: ["tracks"],
    queryFn: ({ signal }) => fetchTracks(signal),
  });

  const setTracks = usePlayerStore((state) => state.setTracks);
  const isFullPlayerOpen = usePlayerStore((state) => state.isFullPlayerOpen);
  const isShortcutsOpen = usePlayerStore((state) => state.isShortcutsOpen);
  const setShortcutsOpen = usePlayerStore((state) => state.setShortcutsOpen);

  // Defer loading secondary modal chunks until first opened, then keep mounted for exit animations
  const [hasMountedFullSheet, setHasMountedFullSheet] = useState(false);
  const [hasMountedShortcuts, setHasMountedShortcuts] = useState(false);

  useEffect(() => {
    if (isFullPlayerOpen && !hasMountedFullSheet) {
      setHasMountedFullSheet(true);
    }
  }, [isFullPlayerOpen, hasMountedFullSheet]);

  useEffect(() => {
    if (isShortcutsOpen && !hasMountedShortcuts) {
      setHasMountedShortcuts(true);
    }
  }, [isShortcutsOpen, hasMountedShortcuts]);

  useEffect(() => {
    if (tracks) {
      setTracks(tracks);
    }
  }, [tracks, setTracks]);

  const { seek, retry } = useAudioPlayer();

  if (isError) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
        <div className="max-w-sm w-full rounded-3xl bg-neutral-900/90 border border-white/10 p-6 space-y-4 shadow-2xl">
          <div className="w-12 h-12 rounded-2xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center mx-auto text-rose-400">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white">
              Could not load playlist
            </h2>
            <p className="text-sm text-neutral-400 mt-1">
              {queryError instanceof Error
                ? queryError.message
                : "Something went wrong while fetching tracks."}
            </p>
          </div>
          <Button variant="primary" size="md" onClick={() => void refetch()}>
            <RotateCcw className="w-4 h-4" />
            Try again
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col min-h-0">
      <ToastContainer />

      {/* Top App Bar */}
      <header className="flex items-center justify-between px-4 sm:px-6 py-3 border-b border-white/8 shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-2xl bg-linear-to-br from-pink-500 to-indigo-500 flex items-center justify-center shadow-lg shadow-pink-500/20">
            <Disc3 className="w-5 h-5 text-white" aria-hidden="true" />
          </div>
          <div>
            <span className="text-sm sm:text-base font-bold tracking-tight text-white block leading-none">
              Antigravity Audio
            </span>
            <span className="text-[11px] text-neutral-400 hidden sm:block mt-0.5">
              High-contrast media studio
            </span>
          </div>
        </div>

        <Button
          variant="ghost"
          size="sm"
          onClick={() => setShortcutsOpen(true)}
          aria-label="Open keyboard shortcuts"
          className="hidden sm:inline-flex text-neutral-300 border border-white/10"
        >
          <Keyboard className="w-4 h-4" />
          <span>Shortcuts</span>
        </Button>
      </header>

      {/* Main Content Grid */}
      <main className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-[1fr_390px] xl:grid-cols-[1fr_420px] gap-4 p-3 sm:p-5 lg:p-6 max-w-7xl w-full mx-auto">
        {/* Desktop Now Playing Centerpiece */}
        <section
          aria-label="Now playing"
          className="hidden lg:flex flex-col items-center justify-center rounded-3xl bg-white/[0.025] border border-white/8 p-8 min-h-0"
        >
          {isLoading ? (
            <div className="flex flex-col items-center gap-6 w-full max-w-sm" aria-busy="true">
              <div className="w-72 h-72 rounded-3xl bg-white/10 animate-pulse" />
              <div className="w-full space-y-2.5 px-2">
                <div className="h-6 w-2/3 rounded-lg bg-white/10 animate-pulse" />
                <div className="h-4 w-1/2 rounded-lg bg-white/5 animate-pulse" />
              </div>
              <div className="h-7 w-full max-w-xs rounded-lg bg-white/5 animate-pulse" />
            </div>
          ) : (
            <NowPlayingStage onRetry={retry} />
          )}
        </section>

        {/* Queue & Library Panel (Full height on mobile above mini-player; right sidebar on desktop) */}
        <div className="min-h-0 h-full pb-[84px] lg:pb-0">
          <QueueSidebar isLoading={isLoading} />
        </div>
      </main>

      {/* Responsive Bottom Bar (Mobile Mini-Player + Desktop Docked Bar) */}
      <MiniPlayerBar onSeek={seek} />

      {/* Lazy-Loaded Mobile Full-Screen Player Sheet */}
      {hasMountedFullSheet && (
        <Suspense fallback={null}>
          <FullPlayerSheet onSeek={seek} onRetry={retry} />
        </Suspense>
      )}

      {/* Lazy-Loaded Keyboard Shortcuts Modal */}
      {hasMountedShortcuts && (
        <Suspense fallback={null}>
          <ShortcutsModal />
        </Suspense>
      )}
    </div>
  );
}
