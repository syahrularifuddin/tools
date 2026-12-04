// DTMF (touch-tone) signalling: each key is the sum of one low "row" tone and one high "column" tone.
import type { Audio } from '../audio-editor/logic';

export const ROWS = [697, 770, 852, 941];
export const COLS = [1209, 1336, 1477, 1633];
export const KEYPAD = ['123A', '456B', '789C', '*0#D'];

/** [low, high] Hz for a key, or null. */
export function dtmfPair(key: string): [number, number] | null {
  const k = key.toUpperCase();
  for (let r = 0; r < 4; r++) { const c = KEYPAD[r].indexOf(k); if (c >= 0 && k.length === 1) return [ROWS[r], COLS[c]]; }
  return null;
}

/** Keys from typed text. Spaces, dashes, dots, plus signs and brackets are ignored; anything else is reported. */
export function parseSequence(text: string): { keys: string; invalid: string[] } {
  let keys = '';
  const invalid = new Set<string>();
  for (const ch of text) {
    if (/[\s\-.+()]/.test(ch)) continue;
    if (dtmfPair(ch)) keys += ch.toUpperCase(); else invalid.add(ch);
  }
  return { keys, invalid: [...invalid] };
}

export interface DtmfOpts { toneMs: number; gapMs: number; rate: number; amp: number }

/** Frames in a sequence of n keys: n tones and n − 1 gaps. */
export const sequenceFrames = (n: number, o: Pick<DtmfOpts, 'toneMs' | 'gapMs' | 'rate'>) =>
  n ? n * Math.round((o.toneMs * o.rate) / 1000) + (n - 1) * Math.round((o.gapMs * o.rate) / 1000) : 0;

/** Mono audio for the keys; each tone has 5 ms ramps so it starts and ends without a click. */
export function generateDtmf(keys: string, o: DtmfOpts): Audio {
  const tone = Math.round((o.toneMs * o.rate) / 1000), gap = Math.round((o.gapMs * o.rate) / 1000);
  const c = new Float32Array(sequenceFrames(keys.length, o));
  const ramp = Math.min(Math.floor(tone / 2), Math.round(o.rate * 0.005));
  let at = 0;
  for (const k of keys) {
    const pair = dtmfPair(k);
    if (pair) {
      const w1 = (2 * Math.PI * pair[0]) / o.rate, w2 = (2 * Math.PI * pair[1]) / o.rate;
      for (let i = 0; i < tone; i++) {
        const env = i < ramp ? i / ramp : i >= tone - ramp ? (tone - 1 - i) / ramp : 1;
        c[at + i] = (o.amp / 2) * env * (Math.sin(w1 * i) + Math.sin(w2 * i));
      }
    }
    at += tone + gap;
  }
  return { rate: o.rate, channels: [c] };
}

/** Goertzel power of one frequency in a block (what phone exchanges use to detect DTMF). */
export function goertzel(x: Float32Array, rate: number, f: number): number {
  const w = (2 * Math.PI * f) / rate, k = 2 * Math.cos(w);
  let s1 = 0, s2 = 0;
  for (let i = 0; i < x.length; i++) { const s = x[i] + k * s1 - s2; s2 = s1; s1 = s; }
  return s1 * s1 + s2 * s2 - k * s1 * s2;
}

export function fileName(keys: string): string {
  const safe = keys.replace(/\*/g, 'star').replace(/#/g, 'hash').slice(0, 40);
  return `dtmf-${safe || 'tones'}.wav`;
}
