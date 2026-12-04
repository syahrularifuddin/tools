// Text hashing: SHA-1/2 and HMAC through Web Crypto; MD5 and HMAC-MD5 through our own md5.ts.
import { md5 } from './md5';
import { toBase64, toHex } from '../secret-generator/logic';

export type HashAlgo = 'MD5' | 'SHA-1' | 'SHA-256' | 'SHA-384' | 'SHA-512';
export const HASH_ALGOS: HashAlgo[] = ['MD5', 'SHA-1', 'SHA-256', 'SHA-384', 'SHA-512'];
export type OutFormat = 'hex' | 'base64';

/** RFC 2104 HMAC with our MD5 (Web Crypto has no MD5). */
function hmacMd5(key: Uint8Array, data: Uint8Array): Uint8Array {
  const k = new Uint8Array(64);
  k.set(key.length > 64 ? md5(key) : key);
  const pad = (x: number) => { const p = new Uint8Array(64 + data.length); for (let i = 0; i < 64; i++) p[i] = k[i] ^ x; return p; };
  const inner = pad(0x36); inner.set(data, 64);
  const outer = new Uint8Array(64 + 16); outer.set(pad(0x5c).subarray(0, 64)); outer.set(md5(inner), 64);
  return md5(outer);
}

export async function digest(algo: HashAlgo, data: Uint8Array<ArrayBuffer>, key?: Uint8Array<ArrayBuffer>): Promise<Uint8Array> {
  if (algo === 'MD5') return key ? hmacMd5(key, data) : md5(data);
  if (!key) return new Uint8Array(await crypto.subtle.digest(algo, data));
  // Web Crypto refuses empty HMAC keys; one zero byte is the same key after zero padding.
  const k = await crypto.subtle.importKey('raw', key.length ? key : new Uint8Array(1), { name: 'HMAC', hash: algo }, false, ['sign']);
  return new Uint8Array(await crypto.subtle.sign('HMAC', k, data));
}

export async function hashAll(text: string, key?: string): Promise<Record<HashAlgo, Uint8Array>> {
  const te = new TextEncoder();
  const data = te.encode(text), k = key === undefined ? undefined : te.encode(key);
  const out = await Promise.all(HASH_ALGOS.map((a) => digest(a, data, k)));
  return Object.fromEntries(HASH_ALGOS.map((a, i) => [a, out[i]])) as Record<HashAlgo, Uint8Array>;
}

export const formatDigest = (d: Uint8Array, f: OutFormat): string => (f === 'hex' ? toHex(d) : toBase64(d));
