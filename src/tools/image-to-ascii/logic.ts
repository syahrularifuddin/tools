// Image → ASCII art. One character per pixel of an already downscaled image; the darker the
// pixel, the denser the character. HTML output is built from escaped text only.
import { luma, type Img, type RGB } from '../image-effects/ops';

/** Light to dense. */
export const RAMPS: Record<string, string> = {
  standard: ' .:-=+*#%@',
  detailed: " .'`^\",:;Il!i><~+_-?][}{1)(|\\/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$",
  blocks: ' ░▒▓█',
  simple: ' .oO@',
  binary: ' #',
};

/** Rows for a width in characters: characters are about twice as tall as wide. */
export const rowsFor = (cols: number, w: number, h: number, aspect = 0.5) => Math.max(1, Math.round((cols * h * aspect) / Math.max(1, w)));

export interface Ascii { lines: string[]; colors: RGB[][] }

/**
 * Each pixel → one character of `ramp` (code points, light → dense). Transparent pixels count as
 * the background (white, or black when `invert` for light-on-dark output).
 */
export function toAscii(a: Img, ramp: string, invert = false): Ascii {
  const chars = Array.from(ramp.length ? ramp : RAMPS.standard), n = chars.length;
  const lines: string[] = [], colors: RGB[][] = [];
  for (let y = 0; y < a.height; y++) {
    let line = '';
    const row: RGB[] = [];
    for (let x = 0; x < a.width; x++) {
      const p = (y * a.width + x) * 4, al = a.data[p + 3] / 255;
      const l = luma(a.data[p], a.data[p + 1], a.data[p + 2]);
      const bg = invert ? 0 : 255, seen = bg + (l - bg) * al; // composite on the background
      const dark = invert ? seen / 255 : 1 - seen / 255;
      line += chars[Math.min(n - 1, Math.max(0, Math.round(dark * (n - 1))))];
      row.push([a.data[p], a.data[p + 1], a.data[p + 2]]);
    }
    lines.push(line);
    colors.push(row);
  }
  return { lines, colors };
}

export const escapeHtml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

/** Neighbouring characters of (nearly) the same colour share one span; colours snap to steps of 8. */
export function runs(line: string, colors: RGB[]): { text: string; color: string }[] {
  const out: { text: string; color: string }[] = [];
  Array.from(line).forEach((ch, i) => {
    const [r, g, b] = (colors[i] ?? [0, 0, 0]).map((v) => Math.min(255, Math.round(v / 8) * 8));
    const color = `rgb(${r},${g},${b})`;
    const last = out[out.length - 1];
    if (last && (last.color === color || ch === ' ')) last.text += ch;
    else out.push({ text: ch, color });
  });
  return out;
}

/** A standalone HTML page with coloured characters. Every character is escaped. */
export function asciiHtml(art: Ascii, { background = '#ffffff', title = 'ASCII art' } = {}): string {
  const bg = /^#[0-9a-f]{6}$/i.test(background) ? background : '#ffffff';
  const body = art.lines.map((l, y) => runs(l, art.colors[y]).map((r) => `<span style="color:${r.color}">${escapeHtml(r.text)}</span>`).join('')).join('\n');
  return `<!doctype html>\n<html><head><meta charset="utf-8"><title>${escapeHtml(title)}</title></head>\n<body style="margin:0;background:${bg}">\n<pre style="font:10px/1 ui-monospace,Menlo,Consolas,monospace;margin:16px">${body}</pre>\n</body></html>\n`;
}
