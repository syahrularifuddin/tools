import { describe, it, expect } from 'vitest';
import { parseColor, extended, toHex } from './color';

describe('light parseColor (names load on demand)', () => {
  it('reads hex, rgb, hsl and hwb without names.ts; names and oklch need it', async () => {
    expect(toHex(parseColor('rgb(29 92 240)')!)).toBe('#1d5cf0');
    expect(toHex(parseColor('hsl(120, 100%, 25%)')!)).toBe('#008000');
    expect(toHex(parseColor('hwb(0 0% 0%)')!)).toBe('#ff0000');
    expect(extended()).toBe(false);
    expect(parseColor('tomato')).toBeNull();
    expect(parseColor('oklch(62.8% 0.2577 29.23)')).toBeNull();
    await import('./names-lazy');
    expect(extended()).toBe(true);
    expect(toHex(parseColor('tomato')!)).toBe('#ff6347');
    expect(toHex(parseColor('oklch(62.8% 0.2577 29.23)')!)).toBe('#ff0000');
  });
});
