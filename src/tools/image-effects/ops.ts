/**
 * Pixel operations for the image tools (B10 effects, redaction, and the photo editor).
 *
 * Every op is pure: it takes an `Img` (RGBA bytes + size; a canvas `ImageData` qualifies) and
 * returns a NEW `Img`. Inputs are never modified. No DOM, so everything runs in a worker.
 * Alpha is kept unless a function says otherwise. Edges are handled by clamping coordinates.
 *
 *   Basics      img(w, h, fill?)  clone(a)  crop(a, rect)  paste(dst, src, x, y)  fillRect(a, rect, rgba)
 *               mix(a, b, t)            t = 0 → a, 1 → b (same size)
 *               luma(r, g, b)           Rec. 709 weights, 0–255
 *   Tables      lut(a, table | [r, g, b] tables)     per-channel 256-entry lookup
 *               matrix(a, m3x3, linear?)              RGB matrix, optionally in linear light
 *   Colour      grayscale  sepia  invert  brightness(-1..1)  contrast(-1..1)  saturation(-1..1)
 *               exposure(stops)  gamma(g > 0, > 1 brightens)  temperature(-1..1)  tint(-1..1)
 *               hueRotate(deg)  colorize(hueDeg, sat 0..1)  duotone(dark, light)
 *               posterize(levels ≥ 2)  threshold(0..255)  solarize(0..255)  tones(shadows, highlights -1..1)
 *   Neighbours  convolve(a, kernel, {bias, gray})  blur(a, radiusPx)  sharpen(a, amount, radiusPx)
 *               emboss(a, depth)  sobel(a, darkLines?)  sketch(a, radiusPx)
 *   Stylise     pixelate(a, blockPx)  mosaic(a, cols, rows)  halftone(a, cellPx, colour?)  vignette(a, amount 0..1, size 0..1)
 *               grain(a, amount 0..1, seed)
 */

export interface Img { data: Uint8ClampedArray; width: number; height: number }
export interface Rect { x: number; y: number; w: number; h: number }
export type RGB = [number, number, number];

export const luma = (r: number, g: number, b: number) => 0.2126 * r + 0.7152 * g + 0.0722 * b;

export function img(width: number, height: number, fill: [number, number, number, number] = [0, 0, 0, 0]): Img {
  const w = Math.max(1, Math.round(width)), h = Math.max(1, Math.round(height));
  const data = new Uint8ClampedArray(w * h * 4);
  if (fill.some((v) => v)) for (let i = 0; i < data.length; i += 4) data.set(fill, i);
  return { data, width: w, height: h };
}

export const clone = (a: Img): Img => ({ data: new Uint8ClampedArray(a.data), width: a.width, height: a.height });

/** Rectangle clipped to the image, whole pixels. Null when nothing is left. */
export function clipRect(r: Rect, W: number, H: number): Rect | null {
  const x0 = Math.max(0, Math.floor(r.x)), y0 = Math.max(0, Math.floor(r.y));
  const x1 = Math.min(W, Math.ceil(r.x + r.w)), y1 = Math.min(H, Math.ceil(r.y + r.h));
  return x1 > x0 && y1 > y0 ? { x: x0, y: y0, w: x1 - x0, h: y1 - y0 } : null;
}

export function crop(a: Img, r: Rect): Img {
  const c = clipRect(r, a.width, a.height);
  if (!c) return img(1, 1);
  const out = img(c.w, c.h);
  for (let y = 0; y < c.h; y++) {
    const s = ((c.y + y) * a.width + c.x) * 4;
    out.data.set(a.data.subarray(s, s + c.w * 4), y * c.w * 4);
  }
  return out;
}

