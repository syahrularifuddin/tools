import { describe, it, expect } from 'vitest';
import { searchQuality, targetBytes } from './logic';

// A fake encoder: size grows linearly with quality, 1000 bytes at q = 0 plus 100 per percent.
const linear = (calls: number[]) => async (q: number) => { calls.push(q); return { size: 1000 + Math.round(q * 10000), value: q }; };

describe('searchQuality', () => {
  it('returns the top quality when it already fits', async () => {
    const calls: number[] = [];
    const r = await searchQuality(linear(calls), 50_000);
    expect(r).toEqual({ quality: 0.95, probe: { size: 10_500, value: 0.95 }, reached: true });
    expect(calls).toEqual([0.95]);
  });
  it('finds the highest quality under the target', async () => {
    const calls: number[] = [];
    const r = await searchQuality(linear(calls), 6000); // exact answer q = 0.5
    expect(r.reached).toBe(true);
    expect(r.probe.size).toBeLessThanOrEqual(6000);
    expect(r.quality).toBeGreaterThan(0.45);
    expect(r.quality).toBeLessThanOrEqual(0.5);
    expect(calls.length).toBeLessThanOrEqual(8);
  });
  it('reports when even the lowest quality is too big', async () => {
    const r = await searchQuality(linear([]), 1200);
    expect(r).toEqual({ quality: 0.05, probe: { size: 1500, value: 0.05 }, reached: false });
  });
  it('copes with non-monotonic sizes by keeping the best fitting probe', async () => {
    const sizes: Record<string, number> = { 0.95: 900, 0.05: 100, 0.5: 300, 0.73: 200, 0.84: 950, 0.78: 180, 0.81: 999, 0.8: 400, 0.79: 210 };
    const r = await searchQuality(async (q) => ({ size: sizes[q] ?? 999, value: q }), 500, 0.05, 0.95);
    expect(r.probe.size).toBeLessThanOrEqual(500);
    expect(r.quality).toBe(0.8);
  });
});

describe('targetBytes', () => {
  it('converts decimal kB and rejects junk', () => {
    expect(targetBytes(200)).toBe(200_000);
    expect(targetBytes(0.5)).toBe(500);
    expect(targetBytes(0)).toBeNull();
    expect(targetBytes(NaN)).toBeNull();
    expect(targetBytes(-3)).toBeNull();
  });
});
