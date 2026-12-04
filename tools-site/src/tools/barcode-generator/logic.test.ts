import { describe, expect, it } from 'vitest';
import { mod10, prepare } from './logic';

describe('mod10 check digit', () => {
  it('known answers', () => {
    expect(mod10('400638133393')).toBe(1); // EAN-13 4006381333931
    expect(mod10('590123412345')).toBe(7); // EAN-13 5901234123457
    expect(mod10('03600029145')).toBe(2); // UPC-A 036000291452
    expect(mod10('9638507')).toBe(4); // EAN-8 96385074
    expect(mod10('000000000000')).toBe(0);
  });
});

describe('prepare', () => {
  it('adds or validates EAN-13 check digits', () => {
    expect(prepare('EAN13', '400638133393')).toEqual({ data: '4006381333931', error: '', check: { digit: 1, added: true } });
    expect(prepare('EAN13', '4006381333931').error).toBe('');
    expect(prepare('EAN13', '4006381333932').error).toBe('Check digit should be 1, not 2.');
    expect(prepare('EAN13', '400-638 133393').data).toBe('4006381333931');
    expect(prepare('EAN13', '12345').error).toMatch(/12 or 13 digits/);
    expect(prepare('EAN13', '40063813339a').error).toBe('Use digits only.');
  });
  it('UPC-A and EAN-8', () => {
    expect(prepare('UPC', '03600029145').data).toBe('036000291452');
    expect(prepare('UPC', '036000291452').check).toEqual({ digit: 2, added: false });
    expect(prepare('EAN8', '9638507').data).toBe('96385074');
  });
  it('Code 39 uppercases and rejects other characters', () => {
    expect(prepare('CODE39', 'abc-1').data).toBe('ABC-1');
    expect(prepare('CODE39', 'a_b').error).toBe('Code 39 cannot encode: _');
  });
  it('Code 128 takes ASCII only', () => {
    expect(prepare('CODE128', 'Hello, world!').data).toBe('Hello, world!');
    expect(prepare('CODE128', 'café').error).toBe('Code 128 cannot encode: é');
    expect(prepare('CODE128', '   ').error).toBe('Enter a value to encode.');
    expect(prepare('CODE128', 'x'.repeat(81)).error).toMatch(/80/);
  });
});