/** dst with src copied over it (replacing pixels, alpha included) at (x, y). */
export function paste(dst: Img, src: Img, x: number, y: number): Img {
  const out = clone(dst);
  x = Math.round(x); y = Math.round(y);
  for (let sy = 0; sy < src.height; sy++) {
    const dy = y + sy;
    if (dy < 0 || dy >= dst.height) continue;
    const sx0 = Math.max(0, -x), sx1 = Math.min(src.width, dst.width - x);
    if (sx1 <= sx0) continue;
    out.data.set(src.data.subarray((sy * src.width + sx0) * 4, (sy * src.width + sx1) * 4), (dy * dst.width + x + sx0) * 4);
  }
  return out;
}

export function fillRect(a: Img, r: Rect, rgba: [number, number, number, number]): Img {
  const out = clone(a);
  const c = clipRect(r, a.width, a.height);
  if (!c) return out;
  for (let y = c.y; y < c.y + c.h; y++) for (let x = c.x; x < c.x + c.w; x++) out.data.set(rgba, (y * a.width + x) * 4);
  return out;
}

export function mix(a: Img, b: Img, t: number): Img {
  if (t >= 1) return clone(b);
  if (t <= 0) return clone(a);
  const out = clone(a), d = out.data, s = b.data;
  for (let i = 0; i < d.length; i++) d[i] = d[i] + (s[i] - d[i]) * t;
  return out;
}

/* ---------------- Tables ---------------- */

const table = (f: (v: number) => number) => {
  const t = new Uint8ClampedArray(256);
  for (let v = 0; v < 256; v++) t[v] = Math.round(f(v));
  return t;
};

/** Per-channel lookup on RGB (alpha untouched). One table for all three or one each. */
export function lut(a: Img, t: Uint8ClampedArray | [Uint8ClampedArray, Uint8ClampedArray, Uint8ClampedArray]): Img {
  const [tr, tg, tb] = t instanceof Uint8ClampedArray ? [t, t, t] : t;
  const out = clone(a), d = out.data;
  for (let i = 0; i < d.length; i += 4) { d[i] = tr[d[i]]; d[i + 1] = tg[d[i + 1]]; d[i + 2] = tb[d[i + 2]]; }
  return out;
}

