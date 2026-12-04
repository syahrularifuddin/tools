// Text stamps for PDF pages (watermark, page numbers, header/footer, date, Bates): templates,
// labels, dates, the characters standard fonts can draw, and where on the page text goes.
// Drawing with pdf-lib is in ./stamp.ts.

export type Kind = 'watermark' | 'page-numbers' | 'header-footer' | 'date' | 'bates';
export type Pos = 'tl' | 'tc' | 'tr' | 'ml' | 'mc' | 'mr' | 'bl' | 'bc' | 'br';
export const POSITIONS: { value: Pos; label: string }[] = [
  { value: 'tl', label: 'Top left' }, { value: 'tc', label: 'Top centre' }, { value: 'tr', label: 'Top right' },
  { value: 'ml', label: 'Middle left' }, { value: 'mc', label: 'Centre' }, { value: 'mr', label: 'Middle right' },
  { value: 'bl', label: 'Bottom left' }, { value: 'bc', label: 'Bottom centre' }, { value: 'br', label: 'Bottom right' },
];
export const FONTS = {
  helvetica: 'Helvetica', 'helvetica-bold': 'Helvetica bold', times: 'Times', 'times-bold': 'Times bold', courier: 'Courier', 'courier-bold': 'Courier bold',
} as const;
export type FontKey = keyof typeof FONTS;
export const asFont = (v: string): FontKey => (v in FONTS ? (v as FontKey) : 'helvetica');

/** One line of text drawn on each chosen page. `text` is a template (see fillTemplate). */
export interface Stamp { text: string; pos: Pos; size: number; angle: number; opacity: number; color: string; font: FontKey }

/** Replace {n}, {total}, {date}, {name}, {bates} (any key of `vars`). Unknown tokens stay as typed. */
export function fillTemplate(tpl: string, vars: Record<string, string | number>): string {
  return tpl.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
}

/** Page number shown on the k-th stamped page (0-based) of `count`, starting at `start`. */
export function pageVars(k: number, count: number, start: number): { n: number; total: number } {
  return { n: start + k, total: start + count - 1 };
}

/** "ABC" + 000123 + "-X": the k-th label of a Bates run starting at `start`, zero-padded to `digits`. */
export function batesLabel(prefix: string, start: number, k: number, digits: number, suffix = ''): string {
  return `${prefix}${String(start + k).padStart(Math.max(1, Math.min(12, digits)), '0')}${suffix}`;
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const DATE_FORMATS = [
  { value: 'long', label: '4 December 2026' },
  { value: 'us-long', label: 'December 4, 2026' },
  { value: 'iso', label: '2026-12-04' },
  { value: 'dmy', label: '04/12/2026' },
  { value: 'mdy', label: '12/04/2026' },
  { value: 'dot', label: '04.12.2026' },
];

/** Format a 'YYYY-MM-DD' date (as typed in a date input) with no time zone involved. '' when it isn't a real date. */
export function formatDate(iso: string, fmt: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
  if (!m) return '';
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const t = new Date(Date.UTC(y, mo - 1, d));
  if (t.getUTCFullYear() !== y || t.getUTCMonth() !== mo - 1 || t.getUTCDate() !== d) return '';
  const dd = m[3], mm = m[2], yyyy = m[1];
  switch (fmt) {
    case 'iso': return `${yyyy}-${mm}-${dd}`;
    case 'dmy': return `${dd}/${mm}/${yyyy}`;
    case 'mdy': return `${mm}/${dd}/${yyyy}`;
    case 'dot': return `${dd}.${mm}.${yyyy}`;
    case 'us-long': return `${MONTHS[mo - 1]} ${d}, ${yyyy}`;
    default: return `${d} ${MONTHS[mo - 1]} ${yyyy}`;
  }
}

/** Today as 'YYYY-MM-DD' in local time. */
export function todayIso(now = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`;
}

// Characters the standard 14 fonts can encode (WinAnsi): printable ASCII, Latin-1 and these extras.
const WIN_EXTRA = new Set('€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ');

/** Text the standard fonts can draw: line breaks and tabs become spaces, other characters become '?'. */
export function toWinAnsi(text: string): { text: string; replaced: number } {
  let replaced = 0;
  let out = '';
  for (const ch of text.replace(/[\t\r\n]+/g, ' ')) {
    const c = ch.codePointAt(0)!;
    if ((c >= 0x20 && c <= 0x7e) || (c >= 0xa0 && c <= 0xff) || WIN_EXTRA.has(ch)) out += ch;
    else { out += '?'; replaced++; }
  }
  return { text: out, replaced };
}

/** '#1d5cf0' or '#fff' -> channels 0..1; null for anything else. */
export function hexToRgb01(hex: string): { r: number; g: number; b: number } | null {
  let h = hex.trim().replace(/^#/, '');
  if (/^[0-9a-f]{3}$/i.test(h)) h = h.replace(/./g, (c) => c + c);
  if (!/^[0-9a-f]{6}$/i.test(h)) return null;
  const n = parseInt(h, 16);
  return { r: ((n >> 16) & 255) / 255, g: ((n >> 8) & 255) / 255, b: (n & 255) / 255 };
}

export interface Box { x: number; y: number; width: number; height: number }

/**
 * Where to draw a line of text: `w` wide and `h` tall (baseline to cap height), turned `angle`
 * degrees counter-clockwise, at `pos` inside the page as it is displayed, `margin` points from
 * the edges. `crop` is the page's crop box and `rotate` its /Rotate (0, 90, 180, 270).
 * Returns the baseline origin and angle for pdf-lib's drawText, in the page's own (user) space.
 */
export function placeText(
  crop: Box, rotate: number, pos: Pos, w: number, h: number, margin: number, angle = 0,
): { x: number; y: number; angle: number } {
  const r = ((Math.round(rotate / 90) * 90) % 360 + 360) % 360;
  const side = r === 90 || r === 270;
  const W = side ? crop.height : crop.width;
  const H = side ? crop.width : crop.height;
  const a = (angle * Math.PI) / 180;
  const cos = Math.cos(a), sin = Math.sin(a);
  const bw = Math.abs(w * cos) + Math.abs(h * sin);
  const bh = Math.abs(w * sin) + Math.abs(h * cos);
  const cx = pos[1] === 'l' ? margin + bw / 2 : pos[1] === 'r' ? W - margin - bw / 2 : W / 2;
  const cy = pos[0] === 't' ? H - margin - bh / 2 : pos[0] === 'b' ? margin + bh / 2 : H / 2;
  // baseline origin, displayed page space: centre minus the rotated half-size
  const vx = cx - (cos * w) / 2 + (sin * h) / 2;
  const vy = cy - (sin * w) / 2 - (cos * h) / 2;
  const [dx, dy] = r === 90 ? [crop.width - vy, vx] : r === 180 ? [crop.width - vx, crop.height - vy] : r === 270 ? [vy, crop.height - vx] : [vx, vy];
  return { x: crop.x + dx, y: crop.y + dy, angle: (((angle + r) % 360) + 360) % 360 };
}

/** Margin in points from millimetres. */
export const mmToPt = (mm: number) => (mm * 72) / 25.4;
