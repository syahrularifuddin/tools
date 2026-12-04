// Build and sign JWTs. Key handling and signing live in ../jwt-decoder/logic.
import { cryptoParams, derToPem, type Alg } from '../jwt-decoder/logic';
import { randomBytes, toBase64 } from '../secret-generator/logic';

export const headerJson = (alg: Alg) => JSON.stringify({ alg, typ: 'JWT' });

/** The payload must be a JSON object; it is signed in compact form. */
export function compactPayload(text: string): { json: string; error: '' } | { json: ''; error: string } {
  let v: unknown;
  try { v = JSON.parse(text); } catch { return { json: '', error: 'The payload is not valid JSON.' }; }
  if (!v || typeof v !== 'object' || Array.isArray(v)) return { json: '', error: 'The payload must be a JSON object, like {"sub":"123"}.' };
  return { json: JSON.stringify(v), error: '' };
}

/** Set (or replace) numeric claims in the payload text, keeping it pretty-printed. Unparseable text is returned unchanged. */
export function setClaims(text: string, claims: Record<string, number>): string {
  const p = compactPayload(text);
  if (p.error) return text;
  return JSON.stringify({ ...JSON.parse(p.json), ...claims }, null, 2);
}

/** Keys of one family are interchangeable between algorithms (an RSA key serves RS* and PS*). */
export function keyFamily(a: Alg): string {
  if (a.startsWith('HS')) return 'hmac';
  if (a.startsWith('RS') || a.startsWith('PS')) return 'rsa';
  return a === 'EdDSA' ? 'ed25519' : a;
}

/** A random HMAC secret as long as the hash output (RFC 7518 §3.2 minimum), Base64url. */
export const randomSecret = (a: Alg) => toBase64(randomBytes(Number(a.slice(2)) / 8), true);

export const NO_ED25519 = "This browser can't make Ed25519 keys. Use a recent Chrome, Firefox or Safari, or pick another algorithm.";

export async function generateKeyPair(a: Alg): Promise<{ privatePem: string; publicPem: string }> {
  const { importAlg } = cryptoParams(a);
  const params = keyFamily(a) === 'rsa' ? { ...importAlg, modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]) } : importAlg;
  let k: CryptoKeyPair;
  try {
    k = (await crypto.subtle.generateKey(params as RsaHashedKeyGenParams, true, ['sign', 'verify'])) as CryptoKeyPair;
  } catch (e) {
    // Older browsers have no Ed25519 in Web Crypto (NotSupportedError or similar).
    if (keyFamily(a) === 'ed25519') throw new Error(NO_ED25519);
    throw e;
  }
  return {
    privatePem: derToPem(new Uint8Array(await crypto.subtle.exportKey('pkcs8', k.privateKey)), 'PRIVATE KEY'),
    publicPem: derToPem(new Uint8Array(await crypto.subtle.exportKey('spki', k.publicKey)), 'PUBLIC KEY'),
  };
}
