/// <reference types="vite/client" />

declare module "colorthief" {
  export function getColor(image: HTMLImageElement | null): Promise<[number, number, number] | null>;
  export function getPalette(image: HTMLImageElement | null, colorCount?: number): Promise<[number, number, number][] | null>;
}