const TO_LIN = new Float32Array(256).map((_, v) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
const LIN_STEPS = 4096;
const FROM_LIN = new Uint8ClampedArray(LIN_STEPS + 1).map((_, i) => {
  const c = i / LIN_STEPS;
  return Math.round(255 * (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055));
});
/** sRGB byte → linear 0..1 and back (exposure, colour-vision simulation). */
export const toLinear = (v: number) => TO_LIN[v];
export const fromLinear = (c: number) => FROM_LIN[Math.round(Math.min(1, Math.max(0, c)) * LIN_STEPS)];

/** out = m · rgb, m row-major 3×3. With `linear`, the maths happens in linear light. */
export function matrix(a: Img, m: number[], linear = false): Img {
  const out = clone(a), d = out.data;
  for (let i = 0; i < d.length; i += 4) {
    if (linear) {
      const r = TO_LIN[d[i]], g = TO_LIN[d[i + 1]], b = TO_LIN[d[i + 2]];
      d[i] = fromLinear(m[0] * r + m[1] * g + m[2] * b);
      d[i + 1] = fromLinear(m[3] * r + m[4] * g + m[5] * b);
      d[i + 2] = fromLinear(m[6] * r + m[7] * g + m[8] * b);
    } else {
      const r = d[i], g = d[i + 1], b = d[i + 2];
      d[i] = m[0] * r + m[1] * g + m[2] * b;
      d[i + 1] = m[3] * r + m[4] * g + m[5] * b;
      d[i + 2] = m[6] * r + m[7] * g + m[8] * b;
    }
  }
  return out;
}

/* ---------------- Colour ---------------- */

export const grayscale = (a: Img) => matrix(a, [0.2126, 0.7152, 0.0722, 0.2126, 0.7152, 0.0722, 0.2126, 0.7152, 0.0722]);
export const sepia = (a: Img) => matrix(a, [0.393, 0.769, 0.189, 0.349, 0.686, 0.168, 0.272, 0.534, 0.131]);
export const invert = (a: Img) => lut(a, table((v) => 255 - v));
export const brightness = (a: Img, amount: number) => lut(a, table((v) => v + amount * 255));
/** -1 flattens to mid-grey, 0 unchanged, toward 1 steeper (capped at ×100). */
export function contrast(a: Img, amount: number): Img {
  const f = amount >= 0 ? 1 / Math.max(0.01, 1 - amount) : 1 + Math.max(-1, amount);
  return lut(a, table((v) => (v - 127.5) * f + 127.5));
}
/** -1 grey, 0 unchanged, 1 doubles saturation (CSS saturate() matrix). */
export function saturation(a: Img, amount: number): Img {
  const s = 1 + amount;
  return matrix(a, [
    0.213 + 0.787 * s, 0.715 - 0.715 * s, 0.072 - 0.072 * s,
    0.213 - 0.213 * s, 0.715 + 0.285 * s, 0.072 - 0.072 * s,
    0.213 - 0.213 * s, 0.715 - 0.715 * s, 0.072 + 0.928 * s,
  ]);
}
export const exposure = (a: Img, stops: number) => lut(a, table((v) => fromLinear(TO_LIN[v] * 2 ** stops)));
export const gamma = (a: Img, g: number) => lut(a, table((v) => 255 * (v / 255) ** (1 / Math.max(0.01, g))));
/** Warm (+) or cool (−): red up and blue down by up to 40 levels. */
export const temperature = (a: Img, amount: number) =>
  lut(a, [table((v) => v + 40 * amount), table((v) => v), table((v) => v - 40 * amount)]);
/** Magenta (+) or green (−). */
export const tint = (a: Img, amount: number) => lut(a, [table((v) => v), table((v) => v - 40 * amount), table((v) => v)]);

/** CSS hue-rotate() matrix: keeps luminance roughly, greys stay grey. */
export function hueRotate(a: Img, deg: number): Img {
  const t = (deg * Math.PI) / 180, c = Math.cos(t), s = Math.sin(t);
  return matrix(a, [
    0.213 + c * 0.787 - s * 0.213, 0.715 - c * 0.715 - s * 0.715, 0.072 - c * 0.072 + s * 0.928,
    0.213 - c * 0.213 + s * 0.143, 0.715 + c * 0.285 + s * 0.14, 0.072 - c * 0.072 - s * 0.283,
    0.213 - c * 0.213 - s * 0.787, 0.715 - c * 0.715 + s * 0.715, 0.072 + c * 0.928 + s * 0.072,
  ]);
}

function hsl(h: number, s: number, l: number): RGB {
  const k = (n: number) => (n + h / 30) % 12;
  const q = s * Math.min(l, 1 - l);
  const f = (n: number) => 255 * (l - q * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1)));
  return [f(0), f(8), f(4)];
}

/** One hue for everything: each pixel's lightness is kept, hue and saturation are set. */
export function colorize(a: Img, hueDeg: number, sat: number): Img {
  const tabs: [Uint8ClampedArray, Uint8ClampedArray, Uint8ClampedArray] = [new Uint8ClampedArray(256), new Uint8ClampedArray(256), new Uint8ClampedArray(256)];
  const h = ((hueDeg % 360) + 360) % 360, s = Math.min(1, Math.max(0, sat));
  for (let v = 0; v < 256; v++) { const c = hsl(h, s, v / 255); tabs[0][v] = c[0]; tabs[1][v] = c[1]; tabs[2][v] = c[2]; }
  return byLuma(a, tabs);
}

/** Map each pixel's luma through three tables. */
function byLuma(a: Img, [tr, tg, tb]: [Uint8ClampedArray, Uint8ClampedArray, Uint8ClampedArray]): Img {
  const out = clone(a), d = out.data;
  for (let i = 0; i < d.length; i += 4) {
    const l = Math.round(luma(d[i], d[i + 1], d[i + 2]));
    d[i] = tr[l]; d[i + 1] = tg[l]; d[i + 2] = tb[l];
  }
  return out;
}

