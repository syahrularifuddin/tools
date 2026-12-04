import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { isPasswordError, isPdfName } from './logic';
import { loadPdf } from '../pdf-organizer/pages';

const fixture = (n: string) => new Uint8Array(fs.readFileSync(path.resolve(import.meta.dirname, '../../../e2e/fixtures', n)));

describe('merge helpers', () => {
  it('recognises PDFs by name or type', () => {
    expect(isPdfName('a.PDF')).toBe(true);
    expect(isPdfName('scan', 'application/pdf')).toBe(true);
    expect(isPdfName('a.png', 'image/png')).toBe(false);
    expect(isPdfName('')).toBe(false);
  });

  it('a protected file without its password fails with a password error', async () => {
    let msg = '';
    try { await loadPdf(fixture('sample-locked.pdf')); } catch (e) { msg = (e as Error).message; }
    expect(isPasswordError(msg)).toBe(true);
    expect(isPasswordError('Failed to parse PDF document')).toBe(false);
  });
});
