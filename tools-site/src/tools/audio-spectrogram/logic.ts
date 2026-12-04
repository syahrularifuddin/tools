// Spectrogram: Hann-windowed short-time Fourier transform with our own radix-2 FFT, mapped to
// colours. Pure functions; the heavy part runs in worker.ts.

export const FFT_SIZES = [512, 1024, 2048, 4096] as const;
export const MAX_COLS = 1600;
export const MAX_ROWS = 512;
/** Lowest frequency drawn on the log axis. */
export const LOG_MIN_HZ = 20;

/** In-place iterative radix-2 FFT. `re.length` must be a power of two. */
export function fft(re: Float64Array, im: Float64Array): void {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (-2 * Math.PI) / len, wr = Math.cos(ang), wi = Math.sin(ang), half = len >> 1;
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let k = 0; k < half; k++) {
        const a = i + k, b = a + half;
        const tr = re[b] * cr - im[b] * ci, ti = re[b] * ci + im[b] * cr;
        re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti;
        const nr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = nr;
      }
    }
  }
}

/** Periodic Hann window (the STFT-friendly form). */
export function hann(n: number): Float64Array {
  const w = new Float64Array(n);
  for (let i = 0; i < n; i++) w[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n);
  return w;
}

export type MapName = 'heat' | 'viridis' | 'ocean' | 'grey';
const STOPS: Record<MapName, [number, number, number][]> = {
  heat: [[0, 0, 0], [70, 10, 110], [190, 30, 70], [245, 120, 20], [255, 225, 80], [255, 255, 255]],
  viridis: [[68, 1, 84], [59, 82, 139], [33, 145, 140], [94, 201, 98], [253, 231, 37]],
  ocean: [[4, 8, 30], [12, 50, 120], [20, 130, 170], [110, 210, 210], [235, 255, 250]],
  grey: [[0, 0, 0], [255, 255, 255]],
};

/** 256-entry RGB lookup table for a colour map (index 0 = quietest). */
export function colourLut(name: MapName): Uint8Array {
  const stops = STOPS[name] ?? STOPS.heat, lut = new Uint8Array(256 * 3), last = stops.length - 1;
  for (let i = 0; i < 256; i++) {
    const t = (i / 255) * last, k = Math.min(last - 1, Math.floor(t)), f = t - k;
    for (let c = 0; c < 3; c++) lut[i * 3 + c] = Math.round(stops[k][c] + (stops[k + 1][c] - stops[k][c]) * f);
  }
  return lut;
}

/** Frequency at the bottom (0) and top (1) of the picture, linear or log. */
export function rowFreq(frac: number, nyquist: number, log: boolean): number {
  return log ? LOG_MIN_HZ * (nyquist / LOG_MIN_HZ) ** frac : frac * nyquist;
}

export interface SpecReq { samples: Float32Array; rate: number; fftSize: number; log: boolean; range: number; map: MapName }
export interface SpecRes { width: number; height: number; pixels: Uint8ClampedArray; nyquist: number; binHz: number; stepSec: number }

/** Magnitude spectrum (dBFS, a full-scale sine reads 0 dB) of `n` samples starting at `start` (zero-padded outside). */
export function frameDb(x: Float32Array, start: number, w: Float64Array, re: Float64Array, im: Float64Array, out: Float64Array): void {
  const n = w.length;
  let wsum = 0;
  for (let i = 0; i < n; i++) { const j = start + i; re[i] = j >= 0 && j < x.length ? x[j] * w[i] : 0; im[i] = 0; wsum += w[i]; }
  fft(re, im);
  const k = 2 / wsum;
  for (let b = 0; b < out.length; b++) { const m = Math.hypot(re[b], im[b]) * k; out[b] = m > 1e-12 ? 20 * Math.log10(m) : -240; }
}

export function spectrogram(r: SpecReq): SpecRes {
  const N = r.fftSize, x = r.samples, n = x.length;
  const width = Math.min(MAX_COLS, Math.max(1, Math.ceil(n / 64))), height = Math.min(MAX_ROWS, N / 2);
  const nyquist = r.rate / 2, binHz = r.rate / N, bins = N / 2 + 1, hop = n / width;
  const w = hann(N), re = new Float64Array(N), im = new Float64Array(N), db = new Float64Array(bins);
  const lut = colourLut(r.map), pixels = new Uint8ClampedArray(width * height * 4);
  // Bin range for each row, top row = highest frequency.
  const lo = new Int32Array(height), hi = new Int32Array(height);
  for (let y = 0; y < height; y++) {
    const f0 = rowFreq((height - 1 - y) / height, nyquist, r.log), f1 = rowFreq((height - y) / height, nyquist, r.log);
    lo[y] = Math.min(bins - 1, Math.round(f0 / binHz)); hi[y] = Math.max(lo[y], Math.min(bins - 1, Math.round(f1 / binHz)));
  }
  const range = Math.max(10, r.range);
  for (let c = 0; c < width; c++) {
    frameDb(x, Math.round((c + 0.5) * hop - N / 2), w, re, im, db);
    for (let y = 0; y < height; y++) {
      let m = -Infinity;
      for (let b = lo[y]; b <= hi[y]; b++) if (db[b] > m) m = db[b];
      const v = Math.round(Math.min(1, Math.max(0, (m + range) / range)) * 255), p = (y * width + c) * 4;
      pixels[p] = lut[v * 3]; pixels[p + 1] = lut[v * 3 + 1]; pixels[p + 2] = lut[v * 3 + 2]; pixels[p + 3] = 255;
    }
  }
  return { width, height, pixels, nyquist, binHz, stepSec: hop / r.rate };
}

/** "440 Hz", "12.5 kHz" */
export const fmtHz = (f: number) => (f >= 1000 ? `${Math.round(f / 100) / 10} kHz` : `${Math.round(f)} Hz`);
