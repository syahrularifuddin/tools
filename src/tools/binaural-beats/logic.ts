// Binaural beats: two close tones, one per ear. The "beat" is the difference between them;
// the carrier is their average.
import type { Audio } from '../audio-editor/logic';

export const LIMITS = { minCarrier: 40, maxCarrier: 1500, minBeat: 0.5, maxBeat: 40, maxWavSec: 600 };

export function validate(carrier: number, beat: number): string | null {
  if (!(carrier >= LIMITS.minCarrier && carrier <= LIMITS.maxCarrier)) return `Carrier must be between ${LIMITS.minCarrier} and ${LIMITS.maxCarrier.toLocaleString('en-US')} Hz.`;
  if (!(beat >= LIMITS.minBeat && beat <= LIMITS.maxBeat)) return `Beat must be between ${LIMITS.minBeat} and ${LIMITS.maxBeat} Hz.`;
  return null;
}

/** Left ear just below the carrier, right ear just above it. */
export const earFreqs = (carrier: number, beat: number) => ({ left: carrier - beat / 2, right: carrier + beat / 2 });

/** Conventional EEG band name for a beat frequency (a label only). */
export function band(beat: number): { name: string; range: string } {
  if (beat < 4) return { name: 'Delta', range: 'below 4 Hz' };
  if (beat < 8) return { name: 'Theta', range: '4–8 Hz' };
  if (beat < 13) return { name: 'Alpha', range: '8–13 Hz' };
  if (beat < 30) return { name: 'Beta', range: '13–30 Hz' };
  return { name: 'Gamma', range: '30 Hz and up' };
}

/** Stereo buffer with 50 ms fades at both ends. */
export function generateBinaural(carrier: number, beat: number, seconds: number, rate: number, amp: number): Audio {
  const { left, right } = earFreqs(carrier, beat);
  const n = Math.round(Math.min(seconds, LIMITS.maxWavSec) * rate), ramp = Math.min(Math.floor(n / 2), Math.round(rate * 0.05));
  const l = new Float32Array(n), r = new Float32Array(n);
  const wl = (2 * Math.PI * left) / rate, wr = (2 * Math.PI * right) / rate;
  for (let i = 0; i < n; i++) {
    const g = amp * (i < ramp ? i / ramp : i >= n - ramp ? (n - 1 - i) / ramp : 1);
    l[i] = g * Math.sin(wl * i);
    r[i] = g * Math.sin(wr * i);
  }
  return { rate, channels: [l, r] };
}

export const fileName = (carrier: number, beat: number) => `binaural-${Math.round(carrier * 100) / 100}hz-beat-${Math.round(beat * 100) / 100}hz.wav`;