/** Shadows take the dark colour, highlights the light one, with a straight ramp between. */
export function duotone(a: Img, dark: RGB, light: RGB): Img {
  const ramp = (c: number) => table((l) => dark[c] + ((light[c] - dark[c]) * l) / 255);
  return byLuma(a, [ramp(0), ramp(1), ramp(2)]);
}

export function posterize(a: Img, levels: number): Img {
  const n = Math.max(2, Math.min(256, Math.round(levels))), step = 255 / (n - 1);
  return lut(a, table((v) => Math.round(v / step) * step));
}

/** Black or white by luma: at or above `level` is white. */
export function threshold(a: Img, level: number): Img {
  const w = table((l) => (l >= level ? 255 : 0));
  return byLuma(a, [w, w, w]);
}

/** Values above the threshold are inverted (the darkroom "Sabattier" look). */
export const solarize = (a: Img, t: number) => lut(a, table((v) => (v > t ? 255 - v : v)));

/** Lift (+) or deepen (−) shadows and highlights separately, by up to 80 levels. */
export function tones(a: Img, shadows: number, highlights: number): Img {
  const add = new Float32Array(256).map((_, l) => { const x = l / 255; return 80 * (shadows * (1 - x) ** 2 + highlights * x * x); });
  const out = clone(a), d = out.data;
  for (let i = 0; i < d.length; i += 4) {
    const k = add[Math.round(luma(d[i], d[i + 1], d[i + 2]))];
    d[i] += k; d[i + 1] += k; d[i + 2] += k;
  }
  return out;
}

/* ---------------- Neighbourhood ---------------- */

/** Square kernel (odd size), edges clamped. `gray` works on luma; `bias` is added after. */
export function convolve(a: Img, kernel: number[], { bias = 0, gray = false } = {}): Img {
  const n = Math.round(Math.sqrt(kernel.length)), r = (n - 1) / 2;
  const { width: W, height: H } = a, s = gray ? grayscale(a).data : a.data;
  const out = clone(a), d = out.data;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let sr = 0, sg = 0, sb = 0;
    for (let ky = 0; ky < n; ky++) {
      const yy = Math.min(H - 1, Math.max(0, y + ky - r));
      for (let kx = 0; kx < n; kx++) {
        const w = kernel[ky * n + kx];
        if (!w) continue;
        const p = (yy * W + Math.min(W - 1, Math.max(0, x + kx - r))) * 4;
        sr += w * s[p]; sg += w * s[p + 1]; sb += w * s[p + 2];
      }
    }
    const o = (y * W + x) * 4;
    d[o] = sr + bias; d[o + 1] = sg + bias; d[o + 2] = sb + bias;
  }
  return out;
}

/** One running-sum box blur pass along x (dx=1) or y, all four channels. */
function boxPass(src: Uint8ClampedArray, dst: Uint8ClampedArray, W: number, H: number, r: number, horizontal: boolean) {
  const len = horizontal ? W : H, lines = horizontal ? H : W, n = 2 * r + 1;
  const at = (line: number, i: number) => (horizontal ? (line * W + i) : (i * W + line)) * 4;
  for (let line = 0; line < lines; line++) {
    for (let c = 0; c < 4; c++) {
      let sum = 0;
      for (let k = -r; k <= r; k++) sum += src[at(line, Math.min(len - 1, Math.max(0, k))) + c];
      for (let i = 0; i < len; i++) {
        dst[at(line, i) + c] = sum / n;
        sum += src[at(line, Math.min(len - 1, i + r + 1)) + c] - src[at(line, Math.max(0, i - r)) + c];
      }
    }
  }
}

