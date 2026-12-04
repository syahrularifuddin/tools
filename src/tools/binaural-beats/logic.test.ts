import { describe, expect, it } from 'vitest';
import { band, earFreqs, fileName, generateBinaural, validate } from './logic';
import { zeroCrossingFreq } from '../frequency-sweep/logic';

describe('binaural beats', () => {
  it('splits the beat around the carrier', () => {
    expect(earFreqs(200, 10)).toEqual({ left: 195, right: 205 });
    expect(earFreqs(432, 4)).toEqual({ left: 430, right: 434 });
  });
  it('generated channels carry the two frequencies', () => {
    const a = generateBinaural(200, 10, 2, 48000, 0.2);
    expect(a.channels).toHaveLength(2);
    expect(a.channels[0].length).toBe(96000);
    const mid = (c: Float32Array) => c.subarray(4800, 91200);
    expect(zeroCrossingFreq(mid(a.channels[0]), 48000)).toBeCloseTo(195, 1);
    expect(zeroCrossingFreq(mid(a.channels[1]), 48000)).toBeCloseTo(205, 1);
    expect(Math.max(...a.channels[0].map(Math.abs))).toBeLessThanOrEqual(0.2 + 1e-6);
  });
  it('caps the WAV length at 10 minutes', () => {
    expect(generateBinaural(200, 10, 3600, 100, 0.1).channels[0].length).toBe(60000);
  });
  it('names bands', () => {
    expect(band(2).name).toBe('Delta');
    expect(band(4).name).toBe('Theta');
    expect(band(10).name).toBe('Alpha');
    expect(band(13).name).toBe('Beta');
    expect(band(40).name).toBe('Gamma');
  });
  it('validates', () => {
    expect(validate(200, 10)).toBeNull();
    expect(validate(10, 10)).toMatch(/Carrier/);
    expect(validate(200, 0)).toMatch(/Beat/);
    expect(validate(NaN, 10)).toMatch(/Carrier/);
  });
  it('names the file', () => {
    expect(fileName(200, 10)).toBe('binaural-200hz-beat-10hz.wav');
  });
});
