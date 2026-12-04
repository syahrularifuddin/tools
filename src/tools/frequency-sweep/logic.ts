// Sine sweep (chirp): the frequency glides from `from` to `to`, linearly or exponentially (log),
// with the phase integrated exactly so the wave never jumps.
import type { Audio } from '../audio-editor/logic';

export type SweepMode = 'linear' | 'log';
export interface Sweep { from: number; to: number; seconds: number; mode: SweepMode; rate: number; amp: number }

export const LIMITS = { minHz: 20, maxHz: 20000, minSec: 0.1, maxSec: 60 };

export function validate(o: Pick<Sweep, 'from' | 'to' | 'seconds'>): string | null {
  const okHz = (f: number) => Number.isFinite(f) && f >= LIMITS.minHz && f <= LIMITS.maxHz;
  if (!okHz(o.from) || !okHz(o.to)) return 'Frequencies must be between 20 and 20,000 Hz.';
  if (!(o.seconds >= LIMITS.minSec && o.seconds <= LIMITS.maxSec)) return 'Duration must be between 0.1 and 60 seconds.';
  return null;
}

/** Instantaneous frequency (Hz) at time t. */
export function freqAt(t: number, o: Pick<Sweep, 'from' | 'to' | 'seconds' | 'mode'>): number {
  const x = Math.min(1, Math.max(0, t / o.seconds));
  return o.mode === 'linear' ? o.from + (o.to - o.from) * x : o.from * (o.to / o.from) ** x;
}

/** Phase (radians) at time t: the integral of 2π·f(t). */
export function phaseAt(t: number, o: Pick<Sweep, 'from' | 'to' | 'seconds' | 'mode'>): number {
  const { from: f0, to: f1, seconds: T } = o;
  if (o.mode === 'linear') return 2 * Math.PI * (f0 * t + ((f1 - f0) * t * t) / (2 * T));
  const k = Math.log(f1 / f0);
  if (Math.abs(k) < 1e-12) return 2 * Math.PI * f0 * t;
  return (2 * Math.PI * f0 * T * (Math.exp((k * t) / T) - 1)) / k;
}

/** Mono sweep with 10 ms fades at both ends (no clicks). */
export function generateSweep(o: Sweep): Audio {
  const n = Math.round(o.seconds * o.rate), ramp = Math.min(Math.floor(n / 2), Math.round(o.rate * 0.01));
  const c = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const env = i < ramp ? i / ramp : i >= n - ramp ? (n - 1 - i) / ramp : 1;
    c[i] = o.amp * env * Math.sin(phaseAt(i / o.rate, o));
  }
  return { rate: o.rate, channels: [c] };
}

/** Frequency from upward zero crossings (interpolated), for checking generated audio. */
export function zeroCrossingFreq(x: Float32Array, rate: number): number {
  let first = -1, last = -1, count = 0;
  for (let i = 1; i < x.length; i++) {
    if (x[i - 1] < 0 && x[i] >= 0) {
      const t = i - 1 + x[i - 1] / (x[i - 1] - x[i]);
      if (first < 0) first = t;
      last = t;
      count++;
    }
  }
  return count > 1 ? ((count - 1) / (last - first)) * rate : 0;
}

const short = (f: number) => String(Math.round(f * 100) / 100);
export const fileName = (from: number, to: number) => `sweep-${short(from)}-${short(to)}hz.wav`;
