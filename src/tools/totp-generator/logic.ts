// TOTP (RFC 6238) on top of HOTP (RFC 4226), with Base32 (RFC 4648) secrets and otpauth:// URIs.

export type OtpAlgo = 'SHA-1' | 'SHA-256' | 'SHA-512';
const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

export function base32Encode(b: Uint8Array, pad = true): string {
  let out = '', acc = 0, bits = 0;
  for (const x of b) {
    acc = (acc << 8) | x; bits += 8;
    while (bits >= 5) { bits -= 5; out += B32[(acc >>> bits) & 31]; }
  }
  if (bits) out += B32[(acc << (5 - bits)) & 31];
  return pad ? out + '='.repeat((8 - (out.length % 8)) % 8) : out;
}

/** Case-insensitive; spaces, hyphens and "=" padding are ignored. Throws on other characters. */
export function base32Decode(s: string): Uint8Array {
  const t = s.toUpperCase().replace(/[\s-]+/g, '').replace(/=+$/, '');
  if (!t) throw new Error('Enter a secret.');
  if (/[^A-Z2-7]/.test(t)) throw new Error('A Base32 secret uses only the letters A–Z and the digits 2–7.');
  if (t.length < 2) throw new Error('The secret is too short.');
  const out = new Uint8Array(Math.floor((t.length * 5) / 8));
  let acc = 0, bits = 0, j = 0;
  for (const c of t) {
    acc = (acc << 5) | B32.indexOf(c); bits += 5;
    if (bits >= 8) { bits -= 8; out[j++] = (acc >>> bits) & 255; }
  }
  return out;
}

export async function hotp(key: Uint8Array, counter: number, digits = 6, algo: OtpAlgo = 'SHA-1'): Promise<string> {
  const msg = new Uint8Array(8);
  let c = counter;
  for (let i = 7; i >= 0; i--) { msg[i] = c % 256; c = Math.floor(c / 256); }
  const k = await crypto.subtle.importKey('raw', key as Uint8Array<ArrayBuffer>, { name: 'HMAC', hash: algo }, false, ['sign']);
  const h = new Uint8Array(await crypto.subtle.sign('HMAC', k, msg));
  const o = h[h.length - 1] & 15; // dynamic truncation
  const bin = ((h[o] & 0x7f) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3];
  return String(bin % 10 ** digits).padStart(digits, '0');
}

export const counterAt = (unixSeconds: number, period = 30) => Math.floor(unixSeconds / period);

export function totp(key: Uint8Array, unixSeconds: number, digits = 6, period = 30, algo: OtpAlgo = 'SHA-1'): Promise<string> {
  return hotp(key, counterAt(unixSeconds, period), digits, algo);
}

export interface UriOpts { issuer: string; account: string; secret: string; algo: OtpAlgo; digits: number; period: number }
/** Key URI as authenticator apps read it: otpauth://totp/Issuer:account?secret=…&issuer=… */
export function otpauthUri(o: UriOpts): string {
  const label = o.issuer ? `${encodeURIComponent(o.issuer)}:${encodeURIComponent(o.account)}` : encodeURIComponent(o.account);
  const q = [`secret=${o.secret.toUpperCase().replace(/[\s=-]/g, '')}`];
  if (o.issuer) q.push(`issuer=${encodeURIComponent(o.issuer)}`);
  q.push(`algorithm=${o.algo.replace('-', '')}`, `digits=${o.digits}`, `period=${o.period}`);
  return `otpauth://totp/${label}?${q.join('&')}`;
}

export function validatePeriod(p: number): string | null {
  return Number.isInteger(p) && p >= 1 && p <= 3600 ? null : 'Period must be a whole number of seconds from 1 to 3600.';
}
