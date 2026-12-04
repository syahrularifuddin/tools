// Incremental SHA-1, SHA-256, SHA-384 and SHA-512 (FIPS 180-4), so big files can be hashed in chunks
// (Web Crypto's digest() needs the whole file in memory at once). Checked against node:crypto in tests.
// Only the worker imports this file, so the page itself stays small.
import { BlockHash, Md5 } from '../hash-generator/md5';
import type { Algo } from './logic';

// Round constants and initial values are the fractional parts of square and cube roots of primes,
// computed exactly with integer roots instead of copied tables.
function primes(): number[] {
  const p: number[] = [];
  for (let n = 2; p.length < 80; n++) if (p.every((q) => n % q)) p.push(n);
  return p;
}
function iroot(n: bigint, k: bigint): bigint {
  let x = 1n << BigInt(Math.ceil(n.toString(2).length / Number(k)));
  for (;;) {
    const y = ((k - 1n) * x + n / x ** (k - 1n)) / k;
    if (y >= x) return x;
    x = y;
  }
}
/** First `bits` bits of the fractional part of the k-th root of p. */
const frac = (p: number, k: bigint, bits: number) => iroot(BigInt(p) << (BigInt(bits) * k), k) & ((1n << BigInt(bits)) - 1n);

// Built on first use, so importing this module has no side effects (it tree-shakes away when unused).
let T: { K256: Int32Array; H256: number[]; K512: Int32Array; H512: Int32Array; H384: Int32Array } | null = null;
function tables() {
  if (!T) {
    const P = primes();
    T = {
      K256: new Int32Array(P.slice(0, 64).map((p) => Number(frac(p, 3n, 32)))),
      H256: P.slice(0, 8).map((p) => Number(frac(p, 2n, 32))),
      K512: split64(P.map((p) => frac(p, 3n, 64))),
      H512: split64(P.slice(0, 8).map((p) => frac(p, 2n, 64))),
      H384: split64(P.slice(8, 16).map((p) => frac(p, 2n, 64))),
    };
  }
  return T;
}

const rotr = (x: number, n: number) => (x >>> n) | (x << (32 - n));
const be32 = (d: Uint8Array, o: number) => (d[o] << 24) | (d[o + 1] << 16) | (d[o + 2] << 8) | d[o + 3];
function out32(words: ArrayLike<number>, n = words.length): Uint8Array {
  const out = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) out[i * 4 + k] = (words[i] >>> (24 - 8 * k)) & 255;
  return out;
}

export class Sha1 extends BlockHash {
  private h = new Int32Array([0x67452301, 0xefcdab89, 0x98badcfe, 0x10325476, 0xc3d2e1f0]);
  private w = new Int32Array(80);
  constructor() { super(64); }
  protected compress(d: Uint8Array, o: number): void {
    const w = this.w;
    for (let i = 0; i < 16; i++) w[i] = be32(d, o + i * 4);
    for (let i = 16; i < 80; i++) { const x = w[i - 3] ^ w[i - 8] ^ w[i - 14] ^ w[i - 16]; w[i] = (x << 1) | (x >>> 31); }
    let [a, b, c, dd, e] = this.h;
    for (let i = 0; i < 80; i++) {
      const f = i < 20 ? (b & c) | (~b & dd) : i < 40 ? b ^ c ^ dd : i < 60 ? (b & c) | (b & dd) | (c & dd) : b ^ c ^ dd;
      const k = i < 20 ? 0x5a827999 : i < 40 ? 0x6ed9eba1 : i < 60 ? 0x8f1bbcdc : 0xca62c1d6;
      const t = (((a << 5) | (a >>> 27)) + f + e + k + w[i]) | 0;
      e = dd; dd = c; c = (b << 30) | (b >>> 2); b = a; a = t;
    }
    const h = this.h;
    h[0] += a; h[1] += b; h[2] += c; h[3] += dd; h[4] += e;
  }
  protected output(): Uint8Array { return out32(this.h); }
}


export class Sha256 extends BlockHash {
  private h = new Int32Array(tables().H256);
  private w = new Int32Array(64);
  private k = tables().K256;
  constructor() { super(64); }
  protected compress(d: Uint8Array, o: number): void {
    const w = this.w;
    for (let i = 0; i < 16; i++) w[i] = be32(d, o + i * 4);
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
    }
    let [a, b, c, dd, e, f, g, h] = this.h;
    for (let i = 0; i < 64; i++) {
      const t1 = (h + (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) + ((e & f) ^ (~e & g)) + this.k[i] + w[i]) | 0;
      const t2 = ((rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
      h = g; g = f; f = e; e = (dd + t1) | 0; dd = c; c = b; b = a; a = (t1 + t2) | 0;
    }
    const s = this.h;
    s[0] += a; s[1] += b; s[2] += c; s[3] += dd; s[4] += e; s[5] += f; s[6] += g; s[7] += h;
  }
  protected output(): Uint8Array { return out32(this.h); }
}

// SHA-512 works on 64-bit words, kept as hi/lo pairs of 32-bit ints.
const split64 = (v: bigint[]) => { const a = new Int32Array(v.length * 2); v.forEach((x, i) => { a[2 * i] = Number(x >> 32n) | 0; a[2 * i + 1] = Number(x & 0xffffffffn) | 0; }); return a; };

export class Sha512 extends BlockHash {
  private h: Int32Array;
  private w = new Int32Array(160);
  private k = tables().K512;
  constructor(private bits: 384 | 512 = 512) { super(128); this.h = new Int32Array(bits === 384 ? tables().H384 : tables().H512); }

