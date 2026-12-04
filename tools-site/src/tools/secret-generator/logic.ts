// Random bytes and the byte encodings shared by the security tools (hex, Base64, Base64url).

export type Format = 'hex' | 'base64' | 'base64url';

export function toHex(b: Uint8Array): string {
  let s = '';
  for (const x of b) s += x.toString(16).padStart(2, '0');
  return s;
}

export function fromHex(s: string): Uint8Array {
  const t = s.replace(/\s+/g, '');
  if (t.length % 2 || /[^0-9a-f]/i.test(t)) throw new Error('Not valid hex');
  const out = new Uint8Array(t.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(t.slice(i * 2, i * 2 + 2), 16);
  return out;
}

export function toBase64(b: Uint8Array, url = false): string {
  let bin = '';
  for (let i = 0; i < b.length; i += 0x8000) bin += String.fromCharCode(...b.subarray(i, i + 0x8000));
  const s = btoa(bin);
  return url ? s.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') : s;
}

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

/** Standard or URL-safe Base64, padding optional, whitespace ignored. Throws on anything else. */
export function fromBase64(s: string): Uint8Array {
  const t = s.replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/').replace(/=+$/, '');
  if (/[^A-Za-z0-9+/]/.test(t) || t.length % 4 === 1) throw new Error('Not valid Base64');
  // Own decoder: the lint bans atob() (it is a common way to hide URLs in code).
  const out = new Uint8Array(Math.floor((t.length * 6) / 8));
  let acc = 0, bits = 0, j = 0;
  for (let i = 0; i < t.length; i++) {
    acc = (acc << 6) | B64.indexOf(t[i]);
    bits += 6;
    if (bits >= 8) { bits -= 8; out[j++] = (acc >>> bits) & 255; }
  }
  return out;
}

export function encode(b: Uint8Array, f: Format): string {
  return f === 'hex' ? toHex(b) : toBase64(b, f === 'base64url');
}

export function randomBytes(n: number): Uint8Array<ArrayBuffer> {
  const b = new Uint8Array(n);
  for (let i = 0; i < n; i += 65536) crypto.getRandomValues(b.subarray(i, i + 65536));
  return b;
}

export const MAX_BYTES = 1024;
export const MAX_COUNT = 100;

export function validate(bytes: number, count: number): string | null {
  if (!Number.isInteger(bytes) || bytes < 1 || bytes > MAX_BYTES) return `Length must be a whole number of bytes from 1 to ${MAX_BYTES}.`;
  if (!Number.isInteger(count) || count < 1 || count > MAX_COUNT) return `How many must be from 1 to ${MAX_COUNT}.`;
  return null;
}

export function generate(bytes: number, count: number, f: Format, rand = randomBytes): string[] {
  return Array.from({ length: count }, () => encode(rand(bytes), f));
}

/** Length of the encoded text for n bytes. */
export function encodedLength(bytes: number, f: Format): number {
  if (f === 'hex') return bytes * 2;
  return f === 'base64' ? Math.ceil(bytes / 3) * 4 : Math.ceil((bytes * 8) / 6);
}
