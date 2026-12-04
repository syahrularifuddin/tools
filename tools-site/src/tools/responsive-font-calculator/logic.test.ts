import { describe, it, expect } from 'vitest';
import { parseWidths, fromSizes, sizesAt, parseClamp, type ParsedClamp } from './logic';

describe('parseWidths', () => {
  it('reads, dedupes and sorts', () => {
    expect(parseWidths('1440, 320 768px;320')).toEqual([320, 768, 1440]);
  });
  it('rejects junk', () => {
    expect(parseWidths('  ')).toMatch(/at least one/);
    expect(parseWidths('320, abc')).toMatch(/"abc"/);
    expect(parseWidths('-5')).toMatch(/"-5"/);
    expect(parseWidths(Array.from({ length: 31 }, (_, i) => i + 1).join(','))).toMatch(/at most 30/);
  });
});

describe('sizesAt', () => {
  const p = fromSizes({ minSize: 16, maxSize: 32, minVw: 320, maxVw: 1280, root: 16 });
  it('known answers along the line and at the clamps', () => {
    const rows = sizesAt(p, [200, 320, 800, 1280, 1920], 16);
    expect(rows.map((r) => Number(r.px.toFixed(4)))).toEqual([16, 16, 24, 32, 32]);
    expect(rows[2].rem).toBeCloseTo(1.5, 10);
    expect(rows[2].lineHeight).toBe(36); // 24 × 1.468 = 35.2 → 36
  });
  it('matches the same clamp() parsed from text', () => {
    const q = parseClamp('clamp(1rem, 0.6667rem + 1.6667vw, 2rem)', 16) as ParsedClamp;
    expect(sizesAt(q, [800], 16)[0].px).toBeCloseTo(24, 2);
  });
});
