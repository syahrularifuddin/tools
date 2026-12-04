// MD5 (RFC 1321), incremental. Broken for security (collisions are cheap); kept for checksums only.

/** Shared Merkle–Damgård buffering: feeds whole blocks to `compress`, pads in `digest`. */
export abstract class BlockHash {
  private buf: Uint8Array;
  private pos = 0;
  private len = 0;
  constructor(private block: number, private littleEndianLength = false) { this.buf = new Uint8Array(block); }
  protected abstract compress(d: Uint8Array, o: number): void;
  protected abstract output(): Uint8Array;

  update(data: Uint8Array): this {
    let i = 0;
    this.len += data.length;
    if (this.pos) {
      const take = Math.min(this.block - this.pos, data.length);
      this.buf.set(data.subarray(0, take), this.pos);
      this.pos += take; i = take;
      if (this.pos < this.block) return this;
      this.compress(this.buf, 0); this.pos = 0;
    }
    for (; i + this.block <= data.length; i += this.block) this.compress(data, i);
    this.buf.set(data.subarray(i), 0);
    this.pos = data.length - i;
    return this;
  }

  digest(): Uint8Array {
    const bits = this.len * 8;
    const lenBytes = this.block === 128 ? 16 : 8;
    const padLen = ((this.block - ((this.len + 1 + lenBytes) % this.block)) % this.block) + 1 + lenBytes;
    const pad = new Uint8Array(padLen);
    pad[0] = 0x80;
    const hi = Math.floor(bits / 2 ** 32), lo = bits % 2 ** 32;
    const at = padLen - 8;
    for (let k = 0; k < 4; k++) {
      if (this.littleEndianLength) { pad[at + k] = (lo >>> (8 * k)) & 255; pad[at + 4 + k] = (hi >>> (8 * k)) & 255; }
      else { pad[at + k] = (hi >>> (24 - 8 * k)) & 255; pad[at + 4 + k] = (lo >>> (24 - 8 * k)) & 255; }
    }
    this.update(pad);
    return this.output();
  }
}

const S = [7, 12, 17, 22, 5, 9, 14, 20, 4, 11, 16, 23, 6, 10, 15, 21];
let K: number[] | null = null; // built on first use: no import-time side effects

export class Md5 extends BlockHash {
  private h = [0x67452301, 0xefcdab89, 0x98badcfe, 0x10325476];
  private x = new Int32Array(16);
  private k = (K ??= Array.from({ length: 64 }, (_, i) => Math.floor(Math.abs(Math.sin(i + 1)) * 2 ** 32) >>> 0));
  constructor() { super(64, true); }

  protected compress(d: Uint8Array, o: number): void {
    const x = this.x;
    for (let i = 0; i < 16; i++) x[i] = d[o + i * 4] | (d[o + i * 4 + 1] << 8) | (d[o + i * 4 + 2] << 16) | (d[o + i * 4 + 3] << 24);
    let [a, b, c, dd] = this.h;
    for (let i = 0; i < 64; i++) {
      let f: number, g: number;
      if (i < 16) { f = (b & c) | (~b & dd); g = i; }
      else if (i < 32) { f = (dd & b) | (~dd & c); g = (5 * i + 1) % 16; }
      else if (i < 48) { f = b ^ c ^ dd; g = (3 * i + 5) % 16; }
      else { f = c ^ (b | ~dd); g = (7 * i) % 16; }
      const s = S[(i >> 4) * 4 + (i % 4)];
      const t = (a + f + this.k[i] + x[g]) | 0;
      a = dd; dd = c; c = b;
      b = (b + ((t << s) | (t >>> (32 - s)))) | 0;
    }
    this.h = [(this.h[0] + a) | 0, (this.h[1] + b) | 0, (this.h[2] + c) | 0, (this.h[3] + dd) | 0];
  }

  protected output(): Uint8Array {
    const out = new Uint8Array(16);
    this.h.forEach((v, i) => { for (let k = 0; k < 4; k++) out[i * 4 + k] = (v >>> (8 * k)) & 255; });
    return out;
  }
}

export const md5 = (data: Uint8Array): Uint8Array => new Md5().update(data).digest();
