// JSON Web Tokens (RFC 7519) with JWS signatures (RFC 7515/7518, RFC 8037 for EdDSA) via Web Crypto.
import { fromBase64, toBase64 } from '../secret-generator/logic';

export const ALGS = ['HS256', 'HS384', 'HS512', 'RS256', 'RS384', 'RS512', 'PS256', 'PS384', 'PS512', 'ES256', 'ES384', 'ES512', 'EdDSA'] as const;
export type Alg = (typeof ALGS)[number];
export const isAlg = (a: unknown): a is Alg => (ALGS as readonly unknown[]).includes(a);
export const isHmac = (a: Alg) => a.startsWith('HS');

const b64url = (b: Uint8Array) => toBase64(b, true);
const te = new TextEncoder();

export interface Decoded {
  header: Record<string, unknown>;
  payload: unknown;
  payloadText: string;
  signature: Uint8Array;
  signingInput: string;
}

function part(s: string, what: string): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(fromBase64(s));
  } catch {
    throw new Error(`The ${what} is not valid Base64url text.`);
  }
}

/** Split and decode a compact JWS. Throws an Error with a short message for anything else. */
export function decodeJwt(token: string): Decoded {
  const t = token.trim().replace(/^bearer\s+/i, '');
  if (!t) throw new Error('Paste a JWT: three Base64url parts separated by dots.');
  const parts = t.split('.');
  if (parts.length === 5) throw new Error('This is an encrypted JWT (JWE, 5 parts). It can only be read with the recipient\'s key.');
  if (parts.length !== 3) throw new Error(`A JWT has 3 parts separated by dots; this has ${parts.length}.`);
  let header: unknown;
  try { header = JSON.parse(part(parts[0], 'header')); } catch (e) { throw e instanceof SyntaxError ? new Error('The header is not JSON.') : e; }
  if (!header || typeof header !== 'object' || Array.isArray(header)) throw new Error('The header must be a JSON object.');
  const payloadText = part(parts[1], 'payload');
  let payload: unknown = payloadText;
  try { payload = JSON.parse(payloadText); } catch { /* not JSON: shown as text */ }
  let signature: Uint8Array;
  try { signature = fromBase64(parts[2]); } catch { throw new Error('The signature is not valid Base64url.'); }
  return { header: header as Record<string, unknown>, payload, payloadText, signature, signingInput: `${parts[0]}.${parts[1]}` };
}

const HASH = (a: Alg) => (a === 'EdDSA' ? '' : `SHA-${a.slice(2)}`);
const CURVE: Record<string, string> = { ES256: 'P-256', ES384: 'P-384', ES512: 'P-521' };

/** Web Crypto parameters for importing a key and for sign/verify. */
export function cryptoParams(a: Alg): { importAlg: RsaHashedImportParams | EcKeyImportParams | HmacImportParams | Algorithm; signAlg: Algorithm | RsaPssParams | EcdsaParams } {
  const hash = HASH(a);
  if (isHmac(a)) return { importAlg: { name: 'HMAC', hash }, signAlg: { name: 'HMAC' } };
  if (a.startsWith('RS')) return { importAlg: { name: 'RSASSA-PKCS1-v1_5', hash }, signAlg: { name: 'RSASSA-PKCS1-v1_5' } };
  if (a.startsWith('PS')) return { importAlg: { name: 'RSA-PSS', hash }, signAlg: { name: 'RSA-PSS', saltLength: Number(a.slice(2)) / 8 } as RsaPssParams };
  if (a.startsWith('ES')) return { importAlg: { name: 'ECDSA', namedCurve: CURVE[a] }, signAlg: { name: 'ECDSA', hash } as EcdsaParams };
  return { importAlg: { name: 'Ed25519' }, signAlg: { name: 'Ed25519' } };
}

// PEM <-> DER
export function pemToDer(pem: string): { label: string; der: Uint8Array<ArrayBuffer> } {
  const m = pem.match(/-----BEGIN ([A-Z0-9 ]+)-----([\s\S]*?)-----END \1-----/);
  if (!m) throw new Error('Not a PEM block.');
  return { label: m[1], der: fromBase64(m[2]) as Uint8Array<ArrayBuffer> };
}
export function derToPem(der: Uint8Array, label: string): string {
  const b = toBase64(der).replace(/.{64}(?=.)/g, '$&\n');
  return `-----BEGIN ${label}-----\n${b}\n-----END ${label}-----\n`;
}

const PRIVATE_JWK = ['d', 'p', 'q', 'dp', 'dq', 'qi', 'oth'];

