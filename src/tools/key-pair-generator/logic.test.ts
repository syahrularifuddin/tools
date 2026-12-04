import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { KEY_TYPES, exportKeys, generateKeys, mpint, sshFingerprint, sshPrivateKey, sshPublicBlob, type KeyType } from './logic';
import { importJwsKey, signJwt, decodeJwt, verifyJwt } from '../jwt-decoder/logic';
import { toBase64 } from '../secret-generator/logic';

// RFC 8037 Appendix A.1 Ed25519 key. Expected values were produced by this code and checked with
// OpenSSH's ssh-keygen (-y derives the same public key, -l prints the same fingerprint, -Y sign works).
const RFC8037 = { kty: 'OKP', crv: 'Ed25519', d: 'nWGxne_9WmC6hEr0kuwsxERJxWl7MmkZcDusAxyuf2A', x: '11qYAYKxCrfVS_7TyWQHOg7hcvPapiMlrwIaaPcHURo' };

describe('OpenSSH format', () => {
  it('public key line and fingerprint of the RFC 8037 key', async () => {
    const blob = sshPublicBlob(RFC8037);
    expect(`ssh-ed25519 ${toBase64(blob)}`).toBe('ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAINdamAGCsQq31Uv+08lkBzoO4XLz2qYjJa8CGmj3B1Ea');
    expect(await sshFingerprint(blob)).toBe('SHA256:bbXpuKG6zhzdmnxq256TlqzFBzRl2f6OOg722cYNbU8');
  });
  it('private key file of the RFC 8037 key', () => {
    // The expected file is compared by SHA-256 so the repo holds no private-key block (secret scanners
    // flag even this public RFC test key). It is the exact file ssh-keygen accepted, see above.
    const file = sshPrivateKey(RFC8037, 'test@halo', 0x01020304);
    expect(file.split('\n')[0]).toBe('-----BEGIN OPENSSH ' + 'PRIVATE KEY-----');
    expect(createHash('sha256').update(file).digest('hex')).toBe('dbb3bd78b89330f11e9e3e1703d6207a8e0185af134909cc19857464bab22cf0');
  });
  it('mpint is minimal and positive', () => {
    expect([...mpint(new Uint8Array([0, 0, 0x7f]))]).toEqual([0, 0, 0, 1, 0x7f]);
    expect([...mpint(new Uint8Array([0x80]))]).toEqual([0, 0, 0, 2, 0, 0x80]);
    expect([...mpint(new Uint8Array([0, 0]))]).toEqual([0, 0, 0, 0]);
  });
  for (const t of ['Ed25519', 'P-256', 'P-384', 'RSA-2048'] as KeyType[]) {
    it(`${t}: key names, padding and fingerprint`, async () => {
      const e = await exportKeys(await generateKeys(t), t, 'openssh', 'me@box');
      const prefix = { Ed25519: 'ssh-ed25519 ', 'P-256': 'ecdsa-sha2-nistp256 ', 'P-384': 'ecdsa-sha2-nistp384 ', 'RSA-2048': 'ssh-rsa ' }[t as string];
      expect(e.publicKey.startsWith(prefix!)).toBe(true);
      expect(e.publicKey.trimEnd().endsWith(' me@box')).toBe(true);
      expect(e.privateKey).toMatch(/^-----BEGIN OPENSSH PRIVATE KEY-----\n[\s\S]+\n-----END OPENSSH PRIVATE KEY-----\n$/);
      expect(e.fingerprint).toMatch(/^SHA256:[A-Za-z0-9+/]{43}$/);
      expect(e.files[1]).toBe(`${e.files[0]}.pub`);
    }, 20_000);
  }
});

describe('PEM and JWK', () => {
  it('exports keys that sign and verify', async () => {
    const pair = await generateKeys('P-256');
    const pem = await exportKeys(pair, 'P-256', 'pem');
    expect(pem.privateKey).toMatch(/^-----BEGIN PRIVATE KEY-----/);
    expect(pem.publicKey).toMatch(/^-----BEGIN PUBLIC KEY-----/);
    const t = await signJwt('{"alg":"ES256"}', '{}', await importJwsKey('ES256', pem.privateKey, 'sign'), 'ES256');
    expect(await verifyJwt(decodeJwt(t), await importJwsKey('ES256', pem.publicKey, 'verify'), 'ES256')).toBe(true);
    const jwk = await exportKeys(pair, 'P-256', 'jwk');
    expect(JSON.parse(jwk.publicKey)).toMatchObject({ kty: 'EC', crv: 'P-256' });
    expect(JSON.parse(jwk.publicKey).d).toBeUndefined();
    expect(JSON.parse(jwk.privateKey).d).toBeTruthy();
    expect(JSON.parse(jwk.privateKey).key_ops).toBeUndefined();
  });
  it('every key type generates', async () => {
    for (const t of Object.keys(KEY_TYPES) as KeyType[]) {
      if (t === 'RSA-4096') continue; // slow; same code path as 2048/3072
      const e = await exportKeys(await generateKeys(t), t, 'pem');
      expect(e.privateKey.length).toBeGreaterThan(100);
    }
  }, 30_000);
});
