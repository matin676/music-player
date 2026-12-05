import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, ListMusic } from "lucide-react";
import { Button } from "../../../components/ui/Button";
import { usePlayerStore } from "../store/usePlayerStore";
import { NowPlayingStage } from "./NowPlayingStage";
import { ProgressBar } from "./ProgressBar";
import { TransportControls } from "./TransportControls";
import { VolumeControl } from "./VolumeControl";

export interface FullPlayerSheetProps {
  onSeek: (time: number) => boolean;
  onRetry: () => void;
}

export default function FullPlayerSheet({
  onSeek,
  onRetry,
}: FullPlayerSheetProps) {
  const isFullPlayerOpen = usePlayerStore((state) => state.isFullPlayerOpen);
  const setFullPlayerOpen = usePlayerStore((state) => state.setFullPlayerOpen);

  return (
    <AnimatePresence>
      {isFullPlayerOpen && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Expanded music player"
          initial={{ y: "100%" }}
          animate={{ y: 0 }}
          exit={{ y: "100%" }}
          transition={{ type: "spring", stiffness: 320, damping: 32 }}
          className="lg:hidden fixed inset-0 z-40 flex flex-col justify-between bg-neutral-950/96 backdrop-blur-3xl px-5 pt-4 pb-8 overflow-y-auto"
          style={{
            background:
              "radial-gradient(circle at 50% 18%, var(--primary-glow, rgba(236,72,153,0.22)) 0%, rgba(10,10,14,0.98) 65%)",
          }}
        >
          {/* Sheet Header */}
          <div className="flex items-center justify-between">
            <Button
              variant="icon"
              size="icon"
              onClick={() => setFullPlayerOpen(false)}
              aria-label="Collapse full player"
            >
              <ChevronDown className="w-6 h-6" />
            </Button>

            <span className="text-xs font-semibold uppercase tracking-widest text-neutral-400">
              Now Playing
            </span>

            <Button
              variant="icon"
              size="icon"
              onClick={() => setFullPlayerOpen(false)}
              aria-label="View queue"
            >
              <ListMusic className="w-5 h-5" />
            </Button>
          </div>

          {/* Center Artwork & Metadata */}
          <div className="my-auto py-4">
            <NowPlayingStage compact onRetry={onRetry} />
          </div>

          {/* Bottom Controls */}
          <div className="w-full max-w-sm mx-auto space-y-4">
            <ProgressBar onSeek={onSeek} />
            <TransportControls size="full" />
            <div className="flex justify-center pt-1">
              <VolumeControl showPercentage />
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
