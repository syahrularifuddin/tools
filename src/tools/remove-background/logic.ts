// Background removal on raw RGBA pixels. Pure: no DOM, so it runs in a worker and in Node tests.

export type Mode = 'flood' | 'white' | 'chroma' | 'signature';
export type Ink = 'original' | 'black' | 'blue';
export type RGB = [number, number, number];

export interface Opts {
  mode: Mode;
  /** Background (flood/white) or key (chroma) colour. */
  color: RGB;
  /** 0–100: how far from the colour still counts as background. */
  tolerance: number;
  /** 0–100: width of the soft edge beyond the tolerance. */
  feather: number;
  /** Flood only: remove just the background connected to the image edges. */
  contiguous: boolean;
  /** Chroma only: pull the key colour out of the remaining edges. */
  spill: boolean;
  /** Signature: luminance 0–255 above which paper becomes transparent. */
  threshold: number;
  /** Signature: luminance range of the soft edge below the threshold. */
  softness: number;
  ink: Ink;
  crop: boolean;
}

export interface Result { data: Uint8ClampedArray; width: number; height: number; transparent: number }

export const MAX_PIXELS = 50_000_000;

export function hexToRgb(hex: string): RGB | null {
  const m = /^#?([0-9a-f]{6}|[0-9a-f]{3})$/i.exec(hex.trim());
  if (!m) return null;
  const h = m[1].length === 3 ? [...m[1]].map((c) => c + c).join('') : m[1];
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as RGB;
}

