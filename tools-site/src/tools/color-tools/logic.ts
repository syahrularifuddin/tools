// Colour maths shared by every design tool in this batch (contrast, palettes, CSS generators).
// Channels: r, g, b are 0–255 (floats allowed), a is 0–1.

export interface Rgba { r: number; g: number; b: number; a: number }
export interface Hsl { h: number; s: number; l: number }
export interface Hsv { h: number; s: number; v: number }
export interface Hwb { h: number; w: number; b: number }
export interface Cmyk { c: number; m: number; y: number; k: number }
export interface Oklab { l: number; a: number; b: number }
export interface Oklch { l: number; c: number; h: number }

// CSS Color 4 named colours, packed as name + 6 hex digits.
const NAMED_PACKED =
  'aliceblue f0f8ff antiquewhite faebd7 aqua 00ffff aquamarine 7fffd4 azure f0ffff beige f5f5dc bisque ffe4c4 black 000000 ' +
  'blanchedalmond ffebcd blue 0000ff blueviolet 8a2be2 brown a52a2a burlywood deb887 cadetblue 5f9ea0 chartreuse 7fff00 ' +
  'chocolate d2691e coral ff7f50 cornflowerblue 6495ed cornsilk fff8dc crimson dc143c cyan 00ffff darkblue 00008b ' +
  'darkcyan 008b8b darkgoldenrod b8860b darkgray a9a9a9 darkgreen 006400 darkgrey a9a9a9 darkkhaki bdb76b darkmagenta 8b008b ' +
  'darkolivegreen 556b2f darkorange ff8c00 darkorchid 9932cc darkred 8b0000 darksalmon e9967a darkseagreen 8fbc8f ' +
  'darkslateblue 483d8b darkslategray 2f4f4f darkslategrey 2f4f4f darkturquoise 00ced1 darkviolet 9400d3 deeppink ff1493 ' +
  'deepskyblue 00bfff dimgray 696969 dimgrey 696969 dodgerblue 1e90ff firebrick b22222 floralwhite fffaf0 forestgreen 228b22 ' +
  'fuchsia ff00ff gainsboro dcdcdc ghostwhite f8f8ff gold ffd700 goldenrod daa520 gray 808080 green 008000 greenyellow adff2f ' +
  'grey 808080 honeydew f0fff0 hotpink ff69b4 indianred cd5c5c indigo 4b0082 ivory fffff0 khaki f0e68c lavender e6e6fa ' +
  'lavenderblush fff0f5 lawngreen 7cfc00 lemonchiffon fffacd lightblue add8e6 lightcoral f08080 lightcyan e0ffff ' +
  'lightgoldenrodyellow fafad2 lightgray d3d3d3 lightgreen 90ee90 lightgrey d3d3d3 lightpink ffb6c1 lightsalmon ffa07a ' +
  'lightseagreen 20b2aa lightskyblue 87cefa lightslategray 778899 lightslategrey 778899 lightsteelblue b0c4de lightyellow ffffe0 ' +
  'lime 00ff00 limegreen 32cd32 linen faf0e6 magenta ff00ff maroon 800000 mediumaquamarine 66cdaa mediumblue 0000cd ' +
  'mediumorchid ba55d3 mediumpurple 9370db mediumseagreen 3cb371 mediumslateblue 7b68ee mediumspringgreen 00fa9a ' +
  'mediumturquoise 48d1cc mediumvioletred c71585 midnightblue 191970 mintcream f5fffa mistyrose ffe4e1 moccasin ffe4b5 ' +
  'navajowhite ffdead navy 000080 oldlace fdf5e6 olive 808000 olivedrab 6b8e23 orange ffa500 orangered ff4500 orchid da70d6 ' +
  'palegoldenrod eee8aa palegreen 98fb98 paleturquoise afeeee palevioletred db7093 papayawhip ffefd5 peachpuff ffdab9 ' +
  'peru cd853f pink ffc0cb plum dda0dd powderblue b0e0e6 purple 800080 rebeccapurple 663399 red ff0000 rosybrown bc8f8f ' +
  'royalblue 4169e1 saddlebrown 8b4513 salmon fa8072 sandybrown f4a460 seagreen 2e8b57 seashell fff5ee sienna a0522d ' +
  'silver c0c0c0 skyblue 87ceeb slateblue 6a5acd slategray 708090 slategrey 708090 snow fffafa springgreen 00ff7f ' +
  'steelblue 4682b4 tan d2b48c teal 008080 thistle d8bfd8 tomato ff6347 turquoise 40e0d0 violet ee82ee wheat f5deb3 ' +
  'white ffffff whitesmoke f5f5f5 yellow ffff00 yellowgreen 9acd32';

