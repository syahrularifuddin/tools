import { describe, expect, it } from 'vitest';
import { ALGS, cryptoParams, decodeJwt, derToPem, importJwsKey, lifetime, pemToDer, signJwt, verifyJwt, type Alg } from './logic';
import { toBase64 } from '../secret-generator/logic';

const DEMO = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ1c2VyLTQyIiwibmFtZSI6IkFuYSBQdXRyaSIsInJvbGUiOiJlZGl0b3IiLCJpYXQiOjE3NjcyMjU2MDAsImV4cCI6MTg5MzQ1NjAwMH0.lrSutH3ntCVECA4W8VaHGcGar3bcec-NhJgxRA5FxH4';
// RFC 7515 Appendix A.1 (HS256, key given as a Base64url JWK "k")
const RFC = 'eyJ0eXAiOiJKV1QiLA0KICJhbGciOiJIUzI1NiJ9.eyJpc3MiOiJqb2UiLA0KICJleHAiOjEzMDA4MTkzODAsDQogImh0dHA6Ly9leGFtcGxlLmNvbS9pc19yb290Ijp0cnVlfQ.dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk';
const RFC_KEY = 'AyM1SysPpbyDfgZld3umj1qzKObwVMkoqQ-EstJQLr_T-1qS0gZH75aKtMN3Yj0iPS4hcgUuTwjAzZr1Z9CAow';

describe('decodeJwt', () => {
  it('reads header and payload', () => {
    const d = decodeJwt(DEMO);
    expect(d.header).toEqual({ alg: 'HS256', typ: 'JWT' });
    expect(d.payload).toEqual({ sub: 'user-42', name: 'Ana Putri', role: 'editor', iat: 1767225600, exp: 1893456000 });
    expect(d.signature).toHaveLength(32);
  });
  it('accepts a Bearer prefix and whitespace', () => {
    expect(decodeJwt(`  Bearer ${DEMO}\n`).header.alg).toBe('HS256');
  });
  it('reads the RFC 7515 example with CRLFs in the JSON', () => {
    const d = decodeJwt(RFC);
    expect(d.payload).toEqual({ iss: 'joe', exp: 1300819380, 'http://example.com/is_root': true });
  });
  it('explains bad input', () => {
    expect(() => decodeJwt('')).toThrow(/Paste a JWT/);
    expect(() => decodeJwt('a.b')).toThrow(/3 parts/);
    expect(() => decodeJwt('a.b.c.d.e')).toThrow(/JWE/);
    expect(() => decodeJwt('e30.e30.%%%')).toThrow(/signature/);
    expect(() => decodeJwt('bm90IGpzb24.e30.')).toThrow(/header is not JSON/);
    expect(() => decodeJwt('W10.e30.')).toThrow(/JSON object/);
    expect(() => decodeJwt('e30.$$.')).toThrow(/payload/);
  });
  it('keeps a non-JSON payload as text', () => {
    expect(decodeJwt(`e30.${toBase64(new TextEncoder().encode('hello'), true)}.`).payload).toBe('hello');
  });
});

describe('verify HS*', () => {
  it('verifies the RFC 7515 A.1 token with its Base64url key', async () => {
    const key = await importJwsKey('HS256', RFC_KEY, 'verify', true);
    expect(await verifyJwt(decodeJwt(RFC), key, 'HS256')).toBe(true);
  });
  it('verifies the demo token and rejects a wrong secret or changed payload', async () => {
    const d = decodeJwt(DEMO);
    expect(await verifyJwt(d, await importJwsKey('HS256', 'halo-demo-secret', 'verify'), 'HS256')).toBe(true);
    expect(await verifyJwt(d, await importJwsKey('HS256', 'wrong', 'verify'), 'HS256')).toBe(false);
    const parts = DEMO.split('.');
    const forged = decodeJwt(`${parts[0]}.${toBase64(new TextEncoder().encode('{"sub":"admin"}'), true)}.${parts[2]}`);
    expect(await verifyJwt(forged, await importJwsKey('HS256', 'halo-demo-secret', 'verify'), 'HS256')).toBe(false);
  });
  it('signs to the known HS256 token (computed with node:crypto)', async () => {
    const key = await importJwsKey('HS256', 'halo-demo-secret', 'sign');
    expect(await signJwt('{"alg":"HS256","typ":"JWT"}', '{"sub":"user-42"}', key, 'HS256'))
      .toBe('eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ1c2VyLTQyIn0.NbZSpnWZAG74FU39egoOjS53PIIL2F8AwC6f0g6if00');
  });
  it('refuses an empty secret or bad Base64', async () => {
    await expect(importJwsKey('HS256', '', 'verify')).rejects.toThrow(/Enter the secret/);
    await expect(importJwsKey('HS256', '$$', 'verify', true)).rejects.toThrow(/Base64/);
  });
});

