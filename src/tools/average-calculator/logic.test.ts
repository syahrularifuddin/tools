import { describe, expect, it } from 'vitest';
import { describe as stats, parseList } from './logic';

const avg = (text: string) => stats(parseList(text, 'en-US').values);

describe('averages', () => {
  it('known answers', () => {
    const s = avg('10 20 30 45');
    expect(s.mean).toBe(26.25);
    expect(s.median).toBe(25);
    expect(s.sum).toBe(105);
    expect(s.range).toBe(35);
  });
  it('float noise is not introduced by summing', () => {
    expect(avg('0.1, 0.2, 0.3').sum).toBeCloseTo(0.6, 15);
  });
  it('geometric and harmonic', () => {
    expect(avg('2 8').geo).toBeCloseTo(4, 12);
    expect(avg('40 60').harm).toBeCloseTo(48, 12);
    expect(avg('0 4').geo).toBeNaN();
  });
  it('negatives and a single value', () => {
    expect(avg('-5 5').mean).toBe(0);
    expect(avg('7').median).toBe(7);
  });
  it('very large values stay finite', () => {
    expect(avg('1e300 1e300').mean).toBe(1e300);
  });
});
