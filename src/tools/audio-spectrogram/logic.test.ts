import { describe, expect, it } from 'vitest';
import { fft, hann, colourLut, frameDb, spectrogram, rowFreq, fmtHz } from './logic';

describe('fft', () => {
  it('a pure tone at bin k peaks at k (and N − k)', () => {
    const N = 1024, k = 37, re = new Float64Array(N), im = new Float64Array(N);
    for (let i = 0; i < N; i++) re[i] = Math.cos((2 * Math.PI * k * i) / N);
    fft(re, im);
    const mag = Array.from(re, (r, i) => Math.hypot(r, im[i]));
    expect(mag[k]).toBeCloseTo(N / 2, 6);
    expect(mag[N - k]).toBeCloseTo(N / 2, 6);
    expect(mag.filter((m, i) => i !== k && i !== N - k).every((m) => m < 1e-6)).toBe(true);
  });
  it('DC: a constant gives N at bin 0', () => {
    const re = new Float64Array(8).fill(1), im = new Float64Array(8);
    fft(re, im);
    expect(re[0]).toBeCloseTo(8, 12);
    for (let i = 1; i < 8; i++) expect(Math.hypot(re[i], im[i])).toBeCloseTo(0, 12);
  });
  it("Parseval: energy is preserved (sum |X|² = N · sum x²)", () => {
    const N = 256, re = new Float64Array(N), im = new Float64Array(N);
    let e = 0;
    for (let i = 0; i < N; i++) { re[i] = Math.sin(i * 0.37) + 0.3 * Math.cos(i * 1.9); e += re[i] ** 2; }
    fft(re, im);
    let E = 0;
    for (let i = 0; i < N; i++) E += re[i] ** 2 + im[i] ** 2;
    expect(E).toBeCloseTo(N * e, 6);
  });
});

describe('window and levels', () => {
  it('periodic Hann values', () => {
    const w = hann(8);
    expect(w[0]).toBe(0);
    expect(w[4]).toBeCloseTo(1, 12);
    expect(w[2]).toBeCloseTo(0.5, 12);
  });
  it('a full-scale sine centred on a bin reads 0 dBFS', () => {
    const N = 2048, rate = 48000, f = 100 * rate / N, x = new Float32Array(N);
    for (let i = 0; i < N; i++) x[i] = Math.sin((2 * Math.PI * f * i) / rate);
    const out = new Float64Array(N / 2 + 1);
    frameDb(x, 0, hann(N), new Float64Array(N), new Float64Array(N), out);
    expect(out[100]).toBeCloseTo(0, 2);
    expect(out[300]).toBeLessThan(-100);
  });
});

describe('colour maps and axes', () => {
  it('ends of the grey map are black and white', () => {
    const lut = colourLut('grey');
    expect([...lut.slice(0, 3)]).toEqual([0, 0, 0]);
    expect([...lut.slice(255 * 3)]).toEqual([255, 255, 255]);
  });
  it('heat starts black and ends white', () => {
    const lut = colourLut('heat');
    expect([...lut.slice(0, 3)]).toEqual([0, 0, 0]);
    expect([...lut.slice(765)]).toEqual([255, 255, 255]);
  });
  it('row frequencies', () => {
    expect(rowFreq(0.5, 10000, false)).toBe(5000);
    expect(rowFreq(0, 10000, true)).toBe(20);
    expect(rowFreq(1, 10000, true)).toBeCloseTo(10000, 6);
    expect(fmtHz(440)).toBe('440 Hz');
    expect(fmtHz(12500)).toBe('12.5 kHz');
  });
});

describe('spectrogram', () => {
  it('a 1 kHz tone lights the row holding 1 kHz', () => {
    const rate = 8000, x = new Float32Array(rate);
    for (let i = 0; i < x.length; i++) x[i] = Math.sin((2 * Math.PI * 1000 * i) / rate);
    const r = spectrogram({ samples: x, rate, fftSize: 512, log: false, range: 90, map: 'grey' });
    expect(r.width).toBe(125);
    expect(r.height).toBe(256);
    // Linear axis, top = 4 kHz: 1 kHz sits at 3/4 of the height from the top.
    const col = 60, bright = (y: number) => r.pixels[(y * r.width + col) * 4];
    let best = 0;
    for (let y = 0; y < r.height; y++) if (bright(y) > bright(best)) best = y;
    expect(Math.abs(best - 192)).toBeLessThanOrEqual(1);
    expect(bright(best)).toBe(255);
    expect(bright(20)).toBeLessThan(60);
  });
  it('caps the width and handles a file shorter than the FFT', () => {
    const r = spectrogram({ samples: new Float32Array(100), rate: 8000, fftSize: 4096, log: true, range: 80, map: 'heat' });
    expect(r.width).toBe(2);
    expect(r.pixels.length).toBe(2 * 512 * 4);
    expect(spectrogram({ samples: new Float32Array(200000), rate: 8000, fftSize: 512, log: false, range: 80, map: 'ocean' }).width).toBe(1600);
  });
});
