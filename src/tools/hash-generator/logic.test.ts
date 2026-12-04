import { describe, expect, it } from 'vitest';
import { createHash, createHmac, randomBytes } from 'node:crypto';
import { md5 } from './md5';
import { digest, formatDigest, hashAll } from './logic';
import { toHex } from '../secret-generator/logic';

const te = (s: string) => new TextEncoder().encode(s);

describe('MD5 (RFC 1321 test suite)', () => {
  const v: [string, string][] = [
    ['', 'd41d8cd98f00b204e9800998ecf8427e'],
    ['a', '0cc175b9c0f1b6a831c399e269772661'],
    ['abc', '900150983cd24fb0d6963f7d28e17f72'],
    ['message digest', 'f96b697d7cb7938d525a2f31aaf161d0'],
    ['abcdefghijklmnopqrstuvwxyz', 'c3fcd3d76192e4007dfb496cca67e13b'],
    ['ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789', 'd174ab98d277d9f5a5611c2c9f419d9f'],
    ['1234567890'.repeat(8), '57edf4a22be3c955ac49da2e2107b67a'],
  ];
  it.each(v)('"%s"', (s, h) => expect(toHex(md5(te(s)))).toBe(h));
  it('matches node for random data', () => {
    for (let n = 0; n < 200; n += 3) { const d = randomBytes(n); expect(toHex(md5(d))).toBe(createHash('md5').update(d).digest('hex')); }
  });
});

describe('HMAC', () => {
  it('RFC 4231 test case 1', async () => {
    const key = new Uint8Array(20).fill(0x0b), data = te('Hi There');
    expect(toHex(await digest('SHA-256', data, key))).toBe('b0344c61d8db38535ca8afceaf0bf12b881dc200c9833da726e9376c2e32cff7');
    expect(toHex(await digest('SHA-384', data, key))).toBe('afd03944d84895626b0825f4ab46907f15f9dadbe4101ec682aa034c7cebc59cfaea9ea9076ede7f4af152e8b2fa9cb6');
    expect(toHex(await digest('SHA-512', data, key))).toBe('87aa7cdea5ef619d4ff0b4241a1d6cb02379f4e2ce4ec2787ad0b30545e17cdedaa833b7d6b8a702038b274eaea3f4e4be9d914eeb61f1702e696c203a126854');
  });
  it('RFC 4231 test case 2 and RFC 2202 ("Jefe")', async () => {
    const r = await hashAll('what do ya want for nothing?', 'Jefe');
    expect(toHex(r['SHA-256'])).toBe('5bdcc146bf60754e6a042426089575c75a003f089d2739839dec58b964ec3843');
    expect(toHex(r['SHA-512'])).toBe('164b7a7bfcf819e2e395fbe73b56e0a387bd64222e831fd610270cd7ea2505549758bf75c05a994a6d034f65f8f0e6fdcaeab1a34d4a6b4b636e070a38bce737');
    expect(toHex(r['SHA-1'])).toBe('effcdf6ae5eb2fa2d27416d5f184df9c259a7c79');
    expect(toHex(r.MD5)).toBe('750c783e6ab0b503eaa86e310a5db738');
  });
  it('RFC 4231 test case 6 (key longer than the block)', async () => {
    const key = new Uint8Array(131).fill(0xaa);
    const data = te('Test Using Larger Than Block-Size Key - Hash Key First');
    expect(toHex(await digest('SHA-256', data, key))).toBe('60e431591ee0b67f0d8a26aacbf5b77f8e0bc6213728c5140546040f0ee37f54');
    expect(toHex(await digest('MD5', data, key))).toBe(createHmac('md5', Buffer.from(key)).update(data).digest('hex'));
  });
  it('accepts an empty key', async () => {
    const r = await hashAll('abc', '');
    expect(toHex(r['SHA-256'])).toBe(createHmac('sha256', '').update('abc').digest('hex'));
    expect(toHex(r.MD5)).toBe(createHmac('md5', '').update('abc').digest('hex'));
  });
});

describe('hashAll', () => {
  it('hashes UTF-8 text with every algorithm', async () => {
    const r = await hashAll('abc');
    expect(toHex(r['SHA-1'])).toBe('a9993e364706816aba3e25717850c26c9cd0d89d');
    expect(toHex(r['SHA-256'])).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
    const u = await hashAll('héllo 👋');
    expect(toHex(u['SHA-256'])).toBe(createHash('sha256').update('héllo 👋', 'utf8').digest('hex'));
  });
  it('formats as hex or Base64', async () => {
    const r = await hashAll('');
    expect(formatDigest(r['SHA-256'], 'base64')).toBe('47DEQpj8HBSa+/TImW+5JCeuQeRkm5NMpJWZG3hSuFU=');
    expect(formatDigest(r.MD5, 'hex')).toBe('d41d8cd98f00b204e9800998ecf8427e');
  });
});
