// Pixel difference between two images of the same size.
import { luma, type Img } from '../image-effects/ops';

export interface Diff {
  img: Img;          // faded copy of A with changed pixels in red
  changed: number;   // pixels whose largest channel difference exceeds the tolerance
  total: number;
  mae: number;       // mean absolute difference per channel (RGBA), 0–255
  psnr: number;      // dB; Infinity when identical
  similarity: number; // 1 − mae / 255
}

export function diffImages(a: Img, b: Img, tolerance = 0): Diff {
  if (a.width !== b.width || a.height !== b.height) throw new Error('Images must be the same size.');
  const n = a.width * a.height, A = a.data, B = b.data, out = new Uint8ClampedArray(A.length);
  let changed = 0, abs = 0, sq = 0;
  for (let i = 0; i < A.length; i += 4) {
    let max = 0;
    for (let c = 0; c < 4; c++) { const d = Math.abs(A[i + c] - B[i + c]); abs += d; sq += d * d; if (d > max) max = d; }
    if (max > tolerance) {
      changed++;
      out[i] = 230; out[i + 1] = 0; out[i + 2] = 70;
    } else {
      out[i] = out[i + 1] = out[i + 2] = 255 - (255 - luma(A[i], A[i + 1], A[i + 2])) * 0.3;
    }
    out[i + 3] = 255;
  }
  const mae = n ? abs / (n * 4) : 0, mse = n ? sq / (n * 4) : 0;
  return { img: { data: out, width: a.width, height: a.height }, changed, total: n, mae, psnr: mse ? 10 * Math.log10((255 * 255) / mse) : Infinity, similarity: 1 - mae / 255 };
}

/** Size to compare at: A's size, scaled down to at most `max` pixels. */
export function compareSize(w: number, h: number, max = 4_000_000): { w: number; h: number } {
  const k = Math.min(1, Math.sqrt(max / (w * h)));
  return { w: Math.max(1, Math.round(w * k)), h: Math.max(1, Math.round(h * k)) };
}