let named: Map<string, string> | undefined;
/** name → '#rrggbb' */
export function namedColors(): Map<string, string> {
  if (!named) {
    named = new Map();
    const p = NAMED_PACKED.split(' ');
    for (let i = 0; i < p.length; i += 2) named.set(p[i], '#' + p[i + 1]);
  }
  return named;
}

/** The CSS name for an exact colour, if there is one (prefers "gray" over "grey"; "aqua"/"fuchsia" first). */
export function nameOf(c: Rgba): string | null {
  if (c.a < 1) return null;
  const h = toHex(c);
  for (const [n, v] of namedColors()) if (v === h) return n;
  return null;
}

const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));
const mod = (x: number, m: number) => ((x % m) + m) % m;

/** Round for display: up to `d` decimals, no trailing zeros, no "-0". */
export function num(x: number, d = 2): string {
  const v = Number(x.toFixed(d));
  return String(Object.is(v, -0) ? 0 : v);
}

// ---------- parsing ----------

function parseHex(h: string): Rgba | null {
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
 * Parse a CSS colour: #rgb(a), #rrggbb(aa), bare hex, rgb()/rgba(), hsl()/hsla(), hwb(), oklab(), oklch(),
 * a named colour or "transparent". Returns null when it isn't one.
 */
export function parseColor(input: string): Rgba | null {
  const s = input.trim().toLowerCase();
  if (!s) return null;
  if (s === 'transparent') return { r: 0, g: 0, b: 0, a: 0 };
  const nm = namedColors().get(s);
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
  let c: Rgba | null = null;
  if (fn.startsWith('rgb')) {
    const [r, g, b] = parts.map((p) => comp(p, 255));
    c = { r, g, b, a };
  } else if (fn.startsWith('hsl')) {
    const [h, sat, l] = [comp(parts[0], 360), comp(parts[1], 100), comp(parts[2], 100)];
    if (![h, sat, l].every(Number.isFinite)) return null;
    c = { ...hslToRgb({ h, s: sat, l }), a };
  } else if (fn === 'hwb') {
    const [h, w, b] = [comp(parts[0], 360), comp(parts[1], 100), comp(parts[2], 100)];
    if (![h, w, b].every(Number.isFinite)) return null;
    c = { ...hwbToRgb({ h, w, b }), a };
  } else if (fn === 'oklab') {
    const [l, aa, b] = [comp(parts[0], 1), comp(parts[1], 0.4), comp(parts[2], 0.4)];
    if (![l, aa, b].every(Number.isFinite)) return null;
    c = { ...oklabToRgb({ l, a: aa, b }), a };
  } else {
    const [l, ch, h] = [comp(parts[0], 1), comp(parts[1], 0.4), comp(parts[2], 360)];
    if (![l, ch, h].every(Number.isFinite)) return null;
    c = { ...oklchToRgb({ l, c: ch, h }), a };
  }
  if (![c.r, c.g, c.b, c.a].every(Number.isFinite)) return null;
  return { r: clamp(c.r, 0, 255), g: clamp(c.g, 0, 255), b: clamp(c.b, 0, 255), a: clamp(c.a, 0, 1) };
}

// ---------- conversions ----------

export function hslToRgb({ h, s, l }: Hsl): { r: number; g: number; b: number } {
  const S = clamp(s, 0, 100) / 100, L = clamp(l, 0, 100) / 100;
  const a = S * Math.min(L, 1 - L);
  const f = (n: number) => { const k = mod(n + h / 30, 12); return 255 * (L - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))); };
  return { r: f(0), g: f(8), b: f(4) };
}

