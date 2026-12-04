// Time-stretch without changing pitch (WSOLA: waveform-similarity overlap-add) and pitch shift
// without changing length (stretch, then resample back). Runs in worker.ts.
import { frames, resampleChannel, type Audio } from '../audio-editor/logic';

export const MIN_TEMPO = 0.5;
export const MAX_TEMPO = 2;

/** Best offset in [−D, D] so that x[ideal + δ …] looks most like x[nat …]. Coarse (every 4th) then fine search. */
function bestOffset(x: Float32Array, nat: number, ideal: number, D: number, N: number): number {
  let best = 0, bestScore = -Infinity;
  for (let d = -D; d <= D; d += 4) {
    let s = 0;
    for (let i = 0; i < N; i += 4) s += x[nat + i] * x[ideal + d + i];
    if (s > bestScore) { bestScore = s; best = d; }
  }
  const coarse = best;
  bestScore = -Infinity;
  for (let d = Math.max(-D, coarse - 3); d <= Math.min(D, coarse + 3); d++) {
    let s = 0;
    for (let i = 0; i < N; i += 2) s += x[nat + i] * x[ideal + d + i];
    if (s > bestScore) { bestScore = s; best = d; }
  }
  return best;
}

/** Play `tempo` times faster (0.5–2) at the same pitch. Output length is round(n / tempo). */
export function stretch(a: Audio, tempo: number): Audio {
  const n = frames(a), outLen = Math.round(n / tempo);
  if (tempo === 1 || !n) return { rate: a.rate, channels: a.channels.map((c) => c.slice()) };
  const N = 2 * Math.max(16, Math.round(a.rate * 0.02)), Hs = N / 2, D = Math.max(4, Math.round(a.rate * 0.01));
  const win = new Float32Array(N);
  for (let i = 0; i < N; i++) win[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N);
  // Zero padding on both sides, so every read below stays in range.
  const pad = D + N, len = n + 2 * pad + 2 * N + 2 * D;
  const xs = a.channels.map((c) => { const p = new Float32Array(len); p.set(c, pad); return p; });
  const mono = new Float32Array(len);
  for (const c of xs) for (let i = 0; i < len; i++) mono[i] += c[i];
  const out = a.channels.map(() => new Float32Array(outLen + N)), wsum = new Float32Array(outLen + N);
  let prev = 0;
  for (let k = 0; k * Hs < outLen; k++) {
    const ideal = Math.round(k * Hs * tempo);
    const pos = k === 0 ? 0 : ideal + bestOffset(mono, prev + Hs + pad, ideal + pad, D, N);
    const o = k * Hs;
    for (let c = 0; c < xs.length; c++) {
      const x = xs[c], y = out[c];
      for (let i = 0; i < N; i++) y[o + i] += x[pos + pad + i] * win[i];
    }
    for (let i = 0; i < N; i++) wsum[o + i] += win[i];
    prev = pos;
  }
  return {
    rate: a.rate,
    channels: out.map((y) => { const r = y.subarray(0, outLen); for (let i = 0; i < outLen; i++) if (wsum[i] > 1e-6) r[i] /= wsum[i]; return r.slice(); }),
  };
}

export const pitchFactor = (semitones: number, cents = 0) => 2 ** (semitones / 12 + cents / 1200);

/** Shift the pitch by a factor (2 = one octave up) and keep the duration. */
export function pitchShift(a: Audio, factor: number): Audio {
  if (factor === 1) return stretch(a, 1);
  const n = frames(a), st = stretch(a, 1 / factor);
  return { rate: a.rate, channels: st.channels.map((c) => resampleChannel(c, factor, n)) };
}

export interface Job { audio: Audio; mode: 'tempo' | 'pitch'; amount: number }
export const runJob = (j: Job): Audio => (j.mode === 'pitch' ? pitchShift(j.audio, j.amount) : stretch(j.audio, j.amount));