/** Near-Gaussian blur (three box passes each way); radius in pixels, 0 = copy. */
export function blur(a: Img, radius: number): Img {
  const r = Math.max(0, Math.round(radius));
  const out = clone(a);
  if (!r) return out;
  const tmp = new Uint8ClampedArray(a.data.length);
  for (let pass = 0; pass < 3; pass++) {
    boxPass(out.data, tmp, a.width, a.height, r, true);
    boxPass(tmp, out.data, a.width, a.height, r, false);
  }
  return out;
}

/** Unsharp mask: original + amount × (original − blurred). */
export function sharpen(a: Img, amount: number, radius: number): Img {
  const b = blur(a, radius).data, out = clone(a), d = out.data;
  for (let i = 0; i < d.length; i += 4) for (let c = 0; c < 3; c++) d[i + c] = d[i + c] + amount * (d[i + c] - b[i + c]);
  return out;
}

/** Grey relief lit from the top left; flat areas become mid-grey. */
export const emboss = (a: Img, depth = 1) => convolve(a, [-2, -1, 0, -1, 0, 1, 0, 1, 2].map((k) => k * depth), { bias: 128, gray: true });

/** Sobel edge magnitude on luma, light edges on black (or dark lines on white). */
export function sobel(a: Img, darkLines = false): Img {
  const { width: W, height: H } = a, out = clone(a), d = out.data;
  const L = new Float32Array(W * H);
  for (let i = 0; i < L.length; i++) L[i] = luma(a.data[i * 4], a.data[i * 4 + 1], a.data[i * 4 + 2]);
  const at = (x: number, y: number) => L[Math.min(H - 1, Math.max(0, y)) * W + Math.min(W - 1, Math.max(0, x))];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const gx = at(x + 1, y - 1) + 2 * at(x + 1, y) + at(x + 1, y + 1) - at(x - 1, y - 1) - 2 * at(x - 1, y) - at(x - 1, y + 1);
    const gy = at(x - 1, y + 1) + 2 * at(x, y + 1) + at(x + 1, y + 1) - at(x - 1, y - 1) - 2 * at(x, y - 1) - at(x + 1, y - 1);
    const m = Math.min(255, Math.hypot(gx, gy)), v = darkLines ? 255 - m : m, o = (y * W + x) * 4;
    d[o] = d[o + 1] = d[o + 2] = v;
  }
  return out;
}

/** Pencil sketch: grey, colour-dodged with its own blurred negative. Flat areas go white. */
export function sketch(a: Img, radius: number): Img {
  const g = grayscale(a), b = blur(invert(g), radius).data, out = clone(g), d = out.data;
  for (let i = 0; i < d.length; i += 4) {
    const v = d[i], m = b[i];
    d[i] = d[i + 1] = d[i + 2] = m >= 255 ? 255 : Math.min(255, (v * 255) / (255 - m));
  }
  return out;
}

/* ---------------- Stylise ---------------- */

/** Each block × block square becomes its average colour (edge blocks average what's there). */
export function pixelate(a: Img, block: number): Img {
  const n = Math.max(1, Math.round(block)), { width: W, height: H } = a, out = clone(a), d = out.data, s = a.data;
  for (let by = 0; by < H; by += n) for (let bx = 0; bx < W; bx += n) {
    const x1 = Math.min(W, bx + n), y1 = Math.min(H, by + n), sum = [0, 0, 0, 0];
    for (let y = by; y < y1; y++) for (let x = bx; x < x1; x++) { const p = (y * W + x) * 4; for (let c = 0; c < 4; c++) sum[c] += s[p + c]; }
    const cnt = (x1 - bx) * (y1 - by), avg = sum.map((v) => Math.round(v / cnt));
    for (let y = by; y < y1; y++) for (let x = bx; x < x1; x++) d.set(avg, (y * W + x) * 4);
  }
  return out;
}

