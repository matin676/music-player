# Antigravity Music Player

A production-grade, accessible React + TypeScript music player built with a decoupled Web Audio engine, tactile Framer Motion micro-interactions, responsive mobile/desktop layouts, and performance-focused state management.

## Highlights

- **Decoupled 60fps Audio Engine:** High-frequency playback position and buffered progress run through a `requestAnimationFrame` loop and direct DOM ref updates (`audioEngine.ts`), keeping React state updates isolated to discrete 1Hz clock ticks, track changes, and transport events.
- **Web Audio API Lifecycle:** Manages a single shared `AudioContext` (`MediaElementAudioSourceNode` → `GainNode` → `AnalyserNode` → `destination`) created lazily on user gesture, with smooth linear gain ramps on play/pause/mute/volume changes and automatic context suspension when paused.
- **Autoplay & Error Recovery:** Never autoplays unmuted on initial load; detects browser `NotAllowedError` blocks, network/decode errors, and >10s stream stalls, surfacing non-blocking toast alerts and inline recovery actions (**Retry**, **Skip**, and optional **Auto-skip**).
- **Responsive Mobile-First & Desktop Studio UI:**
  - **Desktop (`>= lg`):** Two-column studio layout featuring a dynamic album-art stage, live spectrum visualizer, searchable queue/favorites sidebar, and docked bottom player bar.
  - **Mobile (`< lg`):** Library/queue view with a persistent mini-player bar (including a 60fps progress strip) and an expandable full-screen player sheet.
- **Accessible & Tactile Controls:** Custom pointer-captured `role="slider"` scrub/volume controls with keyboard stepping and drag tooltips, `>= 44×44px` touch targets, `tabular-nums` timers, `focus-visible` rings, Media Session API integration, and full `prefers-reduced-motion` support.
- **Performance Optimizations:** Virtualized track list (`VirtualizedPlaylist`), `React.memo` track rows, lazy-loaded offscreen artwork with fallback placeholders, cached ColorThief palette extraction, `React.lazy` + `Suspense` route/modal/visualizer code splitting, and safe schema-validated `localStorage` persistence.

## ⌨️ Keyboard Shortcuts

| Key | Action |
| --- | --- |
| `Space` | Play / Pause |
| `←` / `→` | Seek backward / forward 5s |
| `↑` / `↓` | Volume up / down 5% |
| `M` | Mute / Unmute |
| `N` / `P` | Next / Previous track |
| `?` | Toggle shortcuts modal |
| `Esc` | Close open sheet or modal |

> Shortcuts are automatically ignored while typing in search/text inputs or interacting with sliders.

## 🛠 Tech Stack

- **Core:** React 18, TypeScript, Vite
- **State & Data:** Zustand, TanStack Query (React Query) v5
- **Audio & Visuals:** Web Audio API, HTML5 Audio, Media Session API, ColorThief
- **UI & Motion:** Tailwind CSS v4, Framer Motion, Lucide React, React Error Boundary

## 📂 Project Structure

```text
src/
├── api/
│   └── tracks.ts                   # Track loader with deterministic IDs & AbortSignal support
├── components/
│   └── ui/
│       ├── ArtworkImage.tsx        # Lazy-loaded cover art with skeleton & fallback state
│       ├── Button.tsx              # Accessible button primitives (>=44px touch targets)
│       ├── Slider.tsx              # Pointer-captured ARIA slider with imperative 60fps ref API
│       └── ToastContainer.tsx      # Non-blocking recovery & status toast notifications
├── data/
│   └── music-list.ts               # Track catalog metadata
├── features/
│   └── player/
│       ├── Player.tsx              # Main responsive player shell & lazy modal orchestration
│       ├── components/
│       │   ├── AudioVisualizer.tsx # Lazy-loaded AnalyserNode canvas visualizer
│       │   ├── FullPlayerSheet.tsx # Lazy-loaded mobile expandable player modal
│       │   ├── MiniPlayerBar.tsx   # Mobile mini-player & desktop docked player bar
│       │   ├── NowPlayingStage.tsx # Ambient artwork stage, metadata, likes & recovery UI
│       │   ├── ProgressBar.tsx     # 60fps progress slider + 1Hz tabular-nums clock
│       │   ├── QueueSidebar.tsx    # Searchable queue & favorites tabs + loading skeletons
│       │   ├── ShortcutsModal.tsx  # Lazy-loaded keyboard shortcuts reference dialog
│       │   ├── TrackRow.tsx        # Memoized playlist row with active equalizer & like toggle
│       │   ├── TransportControls.tsx # Shuffle/repeat, prev/next & play/pause controls
│       │   ├── VirtualizedPlaylist.tsx # Windowed list virtualizer with empty states
│       │   └── VolumeControl.tsx   # Mute toggle & accessible volume slider
│       ├── hooks/
│       │   ├── useAudioPlayer.ts   # Connects audioEngine, store & Media Session API
│       │   ├── useKeyboardShortcuts.ts # Global keyboard shortcut bindings
│       │   └── usePlaybackProgress.ts  # 60fps DOM progress & 1Hz clock subscriptions
│       ├── services/
│       │   └── audioEngine.ts      # Web Audio graph, gain ramps, stall watchdog & rAF loop
│       ├── store/
│       │   └── usePlayerStore.ts   # Discrete playback, queue, UI & preference state
│       └── utils/
│           ├── cn.ts               # clsx + tailwind-merge helper
│           ├── colorPalette.ts     # Cached ColorThief ambient theme extraction
│           ├── format.ts           # Time formatting, URL resolution & metadata fallbacks
│           └── storage.ts          # Versioned, schema-guarded localStorage persistence
├── layouts/
│   └── MainLayout.tsx              # Dynamic ambient backdrop & MotionConfig reduced-motion wrapper
├── types/
│   └── index.ts                    # Shared TypeScript interfaces
├── App.tsx                         # Lazy-loaded Player shell & keyboard shortcut registration
├── App.css                         # Tailwind v4 theme, equalizer keyframes & reduced-motion rules
└── main.tsx                        # React 18 root, QueryClientProvider & ErrorBoundary
```

## 🚀 Getting Started

1. Clone this repository.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the development server:
   ```bash
   npm run dev
   ```

### Available Scripts

- `npm run dev` — Start the Vite development server.
- `npx tsc --noEmit` — Run strict TypeScript type-checking.
- `npm run build` — Build production chunks into `dist/`.
- `npm run preview` — Preview the production build locally.
- `npm run deploy` — Build and publish `dist/` to GitHub Pages (`gh-pages`).

## 🧠 Architectural Overview

1. **Zero Per-Frame React Re-renders:** `AudioEngine` emits `ProgressSnapshot` updates inside a `requestAnimationFrame` loop directly to `Slider`'s imperative DOM ref (`setVisualProgress`) and the mobile mini-player progress bar. Only whole-second changes update the time label component.
2. **Resource & Battery Hygiene:** When playback is paused or the browser tab is hidden (`visibilitychange`), the `rAF` progress loop and canvas `AudioVisualizer` stop immediately, and `AudioContext` is suspended while paused. All listeners, timers, animation frames, and audio nodes are cleaned up on unmount.
3. **Resilient Persistence:** User preferences (`volume`, `isMuted`, `repeatMode`, `likedTrackIds`, `lastTrackId`, `lastTimestamp`, `autoSkipOnError`) are validated against a versioned schema with range clamping and `try/catch` fallbacks so corrupt or restricted storage never crashes playback.

## 📄 License

This project is open-source and available under the MIT License.
