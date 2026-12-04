// Placeholder images: size validation, label text, font size, and an SVG writer.

export const MAX_SIDE = 8192;
export const MAX_PIXELS = 40_000_000;

export interface Placeholder { w: number; h: number; bg: string; fg: string; text: string }

export function validate(w: number, h: number): string | null {
  if (!Number.isFinite(w) || !Number.isFinite(h)) return 'Enter a width and a height.';
  if (!Number.isInteger(w) || !Number.isInteger(h)) return 'Width and height must be whole pixels.';
  if (w < 1 || h < 1) return 'Width and height must be at least 1 px.';
  if (w > MAX_SIDE || h > MAX_SIDE) return `Width and height can be at most ${MAX_SIDE} px.`;
  if (w * h > MAX_PIXELS) return 'That image is too big to draw in a browser tab (40 megapixels at most).';
  return null;
}

/** The text drawn on the image: the user's text, or "W × H" when empty. */
export const label = (p: Pick<Placeholder, 'w' | 'h' | 'text'>) => p.text.trim() || `${p.w} × ${p.h}`;

/** Font size so the label spans at most ~70 % of the width and 30 % of the height (average glyph ≈ 0.6 em). */
export function fontSize(w: number, h: number, text: string): number {
  const longest = Math.max(1, ...text.split('\n').map((l) => [...l].length));
  const lines = text.split('\n').length;
  return Math.max(1, Math.floor(Math.min((w * 0.7) / (longest * 0.6), (h * 0.3) / lines, 400)));
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export const FONT = 'ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Arial, sans-serif';

/** A standalone SVG with a filled rectangle and centred text. Colours are escaped as attribute values. */
export function toSvg(p: Placeholder): string {
  const text = label(p);
  const size = fontSize(p.w, p.h, text);
  const lines = text.split('\n');
  const lh = size * 1.2;
  const y0 = p.h / 2 - ((lines.length - 1) * lh) / 2;
  const tspans = lines.map((l, i) => `<tspan x="${p.w / 2}" y="${+(y0 + i * lh).toFixed(2)}">${esc(l)}</tspan>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${p.w}" height="${p.h}" viewBox="0 0 ${p.w} ${p.h}">`
    + `<rect width="100%" height="100%" fill="${esc(p.bg)}"/>`
    + `<text fill="${esc(p.fg)}" font-family="${esc(FONT)}" font-size="${size}" font-weight="600" text-anchor="middle" dominant-baseline="central">${tspans}</text></svg>`;
}

export const fileName = (w: number, h: number, ext: string) => `placeholder-${w}x${h}.${ext}`;
