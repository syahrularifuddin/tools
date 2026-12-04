import { describe, expect, it } from 'vitest';
import { fileName, freqAt, generateSweep, phaseAt, validate, zeroCrossingFreq, type Sweep } from './logic';

const window = (a: Float32Array, rate: number, t: number, w: number) => a.subarray(Math.round((t - w) * rate), Math.round((t + w) * rate));

describe('instantaneous frequency', () => {
  it('linear 100 → 1100 Hz over 1 s is 600 Hz at the midpoint', () => {
    const o = { from: 100, to: 1100, seconds: 1, mode: 'linear' as const };
    expect(freqAt(0.5, o)).toBe(600);
    expect(freqAt(0, o)).toBe(100);
    expect(freqAt(1, o)).toBe(1100);
  });
  it('log 100 → 10000 Hz over 1 s is 1000 Hz at the midpoint', () => {
    const o = { from: 100, to: 10000, seconds: 1, mode: 'log' as const };
    expect(freqAt(0.5, o)).toBeCloseTo(1000, 9);
  });
  it('phase derivative equals 2π·f', () => {
    for (const mode of ['linear', 'log'] as const) {
      const o = { from: 200, to: 5000, seconds: 2, mode };
      const h = 1e-6, t = 0.7;
      expect((phaseAt(t + h, o) - phaseAt(t - h, o)) / (2 * h) / (2 * Math.PI)).toBeCloseTo(freqAt(t, o), 2);
    }
  });
  it('equal ends give a steady tone', () => {
    expect(phaseAt(1, { from: 440, to: 440, seconds: 3, mode: 'log' })).toBeCloseTo(2 * Math.PI * 440, 9);
  });
});

describe('generated samples', () => {
  const base: Sweep = { from: 100, to: 1100, seconds: 1, mode: 'linear', rate: 48000, amp: 0.2 };
  it('linear sweep measures 600 Hz around the midpoint', () => {
    const a = generateSweep(base);
    expect(a.channels[0].length).toBe(48000);
    expect(zeroCrossingFreq(window(a.channels[0], 48000, 0.5, 0.025), 48000)).toBeCloseTo(600, -1);
  });
  it('log sweep measures 1000 Hz around the midpoint', () => {
    const a = generateSweep({ ...base, to: 10000, mode: 'log' });
    const f = zeroCrossingFreq(window(a.channels[0], 48000, 0.5, 0.01), 48000);
    expect(Math.abs(f - 1000)).toBeLessThan(10);
  });
  it('stays within the amplitude and fades in from zero', () => {
    const c = generateSweep(base).channels[0];
    expect(Math.max(...c.map(Math.abs))).toBeLessThanOrEqual(0.2 + 1e-6);
    expect(c[0]).toBe(0);
  });
});

describe('validation and names', () => {
  it('rejects out-of-range input', () => {
    expect(validate({ from: 10, to: 1000, seconds: 1 })).toMatch(/20 and 20,000/);
    expect(validate({ from: 100, to: NaN, seconds: 1 })).toMatch(/20 and 20,000/);
    expect(validate({ from: 100, to: 1000, seconds: 61 })).toMatch(/0.1 and 60/);
    expect(validate({ from: 20000, to: 20, seconds: 0.1 })).toBeNull();
  });
  it('names the file', () => {
    expect(fileName(20, 20000)).toBe('sweep-20-20000hz.wav');
    expect(fileName(27.5, 1000.123)).toBe('sweep-27.5-1000.12hz.wav');
  });
});
