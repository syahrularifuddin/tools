import { describe, expect, it } from 'vitest';
import { encode, encodedLength, fromBase64, fromHex, generate, randomBytes, toBase64, toHex, validate } from './logic';

const te = (s: string) => new TextEncoder().encode(s);

describe('RFC 4648 test vectors', () => {
  const v: [string, string, string][] = [
    ['', '', ''], ['f', 'Zg==', '66'], ['fo', 'Zm8=', '666f'], ['foo', 'Zm9v', '666f6f'],
    ['foob', 'Zm9vYg==', '666f6f62'], ['fooba', 'Zm9vYmE=', '666f6f6261'], ['foobar', 'Zm9vYmFy', '666f6f626172'],
  ];
  it.each(v)('%s', (plain, b64, hex) => {
    expect(toBase64(te(plain))).toBe(b64);
    expect(toHex(te(plain))).toBe(hex);
    expect(new TextDecoder().decode(fromBase64(b64))).toBe(plain);
    expect(new TextDecoder().decode(fromHex(hex.toUpperCase()))).toBe(plain);
  });
});

describe('base64url', () => {
  it('uses - and _ and drops padding', () => {
    const b = new Uint8Array([0xfb, 0xff, 0xbf]);
    expect(toBase64(b)).toBe('+/+/');
    expect(toBase64(b, true)).toBe('-_-_');
    expect(toBase64(new Uint8Array([0xff]), true)).toBe('_w');
    expect([...fromBase64('_w')]).toEqual([0xff]);
    expect([...fromBase64('-_-_')]).toEqual([0xfb, 0xff, 0xbf]);
  });
  it('rejects junk', () => {
    expect(() => fromBase64('a$b')).toThrow();
    expect(() => fromBase64('abcde')).toThrow();
    expect(() => fromHex('abc')).toThrow();
    expect(() => fromHex('zz')).toThrow();
  });
  it('handles big buffers', () => {
    const b = randomBytes(200_000);
    expect(fromBase64(toBase64(b))).toEqual(b);
  });
});

describe('generate', () => {
  it('makes the requested size in each format', () => {
    for (const f of ['hex', 'base64', 'base64url'] as const) {
      for (const n of [1, 16, 32, 33, 64]) {
        const [s] = generate(n, 1, f);
        expect(s.length).toBe(encodedLength(n, f));
      }
    }
    expect(generate(32, 1, 'hex')[0]).toMatch(/^[0-9a-f]{64}$/);
    expect(generate(32, 1, 'base64url')[0]).toMatch(/^[\w-]{43}$/);
  });
  it('is not constant', () => {
    const a = generate(16, 20, 'hex');
    expect(new Set(a).size).toBe(20);
  });
  it('uses the given byte source', () => {
    expect(generate(3, 2, 'base64', (n) => new Uint8Array(n).fill(0xff))).toEqual(['////', '////']);
    expect(encode(new Uint8Array([1, 2]), 'hex')).toBe('0102');
  });
  it('validates', () => {
    expect(validate(32, 1)).toBeNull();
    expect(validate(0, 1)).toMatch(/bytes/);
    expect(validate(1.5, 1)).toMatch(/bytes/);
    expect(validate(NaN, 1)).toMatch(/bytes/);
    expect(validate(32, 0)).toMatch(/How many/);
    expect(validate(32, 101)).toMatch(/How many/);
  });
});
