// Sizing, timing and loop maths for the GIF maker. The encoder itself lives in encode.ts (worker only).

export type Fit = 'contain' | 'cover' | 'stretch';
export type Loop = 'forever' | 'once' | 'count';
export type Item = { id: number; file: File; bmp: ImageBitmap };

export const MAX_SIDE = 1000;
export const MAX_FRAMES = 300;
export const MAX_INPUT_PIXELS = 50_000_000;

/** Output size: the requested width, the first image's aspect ratio, both sides capped at MAX_SIDE. */
export function outputSize(srcW: number, srcH: number, width: number): { w: number; h: number } {
  let w = Math.round(Math.min(MAX_SIDE, Math.max(16, width || srcW)));
  let h = Math.max(1, Math.round((w * srcH) / srcW));
  if (h > MAX_SIDE) { w = Math.max(1, Math.round((w * MAX_SIDE) / h)); h = MAX_SIDE; }
  return { w, h };
}

/** Where to draw a source image inside the output frame. */
export function fitRect(sw: number, sh: number, ow: number, oh: number, fit: Fit): { x: number; y: number; w: number; h: number } {
  if (fit === 'stretch') return { x: 0, y: 0, w: ow, h: oh };
  const k = fit === 'contain' ? Math.min(ow / sw, oh / sh) : Math.max(ow / sw, oh / sh);
  const w = sw * k, h = sh * k;
  return { x: (ow - w) / 2, y: (oh - h) / 2, w, h };
}

/** gifenc's `repeat`: -1 = no loop extension (plays once), 0 = forever, n = n extra plays. */
export function repeatFor(loop: Loop, plays: number): number {
  if (loop === 'forever') return 0;
  if (loop === 'once') return -1;
  const n = Math.round(plays);
  return n <= 1 ? -1 : Math.min(65535, n - 1);
}

export function validateDelay(ms: number): string | null {
  if (!Number.isFinite(ms)) return 'Enter a delay in milliseconds';
  if (ms < 20) return 'Use at least 20 ms; browsers slow shorter delays down to 100 ms';
  if (ms > 60000) return 'Use at most 60,000 ms (one minute)';
  return null;
}

/** GIF stores delays in hundredths of a second. */
export const gifDelay = (ms: number) => Math.round(ms / 10) * 10;

export function validatePlays(n: number): string | null {
  if (!Number.isInteger(n) || n < 1) return 'Enter a whole number of plays, 1 or more';
  if (n > 65536) return 'At most 65,536 plays';
  return null;
}

/** Every k-th pixel of all frames, so a shared palette sees every frame without quantising megabytes. */
export function samplePixels(frames: Uint8ClampedArray[], max: number): Uint8ClampedArray {
  const total = frames.reduce((t, f) => t + f.length / 4, 0);
  const step = Math.max(1, Math.ceil(total / max));
  const out = new Uint8ClampedArray(Math.ceil(total / step) * 4 + 4 * frames.length);
  let o = 0;
  for (const f of frames) for (let i = 0; i < f.length / 4; i += step) { out.set(f.subarray(i * 4, i * 4 + 4), o); o += 4; }
  return out.subarray(0, o);
}

/** Move an item one place up (-1) or down (+1); returns a new array. */
export function move<T>(arr: T[], i: number, dir: -1 | 1): T[] {
  const j = i + dir;
  if (i < 0 || i >= arr.length || j < 0 || j >= arr.length) return arr;
  const out = arr.slice();
  [out[i], out[j]] = [out[j], out[i]];
  return out;
}
