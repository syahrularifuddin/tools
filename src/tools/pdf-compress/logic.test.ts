import { describe, expect, it } from 'vitest';
import { saving } from './logic';

describe('saving', () => {
  it('smaller output', () => {
    const r = saving(1000, 250);
    expect(r).toMatchObject({ saved: 750, fraction: 0.75, smaller: true, summary: '75% smaller' });
  });
  it('small savings keep one decimal', () => {
    expect(saving(1000, 995).summary).toBe('0.5% smaller');
    expect(saving(3277, 3000).summary).toBe('8.5% smaller');
  });
  it('same and larger', () => {
    expect(saving(500, 500)).toMatchObject({ smaller: false, summary: 'Same size' });
    expect(saving(1000, 1200)).toMatchObject({ saved: -200, smaller: false, summary: '20% larger' });
  });
  it('guards zero and junk', () => {
    expect(saving(0, 10).summary).toBe('No size to compare.');
    expect(saving(NaN, 10).saved).toBe(0);
    expect(saving(10, NaN).smaller).toBe(false);
  });
});
