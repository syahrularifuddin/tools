import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { PDFDocument } from '@cantoo/pdf-lib';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { ALL_ALLOWED, FLAG, passwordError, permissions, randomOwnerPassword, restrictions, stateFromFlags, strength, type PermState } from './logic';
import { encryptDoc } from './pdf';
import { loadPdf, savePdf } from '../pdf-organizer/pages';

const fixture = (n: string) => new Uint8Array(fs.readFileSync(path.resolve(import.meta.dirname, '../../../e2e/fixtures', n)));
const pdfjsOpen = (b: Uint8Array, password?: string) => getDocument({ data: b.slice(), password, isEvalSupported: false, verbosity: 0 } as Parameters<typeof getDocument>[0]).promise;
const locked: PermState = { print: 'low', copy: false, modify: false, annotate: true, forms: true, assemble: false, access: true };

describe('permissions', () => {
  it('maps state to pdf-lib permissions', () => {
    expect(permissions(ALL_ALLOWED)).toEqual({ printing: 'highResolution', modifying: true, copying: true, annotating: true, fillingForms: true, contentAccessibility: true, documentAssembly: true });
    expect(permissions({ ...ALL_ALLOWED, print: 'none' }).printing).toBe(false);
    expect(permissions(locked).printing).toBe('lowResolution');
  });

  it('reads pdf.js flags', () => {
    expect(stateFromFlags(null)).toEqual(ALL_ALLOWED);
    expect(stateFromFlags([FLAG.PRINT, FLAG.ANNOTATE, FLAG.FORMS, FLAG.ACCESS])).toEqual(locked);
    expect(stateFromFlags(new Set([FLAG.PRINT, FLAG.PRINT_HIGH])).print).toBe('high');
    expect(stateFromFlags([]).print).toBe('none');
  });

  it('lists restrictions in words', () => {
    expect(restrictions(ALL_ALLOWED)).toEqual([]);
    expect(restrictions(locked)).toEqual(['high-quality printing', 'copying text and images', 'editing', 'changing pages']);
  });
});

describe('passwords', () => {
  it('validates', () => {
    expect(passwordError('', '')).toMatch(/Enter/);
    expect(passwordError('abc', 'abd')).toMatch(/match/);
    expect(passwordError('é'.repeat(64), 'é'.repeat(64))).toMatch(/shorter/);
    expect(passwordError('abc', 'abc')).toBe('');
  });

  it('rates strength roughly', () => {
    expect(strength('')).toBe('');
    expect(strength('abc123')).toBe('weak');
    expect(strength('Summer24')).toBe('fair');
    expect(strength('correct horse battery staple')).toBe('strong');
  });

  it('makes random owner passwords', () => {
    const a = randomOwnerPassword(), b = randomOwnerPassword();
    expect(a).toMatch(/^[A-Za-z2-9]{32}$/);
    expect(a).not.toBe(b);
  });
});

describe('encryption round trips', () => {
  it('protect: AES-256, the password opens it, a wrong one does not', async () => {
    const d = await loadPdf(fixture('sample.pdf'));
    encryptDoc(d, 'open sesame', randomOwnerPassword(), permissions(locked));
    const bytes = await savePdf(d);
    expect(new TextDecoder('latin1').decode(bytes)).toMatch(/\/V 5[\s\S]*\/R 6|\/R 6[\s\S]*\/V 5/);
    expect((await PDFDocument.load(bytes, { password: 'open sesame' })).getPageCount()).toBe(3);
    await expect(PDFDocument.load(bytes, { password: 'nope' })).rejects.toThrow();
    const js = await pdfjsOpen(bytes, 'open sesame');
    expect(js.numPages).toBe(3);
    expect(stateFromFlags(await js.getPermissions())).toEqual(locked);
    expect(((await js.getMetadata()).info as { Title?: string }).Title).toBe('Sample A');
    await expect(pdfjsOpen(bytes)).rejects.toThrow();
  });

  it('restrict: opens without a password, permissions apply', async () => {
    const d = await loadPdf(fixture('sample.pdf'));
    encryptDoc(d, '', 'owner-pw', permissions({ ...ALL_ALLOWED, copy: false }));
    const js = await pdfjsOpen(await savePdf(d));
    expect(stateFromFlags(await js.getPermissions())).toEqual({ ...ALL_ALLOWED, copy: false });
  });

  it('unlock and change password: the result reopens', async () => {
    const unlocked = await savePdf(await loadPdf(fixture('sample-locked.pdf'), 'secret'));
    const u = await PDFDocument.load(unlocked);
    expect(u.isEncrypted).toBe(false);
    expect((await pdfjsOpen(unlocked)).numPages).toBe(u.getPageCount());

    const d = await loadPdf(fixture('sample-locked.pdf'), 'secret');
    encryptDoc(d, 'new-one', randomOwnerPassword(), permissions(ALL_ALLOWED));
    const changed = await savePdf(d);
    expect((await pdfjsOpen(changed, 'new-one')).numPages).toBe(u.getPageCount());
    await expect(pdfjsOpen(changed, 'secret')).rejects.toThrow();
    // and it can be unlocked again with the new password
    const again = await savePdf(await loadPdf(changed, 'new-one'));
    expect((await PDFDocument.load(again)).isEncrypted).toBe(false);
  });
});
