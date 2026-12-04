// Light colour core for first paint: hex/rgb()/hsl()/hwb() parsing, hex/rgb() output, contrast and mixing.
// CSS names and oklab()/oklch() input are added by names.ts (logic.ts turns them on; ColorField loads
// them on demand), so generator pages don't ship the name table up front.
// Channels: r, g, b are 0–255 (floats allowed), a is 0–1.

export interface Rgba { r: number; g: number; b: number; a: number }
export interface Hsl { h: number; s: number; l: number }
export interface Hsv { h: number; s: number; v: number }
export interface Hwb { h: number; w: number; b: number }
type Rgb = { r: number; g: number; b: number };

export const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));
export const mod = (x: number, m: number) => ((x % m) + m) % m;

/** Round for display: up to `d` decimals, no trailing zeros, no "-0". */
export function num(x: number, d = 2): string {
  const v = Number(x.toFixed(d));
  return String(Object.is(v, -0) ? 0 : v);
}

// ---------- parsing ----------

interface Ext { names: Map<string, string>; ok: (fn: string, l: number, x: number, y: number) => Rgb }
let ext: Ext | undefined;
/** Turn on CSS names and oklab()/oklch() in parseColor (called by names.ts). */
export const extend = (e: Ext) => { ext = e; };
/** True once names and OKLab parsing are available. */
export const extended = () => !!ext;

export function parseHex(h: string): Rgba | null {
  if (!/^[0-9a-f]+$/i.test(h) || ![3, 4, 6, 8].includes(h.length)) return null;
  const full = h.length <= 4 ? [...h].map((ch) => ch + ch).join('') : h;
  const n = (i: number) => parseInt(full.slice(i, i + 2), 16);
  return { r: n(0), g: n(2), b: n(4), a: full.length === 8 ? Math.round((n(6) / 255) * 1000) / 1000 : 1 };
}

/** A number, percentage or "none" inside a colour function. `pct` maps 100% to this value. */
function comp(tok: string | undefined, pct: number): number {
  if (tok === undefined) return NaN;
  if (tok === 'none') return 0;
  const m = /^([-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?)(%|deg|rad|grad|turn)?$/i.exec(tok);
  if (!m) return NaN;
  const v = Number(m[1]);
  switch (m[2]?.toLowerCase()) {
    case '%': return (v / 100) * pct;
    case 'rad': return (v * 180) / Math.PI;
    case 'grad': return v * 0.9;
    case 'turn': return v * 360;
    default: return v;
  }
}

/**
 * Parse a CSS colour: #rgb(a), #rrggbb(aa), bare hex, rgb()/rgba(), hsl()/hsla(), hwb() or "transparent";
 * once extended (names.ts), also oklab(), oklch() and named colours. Returns null when it isn't one.
 */
export function parseColor(input: string): Rgba | null {
  const s = input.trim().toLowerCase();
  if (!s) return null;
  if (s === 'transparent') return { r: 0, g: 0, b: 0, a: 0 };
  const nm = ext?.names.get(s);
  if (nm) return parseHex(nm.slice(1));
  if (s.startsWith('#')) return parseHex(s.slice(1));
  if (/^[0-9a-f]{3,8}$/.test(s)) return parseHex(s);
  const fm = /^(rgba?|hsla?|hwb|oklab|oklch)\(\s*(.*?)\s*\)$/.exec(s);
  if (!fm) return null;
  const fn = fm[1];
  // Accept both "1, 2, 3, 0.5" and "1 2 3 / 0.5".
  const parts = fm[2].replace(/\s*\/\s*/, ' / ').split(/\s*,\s*|\s+/).filter(Boolean);
  let alphaTok: string | undefined;
  const slash = parts.indexOf('/');
  if (slash >= 0) { alphaTok = parts[slash + 1]; if (parts.length !== slash + 2) return null; parts.length = slash; }
  else if (parts.length === 4) alphaTok = parts.pop();
  if (parts.length !== 3) return null;
  const a = alphaTok === undefined ? 1 : comp(alphaTok, 1);
  if (!Number.isFinite(a)) return null;
  let c: Rgb;
  if (fn.startsWith('rgb')) {
    const [r, g, b] = parts.map((p) => comp(p, 255));
    c = { r, g, b };
  } else if (fn.startsWith('ok')) {
    if (!ext) return null;
    const [l, x, y] = [comp(parts[0], 1), comp(parts[1], 0.4), comp(parts[2], fn === 'oklab' ? 0.4 : 360)];
    if (![l, x, y].every(Number.isFinite)) return null;
    c = ext.ok(fn, l, x, y);
  } else {
    const [h, p, q] = [comp(parts[0], 360), comp(parts[1], 100), comp(parts[2], 100)];
    if (![h, p, q].every(Number.isFinite)) return null;
    c = fn === 'hwb' ? hwbToRgb({ h, w: p, b: q }) : hslToRgb({ h, s: p, l: q });
  }
  if (![c.r, c.g, c.b, a].every(Number.isFinite)) return null;
  return { r: clamp(c.r, 0, 255), g: clamp(c.g, 0, 255), b: clamp(c.b, 0, 255), a: clamp(a, 0, 1) };
}

// ---------- conversions ----------

export function hslToRgb({ h, s, l }: Hsl): Rgb {
  const S = clamp(s, 0, 100) / 100, L = clamp(l, 0, 100) / 100;
  const a = S * Math.min(L, 1 - L);
  const f = (n: number) => { const k = mod(n + h / 30, 12); return 255 * (L - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))); };
  return { r: f(0), g: f(8), b: f(4) };
}

