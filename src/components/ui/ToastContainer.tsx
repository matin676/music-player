import { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, CheckCircle2, Info, AlertTriangle, X } from "lucide-react";
import { usePlayerStore } from "../../features/player/store/usePlayerStore";
import { ToastItem } from "../../types";

function ToastCard({
  toast,
  onDismiss,
}: {
  toast: ToastItem;
  onDismiss: (id: string) => void;
}) {
  useEffect(() => {
    const duration = toast.durationMs ?? 5000;
    if (duration <= 0) return;
    const timer = window.setTimeout(() => {
      onDismiss(toast.id);
    }, duration);
    return () => window.clearTimeout(timer);
  }, [toast.id, toast.durationMs, onDismiss]);

  const Icon =
    toast.type === "error"
      ? AlertCircle
      : toast.type === "warning"
      ? AlertTriangle
      : toast.type === "success"
      ? CheckCircle2
      : Info;

  const iconColor =
    toast.type === "error"
      ? "text-rose-400"
      : toast.type === "warning"
      ? "text-amber-400"
      : toast.type === "success"
      ? "text-emerald-400"
      : "text-sky-400";

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 16, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 8, scale: 0.96 }}
      transition={{ duration: 0.2 }}
      role={toast.type === "error" ? "alert" : "status"}
      className="pointer-events-auto w-full max-w-sm rounded-2xl bg-neutral-900/95 backdrop-blur-xl border border-white/12 shadow-2xl p-3.5 text-white"
    >
      <div className="flex items-start gap-3">
        <Icon className={`w-5 h-5 shrink-0 mt-0.5 ${iconColor}`} />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold leading-snug">{toast.title}</p>
          {toast.description && (
            <p className="text-xs text-neutral-300 mt-0.5 leading-relaxed">
              {toast.description}
            </p>
          )}
          {(toast.actionLabel || toast.secondaryActionLabel) && (
            <div className="flex items-center gap-2 mt-2.5">
              {toast.actionLabel && toast.onAction && (
                <button
                  type="button"
                  onClick={() => {
                    toast.onAction?.();
                    onDismiss(toast.id);
                  }}
                  className="px-3 py-1.5 min-h-[36px] rounded-full bg-white text-neutral-950 text-xs font-semibold hover:bg-neutral-200 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-400"
                >
                  {toast.actionLabel}
                </button>
              )}
              {toast.secondaryActionLabel && toast.onSecondaryAction && (
                <button
                  type="button"
                  onClick={() => {
                    toast.onSecondaryAction?.();
                    onDismiss(toast.id);
                  }}
                  className="px-3 py-1.5 min-h-[36px] rounded-full bg-white/10 text-white text-xs font-medium hover:bg-white/20 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-400"
                >
                  {toast.secondaryActionLabel}
                </button>
              )}
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={() => onDismiss(toast.id)}
          aria-label="Dismiss notification"
          className="h-8 w-8 min-h-[32px] min-w-[32px] flex items-center justify-center rounded-full text-neutral-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-400"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </motion.div>
  );
}

export default function ToastContainer() {
  const toasts = usePlayerStore((state) => state.toasts);
  const dismissToast = usePlayerStore((state) => state.dismissToast);

  return (
    <div
      aria-live="polite"
      className="fixed top-4 right-4 left-4 sm:left-auto z-50 flex flex-col items-end gap-2 pointer-events-none"
    >
      <AnimatePresence initial={false}>
        {toasts.map((toast) => (
          <ToastCard key={toast.id} toast={toast} onDismiss={dismissToast} />
        ))}
      </AnimatePresence>
    </div>
  );
}
