import { describe, expect, it } from 'vitest';
import { conform, join, layout } from './logic';
import type { Audio } from '../audio-editor/logic';

const tone = (n: number, rate = 1000, ch = 1, v = 0.5): Audio => ({ rate, channels: Array.from({ length: ch }, () => new Float32Array(n).fill(v)) });

describe('layout', () => {
  it('end to end, with gaps', () => {
    expect(layout([1000, 1000], 1000, { gap: 0, crossfade: 0 })).toEqual({ starts: [0, 1000], fades: [0, 0], total: 2000 });
    expect(layout([1000, 1000, 500], 1000, { gap: 0.5, crossfade: 0 }).total).toBe(3500);
  });
  it('crossfades overlap and are capped by the shorter clip; a gap disables them', () => {
    expect(layout([1000, 1000], 1000, { gap: 0, crossfade: 0.25 })).toEqual({ starts: [0, 750], fades: [0, 250], total: 1750 });
    expect(layout([1000, 100], 1000, { gap: 0, crossfade: 1 }).total).toBe(1000);
    expect(layout([1000, 1000], 1000, { gap: 0.2, crossfade: 0.5 }).total).toBe(2200);
    expect(layout([], 1000, { gap: 0, crossfade: 0 }).total).toBe(0);
  });
});

describe('join', () => {
  it('silence between clips', () => {
    const a = join([tone(1000), tone(1000)], { gap: 0.5, crossfade: 0 });
    expect(a.channels[0].length).toBe(2500);
    expect(a.channels[0][999]).toBe(0.5);
    expect(a.channels[0][1200]).toBe(0);
    expect(a.channels[0][1500]).toBe(0.5);
  });
  it('equal-power crossfade: ends untouched, overlap stays near constant power', () => {
    const a = join([tone(1000, 1000, 1, 1), tone(1000, 1000, 1, 1)], { gap: 0, crossfade: 0.2 });
    const x = a.channels[0];
    expect(x.length).toBe(1800);
    expect(x[0]).toBe(1);
    expect(x[1799]).toBe(1);
    // sin + cos peaks at √2 in the middle of the overlap for identical (correlated) signals
    expect(x[900]).toBeCloseTo(Math.SQRT2, 2);
  });
  it('mono + stereo at different rates → stereo at the higher rate, mono duplicated', () => {
    const stereo: Audio = { rate: 2000, channels: [new Float32Array(2000).fill(0.1), new Float32Array(2000).fill(-0.1)] };
    const parts = conform([tone(1000, 1000), stereo]);
    expect(parts[0].rate).toBe(2000);
    expect(parts[0].channels.length).toBe(2);
    expect(parts[0].channels[0].length).toBe(2000);
    expect(parts[0].channels[1]).toBe(parts[0].channels[0]);
    const a = join([tone(1000, 1000), stereo], { gap: 0, crossfade: 0 });
    expect(a.rate).toBe(2000);
    expect(a.channels.length).toBe(2);
    expect(a.channels[0].length).toBe(4000);
    expect(a.channels[1][1000]).toBeCloseTo(0.5, 3);
    expect(a.channels[1][3000]).toBeCloseTo(-0.1, 6);
  });
});
