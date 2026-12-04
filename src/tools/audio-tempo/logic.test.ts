import { describe, expect, it } from 'vitest';
import { frames, type Audio } from '../audio-editor/logic';
import { pitchFactor, pitchShift, stretch } from './logic';

const RATE = 44100;
const sine = (hz: number, sec = 1, ch = 1): Audio => ({
  rate: RATE,
  channels: Array.from({ length: ch }, () => Float32Array.from({ length: Math.round(RATE * sec) }, (_, i) => 0.5 * Math.sin((2 * Math.PI * hz * i) / RATE))),
});

/** Frequency from upward zero crossings in the middle half (ignores edge effects). */
function freq(c: Float32Array, rate = RATE): number {
  const from = Math.floor(c.length / 4), to = Math.floor((3 * c.length) / 4);
  let first = -1, last = -1, count = 0;
  for (let i = from; i < to; i++) if (c[i - 1] < 0 && c[i] >= 0) { if (first < 0) first = i; else count++; last = i; }
  return (count * rate) / (last - first);
}

describe('stretch (WSOLA)', () => {
  it('output length is input ÷ tempo', () => {
    for (const t of [0.5, 0.8, 1.25, 2]) {
      const out = stretch(sine(440), t);
      expect(Math.abs(frames(out) / RATE - 1 / t)).toBeLessThan(0.01 / t);
    }
  });
  it('keeps the pitch', () => {
    expect(freq(stretch(sine(440), 1.25).channels[0])).toBeCloseTo(440, -1);
    expect(Math.abs(freq(stretch(sine(440), 0.6).channels[0]) - 440)).toBeLessThan(3);
  });
  it('tempo 1 keeps the samples and length', () => {
    const a = sine(440, 0.5, 2), out = stretch(a, 1);
    expect(frames(out)).toBe(frames(a));
    expect(out.channels).toHaveLength(2);
    expect(out.channels[1][1234]).toBe(a.channels[1][1234]);
  });
  it('silence stays silence, and very short input works', () => {
    const s = stretch({ rate: RATE, channels: [new Float32Array(RATE)] }, 1.5);
    expect(s.channels[0].every((x) => x === 0)).toBe(true);
    expect(frames(stretch({ rate: RATE, channels: [new Float32Array(10).fill(0.1)] }, 2))).toBe(5);
  });
  it('keeps the level of a steady tone', () => {
    const c = stretch(sine(440), 1.5).channels[0];
    let m = 0;
    for (let i = 5000; i < c.length - 5000; i++) m = Math.max(m, Math.abs(c[i]));
    expect(m).toBeGreaterThan(0.45);
    expect(m).toBeLessThan(0.55);
  });
});

describe('pitch shift', () => {
  it('factor from semitones and cents', () => {
    expect(pitchFactor(12)).toBe(2);
    expect(pitchFactor(-12)).toBe(0.5);
    expect(pitchFactor(0, 100)).toBeCloseTo(2 ** (1 / 12), 12);
  });
  it('+12 semitones turns 440 Hz into 880 Hz at the same length', () => {
    const a = sine(440), out = pitchShift(a, pitchFactor(12));
    expect(frames(out)).toBe(frames(a));
    expect(Math.abs(freq(out.channels[0]) - 880)).toBeLessThan(5);
  });
  it('−5 semitones', () => {
    expect(Math.abs(freq(pitchShift(sine(440), pitchFactor(-5)).channels[0]) - 440 * 2 ** (-5 / 12))).toBeLessThan(3);
  });
});