async function pair(a: Alg) {
  const { importAlg } = cryptoParams(a);
  const gen = a.startsWith('RS') || a.startsWith('PS')
    ? { ...importAlg, modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]) } : importAlg;
  const k = await crypto.subtle.generateKey(gen as RsaHashedKeyGenParams, true, ['sign', 'verify']) as CryptoKeyPair;
  return {
    privPem: derToPem(new Uint8Array(await crypto.subtle.exportKey('pkcs8', k.privateKey)), 'PRIVATE KEY'),
    pubPem: derToPem(new Uint8Array(await crypto.subtle.exportKey('spki', k.publicKey)), 'PUBLIC KEY'),
    privJwk: JSON.stringify(await crypto.subtle.exportKey('jwk', k.privateKey)),
    pubJwk: JSON.stringify(await crypto.subtle.exportKey('jwk', k.publicKey)),
  };
}

describe('asymmetric algorithms round-trip', () => {
  for (const a of ALGS.filter((x) => !x.startsWith('HS'))) {
    it(a, async () => {
      const p = await pair(a);
      const header = JSON.stringify({ alg: a, typ: 'JWT' });
      const token = await signJwt(header, '{"sub":"x"}', await importJwsKey(a, p.privPem, 'sign'), a);
      const d = decodeJwt(token);
      expect(await verifyJwt(d, await importJwsKey(a, p.pubPem, 'verify'), a)).toBe(true);
      expect(await verifyJwt(d, await importJwsKey(a, p.pubJwk, 'verify'), a)).toBe(true);
      // a private JWK pasted for verification works too (private parts are dropped)
      expect(await verifyJwt(d, await importJwsKey(a, p.privJwk, 'verify'), a)).toBe(true);
      const other = await pair(a);
      expect(await verifyJwt(d, await importJwsKey(a, other.pubPem, 'verify'), a)).toBe(false);
    }, 20_000);
  }
  it('ES256 signatures are raw r‖s (64 bytes)', async () => {
    const p = await pair('ES256');
    const t = await signJwt('{"alg":"ES256"}', '{}', await importJwsKey('ES256', p.privPem, 'sign'), 'ES256');
    expect(decodeJwt(t).signature).toHaveLength(64);
  });
});

describe('key errors', () => {
  it('explains wrong or unsupported keys', async () => {
    const p = await pair('ES256');
    await expect(importJwsKey('ES256', p.privPem, 'verify')).rejects.toThrow(/public key/);
    await expect(importJwsKey('ES256', p.pubPem, 'sign')).rejects.toThrow(/private key/);
    await expect(importJwsKey('RS256', p.pubPem, 'verify')).rejects.toThrow(/does not fit RS256/);
    await expect(importJwsKey('RS256', '-----BEGIN RSA PUBLIC KEY-----\nAAAA\n-----END RSA PUBLIC KEY-----', 'verify')).rejects.toThrow(/older format/);
    await expect(importJwsKey('RS256', '-----BEGIN CERTIFICATE-----\nAAAA\n-----END CERTIFICATE-----', 'verify')).rejects.toThrow(/Certificates/);
    await expect(importJwsKey('RS256', 'hello', 'verify')).rejects.toThrow(/Not a PEM/);
    await expect(importJwsKey('RS256', '', 'verify')).rejects.toThrow(/Paste the public key/);
  });
  it('PEM round-trips', () => {
    const der = new Uint8Array(100).map((_, i) => i);
    const pem = derToPem(der, 'PUBLIC KEY');
    expect(pem.split('\n')[1]).toHaveLength(64);
    expect(pemToDer(pem)).toEqual({ label: 'PUBLIC KEY', der });
  });
});

describe('lifetime', () => {
  it('reads exp and nbf at a given time', () => {
    expect(lifetime({ exp: 100 }, 99)).toEqual({ state: 'valid', at: 100 });
    expect(lifetime({ exp: 100 }, 100)).toEqual({ state: 'expired', at: 100 });
    expect(lifetime({ nbf: 50, exp: 100 }, 49)).toEqual({ state: 'early', at: 50 });
    expect(lifetime({ nbf: 50 }, 50)).toEqual({ state: 'open' });
    expect(lifetime({}, 1)).toEqual({ state: 'open' });
    expect(lifetime('text', 1)).toEqual({ state: 'open' });
    expect(lifetime({ exp: '100' }, 1000)).toEqual({ state: 'open' });
  });
});
