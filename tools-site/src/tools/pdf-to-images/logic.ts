// PDF pages -> images: formats and limits. Rendering itself lives in Tool.svelte (pdf.js + canvas).
import { pixelSize } from '../pdf-viewer/logic';

export type ImgFormat = 'png' | 'jpeg' | 'webp';

export const FORMATS: Record<ImgFormat, { label: string; mime: string; ext: string; lossy: boolean }> = {
  png: { label: 'PNG', mime: 'image/png', ext: 'png', lossy: false },
  jpeg: { label: 'JPEG', mime: 'image/jpeg', ext: 'jpg', lossy: true },
  webp: { label: 'WebP', mime: 'image/webp', ext: 'webp', lossy: true },
};

export const asFormat = (v: string): ImgFormat => (v in FORMATS ? (v as ImgFormat) : 'png');

export const MIN_DPI = 36;
export const MAX_DPI = 600;
/** Same cap as the shared renderer (pdf-viewer/pdfjs MAX_CANVAS_PIXELS). */
export const MAX_PIXELS = 40_000_000;

export function validateDpi(dpi: number): string | null {
  if (!Number.isFinite(dpi)) return 'Enter a resolution in DPI.';
  if (dpi < MIN_DPI || dpi > MAX_DPI) return `Use ${MIN_DPI}–${MAX_DPI} DPI.`;
  return null;
}

/**
 * Output pixel size for a page of (w × h) points at `dpi`, and whether the renderer will scale it
 * down to stay under MAX_PIXELS (very large pages at high DPI).
 */
export function outputSize(w: number, h: number, dpi: number): { width: number; height: number; capped: boolean } {
  const p = pixelSize(w, h, dpi);
  if (p.width * p.height <= MAX_PIXELS) return { ...p, capped: false };
  const k = Math.sqrt(MAX_PIXELS / (p.width * p.height));
  return { width: Math.floor(p.width * k), height: Math.floor(p.height * k), capped: true };
}
