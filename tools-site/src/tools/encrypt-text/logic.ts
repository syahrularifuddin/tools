// Password encryption: AES-256-GCM with a PBKDF2-SHA256 key, in a small versioned container.
//
// Layout (all integers big-endian):
//   0  4  magic "HALO" (48 41 4C 4F)
//   4  1  format version = 1
//   5  4  PBKDF2 iterations (600,000)
//   9 16  salt (random)
//  25 12  AES-GCM IV (random)
//  37  …  ciphertext followed by the 16-byte GCM tag
// Bytes 0–36 are the GCM additional data, so changing any header field fails authentication.
import { fromBase64, randomBytes, toBase64 } from '../secret-generator/logic';

export const MAGIC = [0x48, 0x41, 0x4c, 0x4f];
export const VERSION = 1;
export const ITERATIONS = 600_000;
export const MAX_ITERATIONS = 10_000_000;
export const HEADER = 37;
export const TAG = 16;
/** Web Crypto encrypts in one piece, so the whole file must fit in memory twice. */
export const MAX_FILE = 512 * 1024 * 1024;

export class CryptError extends Error {}

const enc = (s: string) => new TextEncoder().encode(s.normalize('NFC'));

export async function deriveKey(password: string, salt: Uint8Array, iterations: number): Promise<CryptoKey> {
  const base = await crypto.subtle.importKey('raw', enc(password), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: salt as Uint8Array<ArrayBuffer>, iterations }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}

export async function encryptBytes(plain: Uint8Array, password: string, o: { salt?: Uint8Array; iv?: Uint8Array; iterations?: number } = {}): Promise<Uint8Array> {
  const iterations = o.iterations ?? ITERATIONS;
  const salt = o.salt ?? randomBytes(16), iv = o.iv ?? randomBytes(12);
  const header = new Uint8Array(HEADER);
  header.set(MAGIC, 0);
  header[4] = VERSION;
  new DataView(header.buffer).setUint32(5, iterations);
  header.set(salt, 9);
  header.set(iv, 25);
  const key = await deriveKey(password, salt, iterations);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv as Uint8Array<ArrayBuffer>, additionalData: header }, key, plain as Uint8Array<ArrayBuffer>));
  const out = new Uint8Array(HEADER + ct.length);
  out.set(header);
  out.set(ct, HEADER);
  return out;
}

export function readHeader(data: Uint8Array): { iterations: number; salt: Uint8Array; iv: Uint8Array } {
  if (data.length < 5 || MAGIC.some((m, i) => data[i] !== m)) throw new CryptError('This was not encrypted with this tool: the "HALO" header is missing.');
  if (data[4] !== VERSION) throw new CryptError(`This uses format version ${data[4]}, which this page does not know. It may come from a newer version of Halo Tools.`);
  if (data.length < HEADER + TAG) throw new CryptError('The data is cut short.');
  const iterations = new DataView(data.buffer, data.byteOffset).getUint32(5);
  if (iterations < ITERATIONS || iterations > MAX_ITERATIONS) throw new CryptError('The header is damaged (unexpected iteration count).');
  return { iterations, salt: data.slice(9, 25), iv: data.slice(25, 37) };
}

export async function decryptBytes(data: Uint8Array, password: string): Promise<Uint8Array> {
  const h = readHeader(data);
  const key = await deriveKey(password, h.salt, h.iterations);
  try {
    return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: h.iv as Uint8Array<ArrayBuffer>, additionalData: data.slice(0, HEADER) }, key, data.slice(HEADER)));
  } catch {
    throw new CryptError('Wrong password, or the data was changed or cut short.');
  }
}

/** Text in, Base64 out (the whole container). */
export async function encryptText(text: string, password: string): Promise<string> {
  return toBase64(await encryptBytes(new TextEncoder().encode(text), password));
}

export async function decryptText(b64: string, password: string): Promise<string> {
  let data: Uint8Array;
  try { data = fromBase64(b64); } catch { throw new CryptError('This is not Base64 text. Paste the whole encrypted text.'); }
  const plain = await decryptBytes(data, password);
  try { return new TextDecoder('utf-8', { fatal: true }).decode(plain); } catch { throw new CryptError('Decrypted, but the result is not text. It may be a file: use Decrypt File.'); }
}

export function validatePassword(pw: string): string | null {
  return pw ? null : 'Enter a password.';
}
