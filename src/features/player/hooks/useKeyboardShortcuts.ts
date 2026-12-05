import { useEffect } from "react";
import { audioEngine } from "../services/audioEngine";
import { usePlayerStore } from "../store/usePlayerStore";

const SEEK_STEP_SECONDS = 5;
const VOLUME_STEP = 0.05;

function isTextInputTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;

  const tagName = target.tagName;
  if (tagName === "TEXTAREA" || tagName === "SELECT") return true;

  if (tagName === "INPUT") {
    const input = target as HTMLInputElement;
    // Allow global shortcuts unless inside text-like or range inputs
    return input.type !== "button" && input.type !== "submit" && input.type !== "reset";
  }

  return false;
}

export function useKeyboardShortcuts() {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (isTextInputTarget(e.target)) return;

      // Also ignore Arrow keys when focus is inside a custom slider widget
      const isSliderTarget =
        e.target instanceof HTMLElement &&
        e.target.getAttribute("role") === "slider";

      const store = usePlayerStore.getState();

      switch (e.code) {
        case "Space": {
          // Do not double-trigger native button activation on Space
          if (
            e.target instanceof HTMLButtonElement ||
            e.target instanceof HTMLAnchorElement
          ) {
            return;
          }
          e.preventDefault();
          store.togglePlayPause();
          break;
        }
        case "ArrowLeft": {
          if (isSliderTarget) return;
          e.preventDefault();
          const current = audioEngine.getCurrentTime();
          audioEngine.seek(current - SEEK_STEP_SECONDS);
          break;
        }
        case "ArrowRight": {
          if (isSliderTarget) return;
          e.preventDefault();
          const current = audioEngine.getCurrentTime();
          audioEngine.seek(current + SEEK_STEP_SECONDS);
          break;
        }
        case "ArrowUp": {
          if (isSliderTarget) return;
          e.preventDefault();
          store.setVolume(Math.min(1, store.volume + VOLUME_STEP));
          break;
        }
        case "ArrowDown": {
          if (isSliderTarget) return;
          e.preventDefault();
          store.setVolume(Math.max(0, store.volume - VOLUME_STEP));
          break;
        }
        case "KeyM": {
          e.preventDefault();
          store.toggleMute();
          break;
        }
        case "KeyN": {
          e.preventDefault();
          store.nextTrack();
          break;
        }
        case "KeyP": {
          e.preventDefault();
          store.prevTrack();
          break;
        }
        case "Slash": {
          if (e.shiftKey) {
            e.preventDefault();
            store.setShortcutsOpen(!store.isShortcutsOpen);
          }
          break;
        }
        case "Escape": {
          if (store.isShortcutsOpen) {
            store.setShortcutsOpen(false);
          } else if (store.isFullPlayerOpen) {
            store.setFullPlayerOpen(false);
          }
          break;
        }
        default:
          break;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);
}