/** cols × rows evenly sized cells (sizes differ by at most 1 px), each its average colour. */
export function mosaic(a: Img, cols: number, rows: number): Img {
  const { width: W, height: H } = a, out = clone(a), d = out.data, s = a.data;
  const nx = Math.min(W, Math.max(1, Math.round(cols))), ny = Math.min(H, Math.max(1, Math.round(rows)));
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const x0 = Math.floor((i * W) / nx), x1 = Math.floor(((i + 1) * W) / nx), y0 = Math.floor((j * H) / ny), y1 = Math.floor(((j + 1) * H) / ny);
    const sum = [0, 0, 0, 0];
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const p = (y * W + x) * 4; for (let c = 0; c < 4; c++) sum[c] += s[p + c]; }
    const cnt = (x1 - x0) * (y1 - y0), avg = sum.map((v) => Math.round(v / cnt));
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) d.set(avg, (y * W + x) * 4);
  }
  return out;
}

/** Print-style dots on white: one dot per cell, area proportional to the cell's darkness. */
export function halftone(a: Img, cell: number, colour = false): Img {
  const n = Math.max(2, Math.round(cell)), { width: W, height: H } = a, out = img(W, H, [255, 255, 255, 255]), d = out.data, s = a.data;
  for (let by = 0; by < H; by += n) for (let bx = 0; bx < W; bx += n) {
    const x1 = Math.min(W, bx + n), y1 = Math.min(H, by + n), sum = [0, 0, 0, 0];
    for (let y = by; y < y1; y++) for (let x = bx; x < x1; x++) { const p = (y * W + x) * 4; for (let c = 0; c < 4; c++) sum[c] += s[p + c]; }
    const cnt = (x1 - bx) * (y1 - by), [r, g, b, al] = sum.map((v) => v / cnt);
    // Transparent counts as paper; full black covers the whole cell (radius reaches the corners).
    const dark = (1 - luma(r, g, b) / 255) * (al / 255);
    const rad = (n / 2) * Math.SQRT2 * Math.sqrt(dark), cx = bx + n / 2, cy = by + n / 2;
    const ink = colour ? [r, g, b] : [0, 0, 0];
    for (let y = by; y < y1; y++) for (let x = bx; x < x1; x++) {
      const cover = Math.min(1, Math.max(0, rad - Math.hypot(x + 0.5 - cx, y + 0.5 - cy) + 0.5));
      if (!cover) continue;
      const p = (y * W + x) * 4;
      for (let c = 0; c < 3; c++) d[p + c] = 255 + (ink[c] - 255) * cover;
    }
  }
  return out;
}

/** Darken toward the corners. size = the clear centre (0..1 of the half-diagonal). */
export function vignette(a: Img, amount: number, size = 0.5): Img {
  const { width: W, height: H } = a, out = clone(a), d = out.data;
  const cx = W / 2, cy = H / 2, R = Math.hypot(cx, cy) || 1, s = Math.min(0.99, Math.max(0, size));
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const t = Math.min(1, Math.max(0, (Math.hypot(x + 0.5 - cx, y + 0.5 - cy) / R - s) / (1 - s)));
    const f = 1 - amount * t * t * (3 - 2 * t), p = (y * W + x) * 4;
    d[p] *= f; d[p + 1] *= f; d[p + 2] *= f;
  }
  return out;
}

/** Deterministic PRNG (mulberry32), so the same seed gives the same grain on preview and export. */
export function prng(seed: number): () => number {
  let t = seed >>> 0;
  return () => {
    t = (t + 0x6d2b79f5) >>> 0;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

/** Monochrome film grain: the same offset on R, G and B, up to ±64 levels at amount 1. */
export function grain(a: Img, amount: number, seed = 1): Img {
  const rnd = prng(seed), out = clone(a), d = out.data, k = 64 * amount;
  for (let i = 0; i < d.length; i += 4) {
    const n = (rnd() + rnd() - 1) * k;
    d[i] += n; d[i + 1] += n; d[i + 2] += n;
  }
  return out;
}