export const rgbToHex = (c: RGB) => `#${c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;

const MAX_RGB = Math.sqrt(3) * 255;
/** Euclidean RGB distance scaled to 0 (same) – 100 (black vs white). */
export function rgbDistance(a: RGB, r: number, g: number, b: number): number {
  return (Math.hypot(a[0] - r, a[1] - g, a[2] - b) / MAX_RGB) * 100;
}

const cb = (r: number, g: number, b: number) => -0.168736 * r - 0.331264 * g + 0.5 * b;
const cr = (r: number, g: number, b: number) => 0.5 * r - 0.418688 * g - 0.081312 * b;
const CHROMA_SCALE = 180;
/** Distance in the CbCr plane (brightness ignored, so shadows on the screen still key out), scaled so 100 ≈ opposite hues. */
export function chromaDistance(key: RGB, r: number, g: number, b: number): number {
  return (Math.hypot(cb(...key) - cb(r, g, b), cr(...key) - cr(r, g, b)) / CHROMA_SCALE) * 100;
}

/** Alpha multiplier for a distance: 0 inside the tolerance, ramps to 1 across the feather. */
export function keep(d: number, tolerance: number, feather: number): number {
  if (d <= tolerance) return 0;
  if (feather <= 0 || d >= tolerance + feather) return 1;
  return (d - tolerance) / feather;
}

/** Alpha multiplier for signature ink: 1 for dark ink, 0 for paper, linear across `softness` below the threshold. */
export function inkAlpha(lum: number, threshold: number, softness: number): number {
  if (lum >= threshold) return 0;
  if (softness <= 0 || lum <= threshold - softness) return 1;
  return (threshold - lum) / softness;
}

export const luminance = (r: number, g: number, b: number) => 0.299 * r + 0.587 * g + 0.114 * b;

export function validateSize(w: number, h: number): string | null {
  if (!(w > 0 && h > 0)) return 'This image has no pixels.';
  if (w * h > MAX_PIXELS) return `This image is ${Math.round((w * h) / 1e6)} megapixels; the limit is 50 so it fits in memory.`;
  return null;
}

/** Remove the background. Returns a new RGBA buffer (cropped in signature mode when asked). */
export function removeBackground(src: Uint8ClampedArray, w: number, h: number, o: Opts): Result {
  const out = new Uint8ClampedArray(src);
  const n = w * h;
  const factor = new Float32Array(n).fill(1);

  if (o.mode === 'signature') {
    const ink: RGB | null = o.ink === 'black' ? [0, 0, 0] : o.ink === 'blue' ? [29, 64, 175] : null;
    for (let i = 0; i < n; i++) {
      const p = i * 4;
      factor[i] = inkAlpha(luminance(src[p], src[p + 1], src[p + 2]), o.threshold, o.softness);
      if (ink) { out[p] = ink[0]; out[p + 1] = ink[1]; out[p + 2] = ink[2]; }
    }
  } else if (o.mode === 'chroma') {
    // The key's strongest channel is the one that spills onto edges (green for a green screen).
    const c = o.color.indexOf(Math.max(...o.color));
    for (let i = 0; i < n; i++) {
      const p = i * 4;
      factor[i] = keep(chromaDistance(o.color, src[p], src[p + 1], src[p + 2]), o.tolerance, o.feather);
      if (o.spill && factor[i] > 0) {
        const others = Math.max(src[p + (c + 1) % 3], src[p + (c + 2) % 3]);
        if (out[p + c] > others) out[p + c] = others;
      }
    }
  } else {
    for (let i = 0; i < n; i++) {
      const p = i * 4;
      factor[i] = keep(rgbDistance(o.color, src[p], src[p + 1], src[p + 2]), o.tolerance, o.feather);
    }
    if (o.contiguous) {
      // Only background reachable from the border is removed; matching colour inside the subject stays.
      const seen = new Uint8Array(n);
      const stack: number[] = [];
      const push = (i: number) => { if (!seen[i] && factor[i] < 1) { seen[i] = 1; stack.push(i); } };
      for (let x = 0; x < w; x++) { push(x); push((h - 1) * w + x); }
      for (let y = 0; y < h; y++) { push(y * w); push(y * w + w - 1); }
      while (stack.length) {
        const i = stack.pop()!;
        const x = i % w;
        if (x > 0) push(i - 1);
        if (x < w - 1) push(i + 1);
        if (i >= w) push(i - w);
        if (i < n - w) push(i + w);
      }
      for (let i = 0; i < n; i++) if (!seen[i]) factor[i] = 1;
    }
  }

  let transparent = 0;
  for (let i = 0; i < n; i++) {
    const a = Math.round(src[i * 4 + 3] * factor[i]);
    out[i * 4 + 3] = a;
    if (a === 0) transparent++;
  }

  if (o.mode === 'signature' && o.crop) {
    const box = alphaBounds(out, w, h, 8);
    if (box && (box.w < w || box.h < h)) {
      const c = cropRgba(out, w, box);
      return { ...c, transparent: countTransparent(c.data) };
    }
  }
  return { data: out, width: w, height: h, transparent };
}

/** Bounding box of pixels with alpha > 0, grown by `pad` and clamped to the image. Null when everything is transparent. */
export function alphaBounds(px: Uint8ClampedArray, w: number, h: number, pad = 0): { x: number; y: number; w: number; h: number } | null {
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (px[(y * w + x) * 4 + 3] > 0) {
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
  }
  if (x1 < 0) return null;
  x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad);
  x1 = Math.min(w - 1, x1 + pad); y1 = Math.min(h - 1, y1 + pad);
  return { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}

export function cropRgba(px: Uint8ClampedArray, w: number, b: { x: number; y: number; w: number; h: number }): { data: Uint8ClampedArray; width: number; height: number } {
  const data = new Uint8ClampedArray(b.w * b.h * 4);
  for (let y = 0; y < b.h; y++) data.set(px.subarray(((b.y + y) * w + b.x) * 4, ((b.y + y) * w + b.x + b.w) * 4), y * b.w * 4);
  return { data, width: b.w, height: b.h };
}

function countTransparent(px: Uint8ClampedArray): number {
  let t = 0;
  for (let i = 3; i < px.length; i += 4) if (px[i] === 0) t++;
  return t;
}
