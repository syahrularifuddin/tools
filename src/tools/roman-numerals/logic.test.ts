import { describe, expect, it } from 'vitest';
import { toRoman, fromRoman } from './logic';

const R = (n: number) => { const r = toRoman(n); return 'error' in r ? r.error : r.numeral; };
const N = (s: string) => { const r = fromRoman(s); return 'error' in r ? r.error : r.value; };

describe('toRoman', () => {
  it('known answers', () => {
    expect(R(1)).toBe('I');
    expect(R(4)).toBe('IV');
    expect(R(9)).toBe('IX');
    expect(R(14)).toBe('XIV');
    expect(R(40)).toBe('XL');
    expect(R(90)).toBe('XC');
    expect(R(400)).toBe('CD');
    expect(R(1994)).toBe('MCMXCIV');
    expect(R(2024)).toBe('MMXXIV');
    expect(R(1888)).toBe('MDCCCLXXXVIII');
    expect(R(3999)).toBe('MMMCMXCIX');
  });
  it('breakdown by place', () => {
    const r = toRoman(1994);
    expect('parts' in r && r.parts.map((p) => `${p.numeral}=${p.value}`)).toEqual(['M=1000', 'CM=900', 'XC=90', 'IV=4']);
    const r2 = toRoman(3005);
    expect('parts' in r2 && r2.parts.map((p) => p.numeral)).toEqual(['MMM', 'V']);
  });
  it('rejects out of range and junk', () => {
    expect(R(0)).toContain('zero');
    expect(R(-5)).toContain('negatives');
    expect(R(4000)).toContain('3999');
    expect(R(2.5)).toContain('whole');
    expect(R(NaN)).toContain('1 to 3999');
    expect(R(Infinity)).toContain('1 to 3999');
  });
});

describe('fromRoman', () => {
  it('known answers, lower case and spaces', () => {
    expect(N('MCMXCIV')).toBe(1994);
    expect(N('mcmxciv')).toBe(1994);
    expect(N(' MMM CM XC IX ')).toBe(3999);
    expect(N('I')).toBe(1);
    expect(N('XLII')).toBe(42);
    expect(N('CDXLIV')).toBe(444);
  });
  it('round-trips 1..3999', () => {
    for (let n = 1; n <= 3999; n++) expect(N(R(n))).toBe(n);
  });
  it('strict validation with a reason', () => {
    expect(N('IIII')).toMatch(/at most three times.*Did you mean IV/);
    expect(N('XXXX')).toMatch(/Did you mean XL/);
    expect(N('MMMM')).toMatch(/3999/);
    expect(N('VV')).toMatch(/never repeated.*Did you mean X\?/);
    expect(N('LL')).toMatch(/never repeated/);
    expect(N('IC')).toMatch(/“IC” is not allowed.*V, X.*Did you mean XCIX/);
    expect(N('VX')).toMatch(/V is never subtracted/);
    expect(N('XM')).toMatch(/L, C.*CMXC/);
    expect(N('IL')).toMatch(/not allowed/);
    expect(N('IIV')).toMatch(/largest to smallest/);
    expect(N('IXI')).toMatch(/largest to smallest/);
    expect(N('CMCM')).toMatch(/largest to smallest/);
    expect(N('ABC')).toMatch(/“A” is not a Roman numeral/);
    expect(N('12')).toMatch(/“1”/);
    expect(N('')).toBe('Enter a Roman numeral');
  });
});
