// Key pairs with Web Crypto, exported as PEM (PKCS#8 / SPKI), JWK or OpenSSH.
import { derToPem } from '../jwt-decoder/logic';
import { fromBase64, randomBytes, toBase64 } from '../secret-generator/logic';

export const KEY_TYPES = {
  Ed25519: { label: 'Ed25519', gen: { name: 'Ed25519' } },
  'P-256': { label: 'ECDSA P-256', gen: { name: 'ECDSA', namedCurve: 'P-256' } },
  'P-384': { label: 'ECDSA P-384', gen: { name: 'ECDSA', namedCurve: 'P-384' } },
  'RSA-2048': { label: 'RSA 2048-bit', gen: { name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048 } },
  'RSA-3072': { label: 'RSA 3072-bit', gen: { name: 'RSASSA-PKCS1-v1_5', modulusLength: 3072 } },
  'RSA-4096': { label: 'RSA 4096-bit', gen: { name: 'RSASSA-PKCS1-v1_5', modulusLength: 4096 } },
} as const;
export type KeyType = keyof typeof KEY_TYPES;
export type KeyFormat = 'pem' | 'jwk' | 'openssh';

export async function generateKeys(t: KeyType): Promise<CryptoKeyPair> {
  const g = KEY_TYPES[t].gen;
  const params = 'modulusLength' in g ? { ...g, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' } : g;
  return (await crypto.subtle.generateKey(params, true, ['sign', 'verify'])) as CryptoKeyPair;
}

const cleanJwk = (j: JsonWebKey) => { delete j.key_ops; delete j.ext; return j; };

export interface Exported { privateKey: string; publicKey: string; fingerprint?: string; files: [string, string] }

export async function exportKeys(pair: CryptoKeyPair, t: KeyType, f: KeyFormat, comment = ''): Promise<Exported> {
  if (f === 'pem') {
    return {
      privateKey: derToPem(new Uint8Array(await crypto.subtle.exportKey('pkcs8', pair.privateKey)), 'PRIVATE KEY'),
      publicKey: derToPem(new Uint8Array(await crypto.subtle.exportKey('spki', pair.publicKey)), 'PUBLIC KEY'),
      files: ['private-key.pem', 'public-key.pem'],
    };
  }
  const priv = cleanJwk(await crypto.subtle.exportKey('jwk', pair.privateKey));
  if (f === 'jwk') {
    const pub = cleanJwk(await crypto.subtle.exportKey('jwk', pair.publicKey));
    return { privateKey: JSON.stringify(priv, null, 2), publicKey: JSON.stringify(pub, null, 2), files: ['private-key.jwk.json', 'public-key.jwk.json'] };
  }
  const name = t === 'Ed25519' ? 'id_ed25519' : t.startsWith('RSA') ? 'id_rsa' : 'id_ecdsa';
  const blob = sshPublicBlob(priv);
  return {
    privateKey: sshPrivateKey(priv, comment),
    publicKey: `${sshKeyName(priv)} ${toBase64(blob)}${comment ? ` ${comment}` : ''}\n`,
    fingerprint: await sshFingerprint(blob),
    files: [name, `${name}.pub`],
  };
}

// --- OpenSSH wire format (RFC 4251 §5): uint32, string, mpint ---
const u32 = (n: number) => new Uint8Array([n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255]);
const cat = (...parts: Uint8Array[]) => {
  const out = new Uint8Array(parts.reduce((a, p) => a + p.length, 0));
  let o = 0;
  for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
};
const str = (b: Uint8Array | string) => { const d = typeof b === 'string' ? new TextEncoder().encode(b) : b; return cat(u32(d.length), d); };
/** Positive big-endian integer, minimal, with a 0x00 in front if the top bit is set. */
export function mpint(b: Uint8Array): Uint8Array {
  let i = 0;
  while (i < b.length && b[i] === 0) i++;
  const v = b.subarray(i);
  return str(v.length && v[0] & 0x80 ? cat(new Uint8Array([0]), v) : v);
}
const b = (s?: string) => fromBase64(s ?? '');
const CURVES: Record<string, string> = { 'P-256': 'nistp256', 'P-384': 'nistp384', 'P-521': 'nistp521' };

export function sshKeyName(j: JsonWebKey): string {
  if (j.kty === 'OKP') return 'ssh-ed25519';
  if (j.kty === 'RSA') return 'ssh-rsa';
  return `ecdsa-sha2-${CURVES[j.crv!]}`;
}

export function sshPublicBlob(j: JsonWebKey): Uint8Array {
  const name = sshKeyName(j);
  if (j.kty === 'OKP') return cat(str(name), str(b(j.x)));
  if (j.kty === 'RSA') return cat(str(name), mpint(b(j.e)), mpint(b(j.n)));
  return cat(str(name), str(CURVES[j.crv!]), str(cat(new Uint8Array([4]), b(j.x), b(j.y))));
}

/** Unencrypted "openssh-key-v1" private key, as ssh-keygen writes it. `check` is the random check int. */
export function sshPrivateKey(j: JsonWebKey, comment = '', check = new DataView(randomBytes(4).buffer).getUint32(0)): string {
  const name = sshKeyName(j);
  let fields: Uint8Array;
  if (j.kty === 'OKP') fields = cat(str(b(j.x)), str(cat(b(j.d), b(j.x))));
  else if (j.kty === 'RSA') fields = cat(mpint(b(j.n)), mpint(b(j.e)), mpint(b(j.d)), mpint(b(j.qi)), mpint(b(j.p)), mpint(b(j.q)));
  else fields = cat(str(CURVES[j.crv!]), str(cat(new Uint8Array([4]), b(j.x), b(j.y))), mpint(b(j.d)));
  let priv = cat(u32(check), u32(check), str(name), fields, str(comment));
  const padLen = (8 - (priv.length % 8)) % 8;
  priv = cat(priv, Uint8Array.from({ length: padLen }, (_, i) => i + 1));
  const body = cat(new TextEncoder().encode('openssh-key-v1\0'), str('none'), str('none'), str(''), u32(1), str(sshPublicBlob(j)), str(priv));
  const b64 = toBase64(body).replace(/.{70}(?=.)/g, '$&\n');
  return `-----BEGIN OPENSSH PRIVATE KEY-----\n${b64}\n-----END OPENSSH PRIVATE KEY-----\n`;
}

/** "SHA256:…" as ssh-keygen -l prints it (unpadded Base64 of SHA-256 of the public key blob). */
export async function sshFingerprint(blob: Uint8Array): Promise<string> {
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', blob as Uint8Array<ArrayBuffer>));
  return `SHA256:${toBase64(h).replace(/=+$/, '')}`;
}
