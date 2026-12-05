import { AnimatePresence, motion } from "framer-motion";
import { Keyboard, X } from "lucide-react";
import { Button } from "../../../components/ui/Button";
import { usePlayerStore } from "../store/usePlayerStore";

const SHORTCUTS = [
  { key: "Space", action: "Play / Pause" },
  { key: "← / →", action: "Seek backward / forward 5s" },
  { key: "↑ / ↓", action: "Volume up / down 5%" },
  { key: "M", action: "Mute / Unmute" },
  { key: "N / P", action: "Next / Previous track" },
  { key: "?", action: "Toggle shortcuts dialog" },
  { key: "Esc", action: "Close open overlay" },
];

export default function ShortcutsModal() {
  const isShortcutsOpen = usePlayerStore((state) => state.isShortcutsOpen);
  const setShortcutsOpen = usePlayerStore((state) => state.setShortcutsOpen);

  return (
    <AnimatePresence>
      {isShortcutsOpen && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Keyboard shortcuts"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => setShortcutsOpen(false)}
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl bg-neutral-900 border border-white/12 shadow-2xl p-5 text-white"
          >
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <div className="flex items-center gap-2.5">
                <Keyboard className="w-5 h-5 text-pink-400" />
                <h2 className="text-base font-bold">Keyboard Shortcuts</h2>
              </div>
              <Button
                variant="icon"
                size="icon"
                onClick={() => setShortcutsOpen(false)}
                aria-label="Close keyboard shortcuts"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>

            <ul className="divide-y divide-white/8 mt-2">
              {SHORTCUTS.map((item) => (
                <li
                  key={item.key}
                  className="flex items-center justify-between py-2.5 text-sm"
                >
                  <span className="text-neutral-300">{item.action}</span>
                  <kbd className="px-2.5 py-1 rounded-lg bg-white/10 border border-white/15 text-xs font-mono font-semibold text-white">
                    {item.key}
                  </kbd>
                </li>
              ))}
            </ul>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
