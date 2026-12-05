import { getColor, getPalette } from "colorthief";

export interface ThemePalette {
  primary: string;
  secondary: string;
}

const DEFAULT_PALETTE: ThemePalette = {
  primary: "rgb(236, 72, 153)", // pink-500
  secondary: "rgb(99, 102, 241)", // indigo-500
};

const paletteCache = new Map<string, ThemePalette>();

export function applyThemePalette(palette: ThemePalette): void {
  if (typeof document === "undefined") return;
  document.documentElement.style.setProperty("--primary-glow", palette.primary);
  document.documentElement.style.setProperty("--secondary-glow", palette.secondary);
}

export function resetThemePalette(): void {
  applyThemePalette(DEFAULT_PALETTE);
}

/**
 * Extracts and caches dominant colors from album artwork, falling back
 * cleanly when CORS or missing artwork prevents canvas pixel reads.
 */
export async function extractAndApplyPalette(
  imgElement: HTMLImageElement,
  cacheKey: string
): Promise<ThemePalette> {
  const cached = paletteCache.get(cacheKey);
  if (cached) {
    applyThemePalette(cached);
    return cached;
  }

  try {
    const color = await getColor(imgElement);
    const palette = await getPalette(imgElement, 3);

    const primary = color ? `rgb(${color.join(",")})` : DEFAULT_PALETTE.primary;
    const secondary =
      palette && palette.length > 1
        ? `rgb(${palette[1].join(",")})`
        : DEFAULT_PALETTE.secondary;

    const resolved: ThemePalette = { primary, secondary };
    paletteCache.set(cacheKey, resolved);
    applyThemePalette(resolved);
    return resolved;
  } catch {
    applyThemePalette(DEFAULT_PALETTE);
    return DEFAULT_PALETTE;
  }
}
