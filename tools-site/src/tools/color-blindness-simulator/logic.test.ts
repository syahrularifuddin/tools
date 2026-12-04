import { describe, it, expect } from 'vitest';
import { MATRICES, TYPES, simulateColor, simulateImage, splitColors, confusable, type Cvd } from './logic';

const close = (a: number[], b: number[], tol = 1) => a.forEach((v, i) => expect(Math.abs(v - b[i])).toBeLessThanOrEqual(tol));

describe('Machado matrices', () => {
  it('rows sum to 1, so black, white and greys are unchanged', () => {
    for (const t of Object.keys(MATRICES) as Cvd[]) {
      const m = MATRICES[t];
      for (let r = 0; r < 3; r++) expect(m[r * 3] + m[r * 3 + 1] + m[r * 3 + 2]).toBeCloseTo(1, 4);
      expect(simulateColor([0, 0, 0], t)).toEqual([0, 0, 0]);
      expect(simulateColor([255, 255, 255], t)).toEqual([255, 255, 255]);
      close(simulateColor([119, 119, 119], t), [119, 119, 119]);
    }
  });
  it('known colours (hand-computed in linear light)', () => {
    // protanopia red: linear (0.152286, 0.114503, −0.003882) → sRGB (109, 95, 0)
    close(simulateColor([255, 0, 0], 'protanopia'), [109, 95, 0]);
    // deuteranopia green: linear (0.860646, 0.672501, 0.04294) → sRGB (239, 214, 58)
    close(simulateColor([0, 255, 0], 'deuteranopia'), [239, 214, 58]);
    // achromatopsia blue: luminance 0.0722 → sRGB 76
    expect(simulateColor([0, 0, 255], 'achromatopsia')).toEqual([76, 76, 76]);
  });
  it('red and green collapse toward the same hue for deuteranopia but not for tritanopia', () => {
    expect(confusable([[200, 60, 40], [90, 140, 40]], 'deuteranopia')).toEqual([[0, 1]]);
    expect(confusable([[200, 60, 40], [90, 140, 40]], 'tritanopia')).toEqual([]);
    expect(confusable([[10, 10, 10], [250, 250, 250]], 'deuteranopia')).toEqual([]);
    expect(confusable([[255, 0, 0], [255, 0, 0]], 'deuteranopia')).toEqual([]); // identical already
  });
  it('the image path matches the colour path', () => {
    const img = { data: new Uint8ClampedArray([255, 0, 0, 200, 0, 255, 0, 255]), width: 2, height: 1 };
    const r = simulateImage(img, 'deuteranopia');
    expect([...r.data.subarray(0, 3)]).toEqual(simulateColor([255, 0, 0], 'deuteranopia'));
    expect(r.data[3]).toBe(200);
    expect([...r.data.subarray(4, 7)]).toEqual(simulateColor([0, 255, 0], 'deuteranopia'));
  });
  it('every listed type has a matrix', () => {
    for (const t of TYPES) expect(MATRICES[t.value]).toHaveLength(9);
  });
});

describe('splitColors', () => {
  it('splits on commas, spaces and lines but not inside functions', () => {
    expect(splitColors('#fff, rgb(1, 2, 3)\nred  hsl(10 20% 30%)')).toEqual(['#fff', 'rgb(1, 2, 3)', 'red', 'hsl(10 20% 30%)']);
    expect(splitColors('   ')).toEqual([]);
    expect(splitColors(Array(30).fill('#000').join(','))).toHaveLength(24);
  });
});

describe('default palette', () => {
  it('has at least one flagged pair (the page shows a warning on first load)', () => {
    const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];
    const c = ['#d62728', '#2ca02c', '#1f77b4', '#ff7f0e', '#9467bd', '#8c564b'].map(hex);
    const flagged = TYPES.map((t) => [t.value, confusable(c, t.value)]);
    expect(flagged.some(([, p]) => p.length)).toBe(true);
  });
});
