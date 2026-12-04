import { describe, expect, it } from 'vitest';
import { HEADER, ITERATIONS, decryptBytes, decryptText, encryptBytes, encryptText, readHeader, validatePassword } from './logic';
import { fromBase64, toBase64 } from '../secret-generator/logic';

// Made independently with node:crypto (pbkdf2Sync + aes-256-gcm with the header as AAD),
// salt = 16 × 0x11, IV = 12 × 0x22.
const NODE_1 = 'SEFMTwEACSfAERERERERERERERERERERESIiIiIiIiIiIiIiImC3/VyWfloqeNmCOQgp0eq90eHYhJC4JYuYw0A=';
const NODE_2 = 'SEFMTwEACSfAERERERERERERERERERERESIiIiIiIiIiIiIiIvzlKnWhUAtSRe9g2+E4hs1VSH6+CypIhxStxg==';
const fixed = { salt: new Uint8Array(16).fill(0x11), iv: new Uint8Array(12).fill(0x22) };

describe('known answers', () => {
  it('matches the node:crypto reference byte for byte', async () => {
    expect(toBase64(await encryptBytes(new TextEncoder().encode('Meet at noon'), 'correct horse', fixed))).toBe(NODE_1);
    expect(toBase64(await encryptBytes(new TextEncoder().encode('héllo 👋'), 'pässwörd', fixed))).toBe(NODE_2);
  });
  it('decrypts the references', async () => {
    expect(await decryptText(NODE_1, 'correct horse')).toBe('Meet at noon');
    expect(await decryptText(NODE_2, 'pässwörd')).toBe('héllo 👋');
  });
  it('normalises the password (NFC), so é typed either way works', async () => {
    expect(await decryptText(NODE_2, 'pässwörd')).toBe('héllo 👋');
  });
});

describe('format', () => {
  it('writes the documented header', async () => {
    const out = await encryptBytes(new Uint8Array([1, 2, 3]), 'pw');
    expect([...out.slice(0, 5)]).toEqual([0x48, 0x41, 0x4c, 0x4f, 1]);
    expect(readHeader(out).iterations).toBe(ITERATIONS);
    expect(out.length).toBe(HEADER + 3 + 16);
    expect(toBase64(out).startsWith('SEFMTwEACSfA')).toBe(true);
  });
  it('uses a fresh salt and IV every time', async () => {
    const [a, b] = [await encryptText('same', 'pw'), await encryptText('same', 'pw')];
    expect(a).not.toBe(b);
  });
  it('round-trips binary data and empty input', async () => {
    const data = new Uint8Array(70_000).map((_, i) => i * 7);
    expect(await decryptBytes(await encryptBytes(data, 'pw'), 'pw')).toEqual(data);
    expect(await decryptText(await encryptText('', 'pw'), 'pw')).toBe('');
  });
});

describe('errors', () => {
  it('wrong password', async () => {
    await expect(decryptText(NODE_1, 'wrong')).rejects.toThrow(/Wrong password/);
  });
  it('tampered ciphertext, header or truncation', async () => {
    const d = fromBase64(NODE_1);
    const flip = (i: number) => { const x = d.slice(); x[i] ^= 1; return x; };
    await expect(decryptBytes(flip(d.length - 1), 'correct horse')).rejects.toThrow(/changed or cut short/);
    await expect(decryptBytes(flip(40), 'correct horse')).rejects.toThrow(/changed or cut short/);
    await expect(decryptBytes(flip(30), 'correct horse')).rejects.toThrow(/changed or cut short/); // IV
    await expect(decryptBytes(d.slice(0, d.length - 1), 'correct horse')).rejects.toThrow(/changed or cut short/);
    await expect(decryptBytes(d.slice(0, 40), 'correct horse')).rejects.toThrow(/cut short/);
  });
  it('foreign data, versions and bad headers', async () => {
    await expect(decryptText('aGVsbG8gd29ybGQ=', 'pw')).rejects.toThrow(/HALO/);
    await expect(decryptText('not base64!', 'pw')).rejects.toThrow(/not Base64/);
    const d = fromBase64(NODE_1);
    const v2 = d.slice(); v2[4] = 2;
    await expect(decryptBytes(v2, 'pw')).rejects.toThrow(/version 2/);
    const weak = d.slice(); new DataView(weak.buffer).setUint32(5, 1000);
    await expect(decryptBytes(weak, 'pw')).rejects.toThrow(/damaged/);
  });
  it('binary plaintext is not shown as text', async () => {
    const b = toBase64(await encryptBytes(new Uint8Array([0xff, 0xfe, 0x00]), 'pw'));
    await expect(decryptText(b, 'pw')).rejects.toThrow(/not text/);
  });
  it('needs a password', () => {
    expect(validatePassword('')).toMatch(/Enter a password/);
    expect(validatePassword('x')).toBeNull();
  });
});
