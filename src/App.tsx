import { Suspense, lazy } from "react";
import MainLayout from "./layouts/MainLayout";
import { useKeyboardShortcuts } from "./features/player/hooks/useKeyboardShortcuts";
import "./App.css";

const Player = lazy(() => import("./features/player/Player"));

function PlayerShellFallback() {
  return (
    <div className="flex-1 flex items-center justify-center p-6">
      <div className="w-full max-w-4xl h-[70vh] rounded-3xl bg-white/[0.03] border border-white/10 animate-pulse" />
    </div>
  );
}

function App() {
  useKeyboardShortcuts();

  return (
    <MainLayout>
      <Suspense fallback={<PlayerShellFallback />}>
        <Player />
      </Suspense>
    </MainLayout>
  );
}

export default App;
