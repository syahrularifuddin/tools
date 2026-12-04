// Page layout for images-to-pdf: page size per image, and where the image goes on the page.
import { PAPER } from '../text-to-pdf/logic';

export type PageChoice = 'fit' | 'a4' | 'letter' | 'a5' | 'legal';
export type Orientation = 'auto' | 'portrait' | 'landscape';
export type Fit = 'contain' | 'cover' | 'original';
export interface Rect { x: number; y: number; w: number; h: number }

/** Image pixels to points at 96 pixels per inch (how browsers show images at 100 %). */
export const pxToPt = (px: number) => px * 0.75;
export const mmToPt = (mm: number) => (mm * 72) / 25.4;
export const MAX_PIXELS = 50_000_000;

/** Page size in points for an image of (w × h) px: the image's own size plus margins, or a paper turned to match. */
export function pageFor(w: number, h: number, page: PageChoice, orientation: Orientation, margin: number): [number, number] {
  if (page === 'fit') return [pxToPt(w) + 2 * margin, pxToPt(h) + 2 * margin];
  const [pw, ph] = PAPER[page].size;
  const landscape = orientation === 'landscape' || (orientation === 'auto' && w > h);
  return landscape ? [ph, pw] : [pw, ph];
}

/**
 * Where an image of (w × h) px goes on a (W × H) pt page inside `margin`:
 * contain = as large as fits, cover = fills the area (edges cropped), original = 96 ppi size,
 * shrunk only if it doesn't fit. Always centred. The rect may extend past the area for cover.
 */
export function placeImage(W: number, H: number, w: number, h: number, margin: number, fit: Fit): Rect {
  const aw = Math.max(0, W - 2 * margin), ah = Math.max(0, H - 2 * margin);
  const sContain = Math.min(aw / w, ah / h);
  const s = fit === 'cover' ? Math.max(aw / w, ah / h) : fit === 'original' ? Math.min(0.75, sContain) : sContain;
  const iw = w * s, ih = h * s;
  return { x: margin + (aw - iw) / 2, y: margin + (ah - ih) / 2, w: iw, h: ih };
}

export function validate(o: { margin: number; page: PageChoice }): string | null {
  if (!(o.margin >= 0 && o.margin <= 100)) return 'Margins must be between 0 and 100 mm.';
  return null;
}

/** Order images by file name, numbers compared as numbers ("img2" before "img10"). */
export function byName<T extends { name: string }>(list: T[]): T[] {
  const c = new Intl.Collator('en', { numeric: true, sensitivity: 'base' });
  return list.slice().sort((a, b) => c.compare(a.name, b.name));
}

/** What to do with an image file: embed the bytes as they are, or redraw it as PNG/JPEG first. */
export function embedKind(type: string, name: string): 'png' | 'jpeg' | 'redraw' {
  const t = type.toLowerCase(), n = name.toLowerCase();
  if (t === 'image/png' || (!t && n.endsWith('.png'))) return 'png';
  if (t === 'image/jpeg' || (!t && /\.jpe?g$/.test(n))) return 'jpeg';
  return 'redraw';
}
