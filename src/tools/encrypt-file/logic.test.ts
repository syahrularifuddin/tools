import { describe, expect, it } from 'vitest';
import { checkSize, decryptedName, encryptedName, processFile } from './logic';

describe('names', () => {
  it('adds and removes .enc', () => {
    expect(encryptedName('report.pdf')).toBe('report.pdf.enc');
    expect(decryptedName('report.pdf.enc')).toBe('report.pdf');
    expect(decryptedName('REPORT.PDF.ENC')).toBe('REPORT.PDF');
    expect(decryptedName('notes')).toBe('notes.decrypted');
    expect(decryptedName('.enc')).toBe('.enc.decrypted');
  });
});

describe('processFile', () => {
  it('round-trips a file', async () => {
    const data = new TextEncoder().encode('The quick brown fox jumps over the lazy dog.\n');
    const enc = await processFile(data, 'sample.txt', 'pw', false);
    expect(enc.name).toBe('sample.txt.enc');
    expect(enc.data.length).toBe(data.length + 37 + 16);
    const dec = await processFile(enc.data, enc.name, 'pw', true);
    expect(dec).toEqual({ name: 'sample.txt', data });
  });
  it('explains a wrong password and a file that is not encrypted', async () => {
    const enc = await processFile(new Uint8Array([1, 2, 3]), 'a.bin', 'pw', false);
    await expect(processFile(enc.data, 'a.bin.enc', 'nope', true)).rejects.toThrow(/Wrong password/);
    await expect(processFile(new TextEncoder().encode('plain text file'), 'sample.txt', 'pw', true)).rejects.toThrow(/HALO/);
  });
  it('limits the size', () => {
    expect(checkSize(1000)).toBeNull();
    expect(checkSize(600 * 1024 * 1024)).toMatch(/up to/);
    const encMax = 512 * 1024 * 1024 + 37 + 16; // a .enc made from the largest allowed file
    expect(checkSize(encMax, true)).toBeNull();
    expect(checkSize(encMax)).toMatch(/encrypted/);
    expect(checkSize(encMax + 1, true)).toMatch(/decrypted/);
  });
});
