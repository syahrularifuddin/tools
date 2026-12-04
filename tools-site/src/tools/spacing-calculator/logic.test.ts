import { describe, it, expect } from 'vitest';
import { PRESETS, parseMults, buildScale, validate, exportScale } from './logic';

describe('buildScale', () => {
  it('known answers: 4px Tailwind-like scale at a 16px root', () => {
    const t = buildScale(4, [...PRESETS.tailwind.mults], 16, 'mult');
    expect(t[0]).toEqual({ name: '0-5', mult: 0.5, px: 2, rem: 0.125 });
    expect(t.find((x) => x.mult === 4)).toEqual({ name: '4', mult: 4, px: 16, rem: 1 });
    expect(t.at(-1)).toMatchObject({ px: 256, rem: 16 });
  });
  it('names t-shirt sizes around md = 1×', () => {
    const t = buildScale(16, [...PRESETS.tshirt.mults], 16, 'shirt');
    expect(t.map((x) => x.name)).toEqual(['3xs', '2xs', 'xs', 'sm', 'md', 'lg', 'xl', '2xl', '3xl', '4xl']);
    expect(t[4]).toMatchObject({ px: 16, rem: 1 });
    expect(buildScale(8, [1, 2, 3], 16, 'shirt').map((x) => x.name)).toEqual(['md', 'lg', 'xl']);
    expect(buildScale(8, Array.from({ length: 15 }, (_, i) => i + 1), 16, 'shirt').at(-1)!.name).toBe('step-15');
  });
  it('avoids float noise', () => {
    expect(buildScale(0.1, [3], 16, 'mult')[0].px).toBe(0.3);
  });
});

describe('parseMults / validate', () => {
  it('parses, dedupes, sorts', () => {
    expect(parseMults('2, 1 0.5;1')).toEqual([0.5, 1, 2]);
  });
  it('rejects junk', () => {
    expect(parseMults('')).toMatch(/at least one/);
    expect(parseMults('1, x')).toMatch(/"x"/);
    expect(parseMults('-1')).toMatch(/"-1"/);
    expect(parseMults(Array.from({ length: 41 }, (_, i) => i).join(' '))).toMatch(/at most 40/);
    expect(validate(0, 16)).toMatch(/Base/);
    expect(validate(4, NaN)).toMatch(/Root/);
    expect(validate(4, 16)).toBeNull();
  });
});

describe('exportScale', () => {
  const t = buildScale(4, [1, 2.5], 16, 'mult');
  it('CSS, JSON and Tailwind', () => {
    expect(exportScale(t, 'css', 'rem')).toBe(':root {\n  --space-1: 0.25rem; /* 4px */\n  --space-2-5: 0.625rem; /* 10px */\n}');
    expect(exportScale(t, 'css', 'px')).toContain('--space-2-5: 10px;');
    expect(JSON.parse(exportScale(t, 'json', 'px'))).toEqual({ space: { '1': '4px', '2-5': '10px' } });
    expect(exportScale(t, 'tailwind', 'rem')).toContain("'2-5': '0.625rem',");
  });
});