  protected compress(d: Uint8Array, o: number): void {
    const w = this.w;
    for (let i = 0; i < 32; i++) w[i] = be32(d, o + i * 4);
    for (let i = 16; i < 80; i++) {
      // σ0 = rotr1 ^ rotr8 ^ shr7, σ1 = rotr19 ^ rotr61 ^ shr6
      let xh = w[2 * (i - 15)], xl = w[2 * (i - 15) + 1];
      const s0h = ((xh >>> 1) | (xl << 31)) ^ ((xh >>> 8) | (xl << 24)) ^ (xh >>> 7);
      const s0l = ((xl >>> 1) | (xh << 31)) ^ ((xl >>> 8) | (xh << 24)) ^ ((xl >>> 7) | (xh << 25));
      xh = w[2 * (i - 2)]; xl = w[2 * (i - 2) + 1];
      const s1h = ((xh >>> 19) | (xl << 13)) ^ ((xl >>> 29) | (xh << 3)) ^ (xh >>> 6);
      const s1l = ((xl >>> 19) | (xh << 13)) ^ ((xh >>> 29) | (xl << 3)) ^ ((xl >>> 6) | (xh << 26));
      let lo = (s0l >>> 0) + (s1l >>> 0) + (w[2 * (i - 7) + 1] >>> 0) + (w[2 * (i - 16) + 1] >>> 0);
      const hi = s0h + s1h + w[2 * (i - 7)] + w[2 * (i - 16)] + Math.floor(lo / 2 ** 32);
      lo >>>= 0;
      w[2 * i] = hi | 0; w[2 * i + 1] = lo | 0;
    }
    const H = this.h, K512 = this.k;
    let ah = H[0], al = H[1], bh = H[2], bl = H[3], ch = H[4], cl = H[5], dh = H[6], dl = H[7];
    let eh = H[8], el = H[9], fh = H[10], fl = H[11], gh = H[12], gl = H[13], hh = H[14], hl = H[15];
    for (let i = 0; i < 80; i++) {
      // Σ1(e) = rotr14 ^ rotr18 ^ rotr41
      const S1h = ((eh >>> 14) | (el << 18)) ^ ((eh >>> 18) | (el << 14)) ^ ((el >>> 9) | (eh << 23));
      const S1l = ((el >>> 14) | (eh << 18)) ^ ((el >>> 18) | (eh << 14)) ^ ((eh >>> 9) | (el << 23));
      const chh = (eh & fh) ^ (~eh & gh), chl = (el & fl) ^ (~el & gl);
      let t1l = (hl >>> 0) + (S1l >>> 0) + (chl >>> 0) + (K512[2 * i + 1] >>> 0) + (w[2 * i + 1] >>> 0);
      const t1h = (hh + S1h + chh + K512[2 * i] + w[2 * i] + Math.floor(t1l / 2 ** 32)) | 0;
      t1l >>>= 0;
      // Σ0(a) = rotr28 ^ rotr34 ^ rotr39
      const S0h = ((ah >>> 28) | (al << 4)) ^ ((al >>> 2) | (ah << 30)) ^ ((al >>> 7) | (ah << 25));
      const S0l = ((al >>> 28) | (ah << 4)) ^ ((ah >>> 2) | (al << 30)) ^ ((ah >>> 7) | (al << 25));
      const mjh = (ah & bh) ^ (ah & ch) ^ (bh & ch), mjl = (al & bl) ^ (al & cl) ^ (bl & cl);
      let t2l = (S0l >>> 0) + (mjl >>> 0);
      const t2h = (S0h + mjh + Math.floor(t2l / 2 ** 32)) | 0;
      t2l >>>= 0;
      hh = gh; hl = gl; gh = fh; gl = fl; fh = eh; fl = el;
      let l = (dl >>> 0) + t1l;
      eh = (dh + t1h + Math.floor(l / 2 ** 32)) | 0; el = l | 0;
      dh = ch; dl = cl; ch = bh; cl = bl; bh = ah; bl = al;
      l = t1l + t2l;
      ah = (t1h + t2h + Math.floor(l / 2 ** 32)) | 0; al = l | 0;
    }
    const add = (i: number, h: number, l: number) => {
      const s = (H[i + 1] >>> 0) + (l >>> 0);
      H[i] = (H[i] + h + Math.floor(s / 2 ** 32)) | 0; H[i + 1] = s | 0;
    };
    add(0, ah, al); add(2, bh, bl); add(4, ch, cl); add(6, dh, dl); add(8, eh, el); add(10, fh, fl); add(12, gh, gl); add(14, hh, hl);
  }
  protected output(): Uint8Array { return out32(this.h, this.bits / 32); }
}

export function createHasher(algo: Algo): BlockHash {
  switch (algo) {
    case 'MD5': return new Md5();
    case 'SHA-1': return new Sha1();
    case 'SHA-256': return new Sha256();
    case 'SHA-384': return new Sha512(384);
    case 'SHA-512': return new Sha512(512);
  }
}