export function rgbToHsl({ r, g, b }: Rgb): Hsl {
  const R = r / 255, G = g / 255, B = b / 255;
  const max = Math.max(R, G, B), min = Math.min(R, G, B), d = max - min;
  const l = (max + min) / 2;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  return { h: hueOf(R, G, B, max, d), s: s * 100, l: l * 100 };
}

function hueOf(R: number, G: number, B: number, max: number, d: number): number {
  if (d === 0) return 0;
  const h = max === R ? (G - B) / d : max === G ? (B - R) / d + 2 : (R - G) / d + 4;
  return mod(h * 60, 360);
}

export function rgbToHsv({ r, g, b }: Rgb): Hsv {
  const R = r / 255, G = g / 255, B = b / 255;
  const max = Math.max(R, G, B), d = max - Math.min(R, G, B);
  return { h: hueOf(R, G, B, max, d), s: max === 0 ? 0 : (d / max) * 100, v: max * 100 };
}

export function hwbToRgb({ h, w, b }: Hwb): Rgb {
  const W = clamp(w, 0, 100) / 100, B = clamp(b, 0, 100) / 100;
  if (W + B >= 1) { const g = (255 * W) / (W + B); return { r: g, g, b: g }; }
  const base = hslToRgb({ h, s: 100, l: 50 });
  const f = (x: number) => x * (1 - W - B) + 255 * W;
  return { r: f(base.r), g: f(base.g), b: f(base.b) };
}

/** sRGB channel 0–255 → linear 0–1. */
export const toLinear = (v: number) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };

// ---------- formatting ----------

const h2 = (v: number) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0');
/** '#rrggbb', plus alpha digits when a < 1 (or when `alpha` is true). */
export function toHex(c: Rgba, alpha = c.a < 1): string {
  return '#' + h2(c.r) + h2(c.g) + h2(c.b) + (alpha ? h2(c.a * 255) : '');
}
const rnd = (v: number) => Math.round(clamp(v, 0, 255));

export function rgbString(c: Rgba): string {
  return c.a < 1 ? `rgba(${rnd(c.r)}, ${rnd(c.g)}, ${rnd(c.b)}, ${num(c.a, 3)})` : `rgb(${rnd(c.r)}, ${rnd(c.g)}, ${rnd(c.b)})`;
}

/** Short CSS for a colour: hex when opaque, rgba() otherwise. */
export const css = (c: Rgba) => (c.a < 1 ? rgbString(c) : toHex(c));

// ---------- contrast and mixing ----------

/** WCAG 2.x relative luminance. */
export const luminance = (c: Rgb) => 0.2126 * toLinear(c.r) + 0.7152 * toLinear(c.g) + 0.0722 * toLinear(c.b);

/** Composite a translucent colour over an opaque background. */
export function over(fg: Rgba, bg: Rgba): Rgba {
  const a = fg.a;
  return { r: fg.r * a + bg.r * (1 - a), g: fg.g * a + bg.g * (1 - a), b: fg.b * a + bg.b * (1 - a), a: 1 };
}

/** WCAG 2.x contrast ratio, 1–21. A translucent foreground is composited over the background first. */
export function contrastRatio(fg: Rgba, bg: Rgba): number {
  const B = bg.a < 1 ? over(bg, { r: 255, g: 255, b: 255, a: 1 }) : bg;
  const F = fg.a < 1 ? over(fg, B) : fg;
  const l1 = luminance(F), l2 = luminance(B);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

/** Black or white, whichever has more contrast against `c`. */
export const textOn = (c: Rgba): string => (contrastRatio({ r: 0, g: 0, b: 0, a: 1 }, c) >= contrastRatio({ r: 255, g: 255, b: 255, a: 1 }, c) ? '#000000' : '#ffffff');

/** Linear mix in sRGB: t = 0 gives a, 1 gives b. */
export function mix(a: Rgba, b: Rgba, t: number): Rgba {
  const f = (x: number, y: number) => x + (y - x) * t;
  return { r: f(a.r, b.r), g: f(a.g, b.g), b: f(a.b, b.b), a: f(a.a, b.a) };
}

/** Same colour, different alpha. */
export const withAlpha = (c: Rgba, a: number): Rgba => ({ ...c, a: clamp(a, 0, 1) });
