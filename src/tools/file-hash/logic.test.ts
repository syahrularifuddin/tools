import { describe, expect, it } from 'vitest';
import { createHash, randomBytes } from 'node:crypto';
import { ALGOS, algoForLength, compareChecksum, fmtSize, normalizeChecksum, type Algo } from './logic';
import { createHasher } from './hashers';
import { toHex } from '../secret-generator/logic';

const node: Record<Algo, string> = { MD5: 'md5', 'SHA-1': 'sha1', 'SHA-256': 'sha256', 'SHA-384': 'sha384', 'SHA-512': 'sha512' };
const te = (s: string) => new TextEncoder().encode(s);
const hex = (a: Algo, d: Uint8Array) => toHex(createHasher(a).update(d).digest());

describe('known answers', () => {
  it('FIPS 180 "abc"', () => {
    expect(hex('SHA-1', te('abc'))).toBe('a9993e364706816aba3e25717850c26c9cd0d89d');
    expect(hex('SHA-256', te('abc'))).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
    expect(hex('SHA-384', te('abc'))).toBe('cb00753f45a35e8bb5a03d699ac65007272c32ab0eded1631a8b605a43ff5bed8086072ba1e7cc2358baeca134c825a7');
    expect(hex('SHA-512', te('abc'))).toBe('ddaf35a193617abacc417349ae20413112e6fa4e89a97ea20a9eeee64b55d39a2192992a274fc1a836ba3c23a3feebbd454d4423643ce80e2a9ac94fa54ca49f');
  });
  it('FIPS 180 two-block messages', () => {
    expect(hex('SHA-256', te('abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq'))).toBe('248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1');
    expect(hex('SHA-512', te('abcdefghbcdefghicdefghijdefghijkefghijklfghijklmghijklmnhijklmnoijklmnopjklmnopqklmnopqrlmnopqrsmnopqrstnopqrstu')))
      .toBe('8e959b75dae313da8cf4f72814fc143f8f7779c6eb9f7fa17299aeadb6889018501d289e4900f7e4331b99dec4b5433ac7d329eeb6dd26545e96e55b874be909');
  });
  it('empty input', () => {
    expect(hex('SHA-256', new Uint8Array())).toBe('e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
    expect(hex('MD5', new Uint8Array())).toBe('d41d8cd98f00b204e9800998ecf8427e');
  });
});

describe('matches node:crypto', () => {
  it('for every length around the block boundaries', () => {
    for (const a of ALGOS) for (let n = 0; n <= 300; n += n < 140 ? 1 : 7) {
      const d = randomBytes(n);
      expect(hex(a, d), `${a} n=${n}`).toBe(createHash(node[a]).update(d).digest('hex'));
    }
  });
  it('when fed in uneven chunks', () => {
    const d = randomBytes(10_000);
    for (const a of ALGOS) {
      const h = createHasher(a);
      for (let i = 0, step = 1; i < d.length; i += step, step = (step * 7 + 3) % 517) h.update(d.subarray(i, i + step));
      expect(toHex(h.digest())).toBe(createHash(node[a]).update(d).digest('hex'));
    }
  });
});

describe('checksum helpers', () => {
  it('pulls the hex out of common formats', () => {
    const h = 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855';
    expect(normalizeChecksum(`  ${h.toUpperCase()}  `)).toBe(h);
    expect(normalizeChecksum(`${h}  ubuntu.iso`)).toBe(h);
    expect(normalizeChecksum(`SHA256 (ubuntu.iso) = ${h}`)).toBe(h);
    expect(normalizeChecksum('not a hash')).toBe('');
  });
  it('guesses the algorithm by length', () => {
    expect(algoForLength(32)).toBe('MD5');
    expect(algoForLength(40)).toBe('SHA-1');
    expect(algoForLength(128)).toBe('SHA-512');
    expect(algoForLength(50)).toBeNull();
  });
  it('compares, or names the algorithm a pasted checksum belongs to', () => {
    const sha256 = 'a'.repeat(64);
    expect(compareChecksum('', sha256, 'SHA-256')).toBeNull();
    expect(compareChecksum(sha256, sha256, 'SHA-256')).toBe('match');
    expect(compareChecksum('b'.repeat(64), sha256, 'SHA-256')).toBe('differs');
    expect(compareChecksum('b'.repeat(40), sha256, 'SHA-256')).toBe('SHA-1');
    expect(compareChecksum('b'.repeat(50), sha256, 'SHA-256')).toBe('differs');
  });
});

describe('fmtSize', () => {
  it('matches lib/files fmtBytes', async () => {
    const { fmtBytes } = await import('../../lib/files');
    for (const n of [0, 273, 999, 1000, 4_200_000, 12_345_678_901, -1]) expect(fmtSize(n)).toBe(fmtBytes(n));
  });
});