export function rgbToHsl({ r, g, b }: { r: number; g: number; b: number }): Hsl {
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

export function rgbToHsv({ r, g, b }: { r: number; g: number; b: number }): Hsv {
  const R = r / 255, G = g / 255, B = b / 255;
  const max = Math.max(R, G, B), d = max - Math.min(R, G, B);
  return { h: hueOf(R, G, B, max, d), s: max === 0 ? 0 : (d / max) * 100, v: max * 100 };
}

export function hsvToRgb({ h, s, v }: Hsv): { r: number; g: number; b: number } {
  const S = clamp(s, 0, 100) / 100, V = clamp(v, 0, 100) / 100;
  const f = (n: number) => { const k = mod(n + h / 60, 6); return 255 * (V - V * S * Math.max(0, Math.min(k, 4 - k, 1))); };
  return { r: f(5), g: f(3), b: f(1) };
}

export function rgbToHwb(c: { r: number; g: number; b: number }): Hwb {
  const { h, s, v } = rgbToHsv(c);
  return { h, w: ((100 - s) * v) / 100, b: 100 - v };
}

export function hwbToRgb({ h, w, b }: Hwb): { r: number; g: number; b: number } {
  const W = clamp(w, 0, 100) / 100, B = clamp(b, 0, 100) / 100;
  if (W + B >= 1) { const g = (255 * W) / (W + B); return { r: g, g, b: g }; }
  const base = hslToRgb({ h, s: 100, l: 50 });
  const f = (x: number) => x * (1 - W - B) + 255 * W;
  return { r: f(base.r), g: f(base.g), b: f(base.b) };
}

export function rgbToCmyk({ r, g, b }: { r: number; g: number; b: number }): Cmyk {
  const R = r / 255, G = g / 255, B = b / 255;
  const k = 1 - Math.max(R, G, B);
  if (k >= 1) return { c: 0, m: 0, y: 0, k: 100 };
  return { c: ((1 - R - k) / (1 - k)) * 100, m: ((1 - G - k) / (1 - k)) * 100, y: ((1 - B - k) / (1 - k)) * 100, k: k * 100 };
}

export function cmykToRgb({ c, m, y, k }: Cmyk): { r: number; g: number; b: number } {
  const K = 1 - clamp(k, 0, 100) / 100;
  return { r: 255 * (1 - clamp(c, 0, 100) / 100) * K, g: 255 * (1 - clamp(m, 0, 100) / 100) * K, b: 255 * (1 - clamp(y, 0, 100) / 100) * K };
}

/** sRGB channel 0–255 → linear 0–1. */
export const toLinear = (v: number) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const fromLinear = (c: number) => 255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * Math.sign(c) * Math.abs(c) ** (1 / 2.4) - 0.055);

/** Björn Ottosson's OKLab (2020). */
export function rgbToOklab({ r, g, b }: { r: number; g: number; b: number }): Oklab {
  const R = toLinear(r), G = toLinear(g), B = toLinear(b);
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B);
  const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B);
  const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
  return {
    l: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    a: 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    b: 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  };
}

