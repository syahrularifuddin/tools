// Format tables shared by the image tools. Kept tiny and separate so pages can import them up front.

export type InFormat = 'png' | 'jpeg' | 'webp' | 'gif' | 'bmp' | 'avif' | 'heic' | 'tiff' | 'ico' | 'svg';
export type OutFormat = 'png' | 'jpeg' | 'webp' | 'avif';

export const FORMAT_NAMES: Record<InFormat, string> = {
  png: 'PNG', jpeg: 'JPEG', webp: 'WebP', gif: 'GIF', bmp: 'BMP', avif: 'AVIF', heic: 'HEIC', tiff: 'TIFF', ico: 'ICO', svg: 'SVG',
};
export const MIME: Record<InFormat, string> = {
  png: 'image/png', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', bmp: 'image/bmp', avif: 'image/avif',
  heic: 'image/heic', tiff: 'image/tiff', ico: 'image/x-icon', svg: 'image/svg+xml',
};
export const EXT: Record<OutFormat, string> = { png: 'png', jpeg: 'jpg', webp: 'webp', avif: 'avif' };
export const LOSSY: Record<OutFormat, boolean> = { png: false, jpeg: true, webp: true, avif: true };

/** Largest image we decode (width × height). Keeps memory sane on phones. */
export const MAX_PIXELS = 50_000_000;
/** Accept attribute for image pickers. */
export const ACCEPT = 'image/*,.avif,.heic,.svg,.bmp,.ico';

/** Output name: base + optional suffix + new extension. "IMG 1.HEIC" -> "IMG 1-small.jpg" */
export function outName(name: string, fmt: OutFormat, suffix = ''): string {
  const base = name.replace(/\.[^./\\]+$/, '') || name || 'image';
  return `${base}${suffix}.${EXT[fmt]}`;
}
