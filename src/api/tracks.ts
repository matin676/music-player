import defaultTracks from "../data/music-list";
import { Track } from "../types";

/**
 * Deterministic ID generator so track IDs remain stable across reloads
 * for persisted favorites and last-played track restoration.
 */
function createStableTrackId(src: string, index: number): string {
  const sanitized = src
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, "-");
  return sanitized ? `track-${sanitized}` : `track-${index}`;
}

export const enhancedTracks: Track[] = defaultTracks.map((track, index) => ({
  ...track,
  id: createStableTrackId(track.src, index),
}));

/**
 * Simulates a network request to fetch the curated playlist.
 * Accepts an optional AbortSignal so React Query cancels cleanly on unmount.
 */
export async function fetchTracks(signal?: AbortSignal): Promise<Track[]> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException("Aborted", "AbortError"));
      return;
    }

    const timer = window.setTimeout(() => {
      resolve(enhancedTracks);
    }, 650);

    signal?.addEventListener(
      "abort",
      () => {
        window.clearTimeout(timer);
        reject(new DOMException("Aborted", "AbortError"));
      },
      { once: true }
    );
  });
}
