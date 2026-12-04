import { describe, expect, it, vi } from 'vitest';
import { NO_ED25519, compactPayload, generateKeyPair, headerJson, keyFamily, randomSecret, setClaims } from './logic';
import { ALGS, decodeJwt, importJwsKey, signJwt, verifyJwt } from '../jwt-decoder/logic';
import { fromBase64 } from '../secret-generator/logic';

describe('payload', () => {
  it('compacts JSON objects and rejects the rest', () => {
    expect(compactPayload('{\n  "sub": "user-42"\n}')).toEqual({ json: '{"sub":"user-42"}', error: '' });
    expect(compactPayload('[1]').error).toMatch(/object/);
    expect(compactPayload('null').error).toMatch(/object/);
    expect(compactPayload('{oops').error).toMatch(/not valid JSON/);
  });
  it('sets time claims', () => {
    expect(JSON.parse(setClaims('{"sub":"a","exp":1}', { iat: 100, exp: 3700 }))).toEqual({ sub: 'a', iat: 100, exp: 3700 });
    expect(setClaims('{oops', { iat: 1 })).toBe('{oops');
  });
});

describe('signing', () => {
  it('makes the known HS256 token', async () => {
    const key = await importJwsKey('HS256', 'halo-demo-secret', 'sign');
    expect(await signJwt(headerJson('HS256'), compactPayload('{ "sub": "user-42" }').json, key, 'HS256'))
      .toBe('eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ1c2VyLTQyIn0.NbZSpnWZAG74FU39egoOjS53PIIL2F8AwC6f0g6if00');
  });
  it('random secrets match the hash size', () => {
    expect(fromBase64(randomSecret('HS256'))).toHaveLength(32);
    expect(fromBase64(randomSecret('HS512'))).toHaveLength(64);
    expect(randomSecret('HS256')).not.toBe(randomSecret('HS256'));
  });
  it('generated key pairs sign and verify for every asymmetric algorithm', async () => {
    for (const a of ALGS.filter((x) => !x.startsWith('HS'))) {
      const { privatePem, publicPem } = await generateKeyPair(a);
      expect(privatePem).toMatch(/^-----BEGIN PRIVATE KEY-----\n/);
      const t = await signJwt(headerJson(a), '{"sub":"x"}', await importJwsKey(a, privatePem, 'sign'), a);
      expect(decodeJwt(t).header).toEqual({ alg: a, typ: 'JWT' });
      expect(await verifyJwt(decodeJwt(t), await importJwsKey(a, publicPem, 'verify'), a)).toBe(true);
    }
  }, 30_000);
  it('says plainly when the browser has no Ed25519', async () => {
    const spy = vi.spyOn(crypto.subtle, 'generateKey').mockRejectedValue(new DOMException('Unrecognized name.', 'NotSupportedError'));
    await expect(generateKeyPair('EdDSA')).rejects.toThrow(NO_ED25519);
    await expect(generateKeyPair('ES256')).rejects.toThrow('Unrecognized name.');
    spy.mockRestore();
  });
  it('groups algorithms by key family', () => {
    expect(keyFamily('RS256')).toBe(keyFamily('PS512'));
    expect(keyFamily('ES256')).not.toBe(keyFamily('ES384'));
    expect(keyFamily('EdDSA')).toBe('ed25519');
  });
});
