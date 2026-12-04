import { describe, expect, it } from 'vitest';
import { parseBase, toBase, group, bitLength, digitRange } from './logic';

const val = (s: string, b: number) => {
  const r = parseBase(s, b);
  if (!('value' in r)) throw new Error(JSON.stringify(r));
  return r.value;
};
const err = (s: string, b: number) => {
  const r = parseBase(s, b);
  return 'error' in r ? r.error : '';
};

describe('parseBase', () => {
  it('known answers', () => {
    expect(val('255', 10)).toBe(255n);
    expect(val('ff', 16)).toBe(255n);
    expect(val('FF', 16)).toBe(255n);
    expect(val('11111111', 2)).toBe(255n);
    expect(val('377', 8)).toBe(255n);
    expect(val('zz', 36)).toBe(1295n);
    expect(val('ZZ', 36)).toBe(1295n);
    expect(val('12', 3)).toBe(5n);
  });
  it('2^64 + 1 in every base', () => {
    const n = 2n ** 64n + 1n;
    expect(val('18446744073709551617', 10)).toBe(n);
    expect(toBase(n, 16)).toBe('10000000000000001');
    expect(toBase(n, 2)).toBe('1' + '0'.repeat(63) + '1');
    expect(bitLength(n)).toBe(65);
    for (let b = 2; b <= 36; b++) expect(val(toBase(n, b), b)).toBe(n);
  });
  it('long input in an odd base matches BigInt', () => {
    const n = 3n ** 500n + 12345n;
    expect(val(n.toString(7), 7)).toBe(n);
    expect(val(n.toString(36), 36)).toBe(n);
  });
  it('prefixes, signs and separators', () => {
    expect(val('0xFF', 16)).toBe(255n);
    expect(val('0b1010', 2)).toBe(10n);
    expect(val('0o17', 8)).toBe(15n);
    expect(val('-0x10', 16)).toBe(-16n);
    expect(val('+42', 10)).toBe(42n);
    expect(val('−42', 10)).toBe(-42n);
    expect(val('1111 0000', 2)).toBe(240n);
    expect(val('1_000_000', 10)).toBe(1000000n);
    expect(val('0', 10)).toBe(0n);
    expect(val('-0', 10)).toBe(0n);
    // "0b1" is a valid hex number, not a binary prefix
    expect(val('0b1', 16)).toBe(0xb1n);
  });
  it('rejects bad digits naming the character', () => {
    expect(err('102', 2)).toBe('“2” is not a base-2 digit (use 0–1)');
    expect(err('1G', 16)).toContain('“G”');
    expect(err('0x1F', 10)).toContain('“x”');
    expect(err('1.5', 10)).toContain('“.”');
    expect(err('abc!', 36)).toContain('“!”');
    expect(err('-', 10)).toBe('Enter some digits');
    expect(err('0x', 16)).toBe('Enter some digits');
    expect(err('1', 1)).toContain('2 to 36');
    expect(err('1', 37)).toContain('2 to 36');
    expect(err('9'.repeat(10001), 10)).toContain('10,000');
  });
  it('empty is not an error', () => {
    expect(parseBase('  ', 10)).toEqual({ empty: true });
  });
});

describe('helpers', () => {
  it('group', () => {
    expect(group('11111111', 4)).toBe('1111 1111');
    expect(group('1010101', 4)).toBe('101 0101');
    expect(group('-1234567', 3)).toBe('-1 234 567');
    expect(group('12', 3)).toBe('12');
  });
  it('bitLength', () => {
    expect(bitLength(0n)).toBe(1);
    expect(bitLength(1n)).toBe(1);
    expect(bitLength(255n)).toBe(8);
    expect(bitLength(256n)).toBe(9);
    expect(bitLength(-255n)).toBe(8);
  });
  it('digitRange', () => {
    expect(digitRange(8)).toBe('0–7');
    expect(digitRange(16)).toBe('0–9 and A–F');
    expect(digitRange(36)).toBe('0–9 and A–Z');
  });
});