/**
 * Import a key for a JWS algorithm.
 * HMAC: the secret as UTF-8 text, or Base64/Base64url bytes when `base64` is set.
 * Others: a PEM (PUBLIC KEY for verify, PRIVATE KEY for sign) or a JWK (JSON).
 */
export async function importJwsKey(a: Alg, text: string, use: 'sign' | 'verify', base64 = false): Promise<CryptoKey> {
  const { importAlg } = cryptoParams(a);
  if (isHmac(a)) {
    let raw: Uint8Array<ArrayBuffer>;
    try { raw = (base64 ? fromBase64(text) : te.encode(text)) as Uint8Array<ArrayBuffer>; } catch { throw new Error('The secret is not valid Base64.'); }
    if (!raw.length) throw new Error('Enter the secret.');
    return crypto.subtle.importKey('raw', raw, importAlg, false, [use]);
  }
  const t = text.trim();
  if (!t) throw new Error(use === 'verify' ? 'Paste the public key (PEM or JWK).' : 'Paste or generate a private key (PEM or JWK).');
  try {
    if (t.startsWith('{')) {
      const jwk = JSON.parse(t) as JsonWebKey & Record<string, unknown>;
      if (use === 'verify') for (const k of PRIVATE_JWK) delete jwk[k];
      delete jwk.key_ops; delete jwk.alg; delete jwk.use;
      return await crypto.subtle.importKey('jwk', jwk, importAlg, false, [use]);
    }
    const { label, der } = pemToDer(t);
    if (label === 'CERTIFICATE') throw new Error('Certificates are not supported here: paste the public key itself (BEGIN PUBLIC KEY).');
    if (/^(RSA|EC) (PUBLIC|PRIVATE) KEY$/.test(label)) throw new Error(`"${label}" is an older format. Convert it: openssl pkey -in key.pem${label.includes('PUBLIC') ? ' -pubin -pubout' : ''} -out new.pem`);
    if (use === 'verify' && label !== 'PUBLIC KEY') throw new Error('Paste the public key (BEGIN PUBLIC KEY).');
    if (use === 'sign' && label !== 'PRIVATE KEY') throw new Error('Paste the private key (BEGIN PRIVATE KEY).');
    return await crypto.subtle.importKey(use === 'verify' ? 'spki' : 'pkcs8', der, importAlg, false, [use]);
  } catch (e) {
    if (e instanceof Error && /^(Certificates|Paste|"|Not a PEM)/.test(e.message)) throw e;
    throw new Error(`This key does not fit ${a}. Check the algorithm and the key type.`);
  }
}

export async function verifyJwt(d: Decoded, key: CryptoKey, a: Alg): Promise<boolean> {
  return crypto.subtle.verify(cryptoParams(a).signAlg, key, d.signature as Uint8Array<ArrayBuffer>, te.encode(d.signingInput));
}

/** Sign header + payload (as given, so the output is byte-for-byte predictable). */
export async function signJwt(headerJson: string, payloadJson: string, key: CryptoKey, a: Alg): Promise<string> {
  const input = `${b64url(te.encode(headerJson))}.${b64url(te.encode(payloadJson))}`;
  const sig = new Uint8Array(await crypto.subtle.sign(cryptoParams(a).signAlg, key, te.encode(input)));
  return `${input}.${b64url(sig)}`;
}

export const CLAIMS: Record<string, string> = {
  iss: 'Issuer', sub: 'Subject', aud: 'Audience', exp: 'Expires', nbf: 'Not before', iat: 'Issued at', jti: 'Token ID',
  auth_time: 'Signed in at', azp: 'Authorized party', scope: 'Scope', nonce: 'Nonce', name: 'Name', email: 'Email',
};
export const TIME_CLAIMS = ['exp', 'nbf', 'iat', 'auth_time'];

export type Status = { state: 'valid' | 'expired' | 'early' | 'open'; at?: number };
/** Token lifetime at `now` (seconds). exp is exclusive, nbf inclusive (RFC 7519 §4.1.4–4.1.5). */
export function lifetime(payload: unknown, now: number): Status {
  const p = (payload && typeof payload === 'object' ? payload : {}) as Record<string, unknown>;
  const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : undefined);
  const exp = num(p.exp), nbf = num(p.nbf);
  if (exp !== undefined && now >= exp) return { state: 'expired', at: exp };
  if (nbf !== undefined && now < nbf) return { state: 'early', at: nbf };
  return exp !== undefined ? { state: 'valid', at: exp } : { state: 'open' };
}