/** Unclamped: channels outside 0–255 mean the colour is outside sRGB. */
export function oklabToRgb({ l: L, a, b }: Oklab): { r: number; g: number; b: number } {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return {
    r: fromLinear(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
    g: fromLinear(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
    b: fromLinear(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s),
  };
}

export function rgbToOklch(c: { r: number; g: number; b: number }): Oklch {
  const { l, a, b } = rgbToOklab(c);
  const ch = Math.hypot(a, b);
  return { l, c: ch, h: ch < 1e-4 ? 0 : mod((Math.atan2(b, a) * 180) / Math.PI, 360) };
}

export function oklchToRgb({ l, c, h }: Oklch): { r: number; g: number; b: number } {
  const rad = (h * Math.PI) / 180;
  return oklabToRgb({ l, a: c * Math.cos(rad), b: c * Math.sin(rad) });
}

const inGamut = (c: { r: number; g: number; b: number }) => [c.r, c.g, c.b].every((v) => v >= -0.5 && v <= 255.5);

/** OKLCH → sRGB, reducing chroma until it fits (keeps lightness and hue). */
export function oklchToRgbInGamut(o: Oklch): Rgba {
  let c = oklchToRgb(o);
  if (!inGamut(c)) {
    let lo = 0, hi = o.c;
    for (let i = 0; i < 24; i++) {
      const mid = (lo + hi) / 2;
      if (inGamut(oklchToRgb({ ...o, c: mid }))) lo = mid; else hi = mid;
    }
    c = oklchToRgb({ ...o, c: lo });
  }
  return { r: clamp(c.r, 0, 255), g: clamp(c.g, 0, 255), b: clamp(c.b, 0, 255), a: 1 };
}

// ---------- formatting ----------

const h2 = (v: number) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0');
/** '#rrggbb', plus alpha digits when a < 1 (or when `alpha` is true). */
export function toHex(c: Rgba, alpha = c.a < 1): string {
  return '#' + h2(c.r) + h2(c.g) + h2(c.b) + (alpha ? h2(c.a * 255) : '');
}
const aPart = (c: Rgba, comma = false) => (c.a < 1 ? (comma ? `, ${num(c.a, 3)}` : ` / ${num(c.a, 3)}`) : '');
const rnd = (v: number) => Math.round(clamp(v, 0, 255));

export function rgbString(c: Rgba): string {
  return c.a < 1 ? `rgba(${rnd(c.r)}, ${rnd(c.g)}, ${rnd(c.b)}${aPart(c, true)})` : `rgb(${rnd(c.r)}, ${rnd(c.g)}, ${rnd(c.b)})`;
}
export function hslString(c: Rgba): string {
  const { h, s, l } = rgbToHsl(c);
  return c.a < 1 ? `hsla(${num(h, 0)}, ${num(s, 0)}%, ${num(l, 0)}%${aPart(c, true)})` : `hsl(${num(h, 0)}, ${num(s, 0)}%, ${num(l, 0)}%)`;
}
export function hwbString(c: Rgba): string {
  const { h, w, b } = rgbToHwb(c);
  return `hwb(${num(h, 0)} ${num(w, 0)}% ${num(b, 0)}%${aPart(c)})`;
}
export function hsvString(c: Rgba): string {
  const { h, s, v } = rgbToHsv(c);
  return `hsv(${num(h, 0)}, ${num(s, 0)}%, ${num(v, 0)}%)`;
}
export function cmykString(c: Rgba): string {
  const { c: C, m, y, k } = rgbToCmyk(c);
  return `cmyk(${num(C, 0)}%, ${num(m, 0)}%, ${num(y, 0)}%, ${num(k, 0)}%)`;
}
export function oklabString(c: Rgba): string {
  const { l, a, b } = rgbToOklab(c);
  return `oklab(${num(l * 100, 2)}% ${num(a, 4)} ${num(b, 4)}${aPart(c)})`;
}
export function oklchString(c: Rgba): string {
  const { l, c: ch, h } = rgbToOklch(c);
  return `oklch(${num(l * 100, 2)}% ${num(ch, 4)} ${num(h, 2)}${aPart(c)})`;
}

/** Short CSS for a colour: hex when opaque, rgba() otherwise. */
export const css = (c: Rgba) => (c.a < 1 ? rgbString(c) : toHex(c));

// ---------- contrast and mixing ----------

/** WCAG 2.x relative luminance. */
export const luminance = (c: { r: number; g: number; b: number }) => 0.2126 * toLinear(c.r) + 0.7152 * toLinear(c.g) + 0.0722 * toLinear(c.b);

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

/** Lighten (amount > 0) or darken (< 0) by HSL lightness points. */
export function shiftLightness(c: Rgba, amount: number): Rgba {
  const h = rgbToHsl(c);
  return { ...hslToRgb({ ...h, l: clamp(h.l + amount, 0, 100) }), a: c.a };
}

/** Closest CSS named colour by OKLab distance, with that distance (0 = exact). */
export function nearestName(c: Rgba): { name: string; hex: string; distance: number } {
  const p = rgbToOklab(c);
  let best = { name: 'black', hex: '#000000', distance: Infinity };
  for (const [name, hex] of namedColors()) {
    const q = rgbToOklab(parseHex(hex.slice(1))!);
    const d = Math.hypot(p.l - q.l, p.a - q.a, p.b - q.b);
    if (d < best.distance) best = { name, hex, distance: d };
  }
  return best;
}
