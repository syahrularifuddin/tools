import { describe, expect, it } from 'vitest';
import items from './data';
import { extOf, mimeHeadline } from './logic';
import { searchRef } from '../http-status/ref';

describe('mime data', () => {
  it('is large, unique and well formed', () => {
    expect(new Set(items.map((i) => i.id)).size).toBe(items.length);
    expect(items.reduce((n, i) => n + (i.terms ?? '').split(' ').length, 0)).toBeGreaterThanOrEqual(300);
    for (const i of items) expect(i.code).toMatch(/^[a-z]+\/[\w.+-]+$/);
  });
});

describe('extOf', () => {
  it('reads extensions from many shapes', () => {
    expect(extOf('.WEBP')).toEqual({ ext: 'webp', dotted: true });
    expect(extOf('pdf')).toEqual({ ext: 'pdf', dotted: false });
    expect(extOf('C:\\docs\\report.final.docx')?.ext).toBe('docx');
    expect(extOf('archive.tar.gz')?.ext).toBe('gz');
  });
  it('rejects junk', () => {
    expect(extOf('two words')).toBeNull();
    expect(extOf('')).toBeNull();
    expect(extOf('file.')).toBeNull();
  });
});

describe('mimeHeadline', () => {
  it('maps extensions to types', () => {
    expect(mimeHeadline('.webp', items)?.value).toBe('image/webp');
    expect(mimeHeadline('photo.JPG', items)?.value).toBe('image/jpeg');
    expect(mimeHeadline('json', items)?.value).toBe('application/json');
    expect(mimeHeadline('book.epub', items)?.value).toBe('application/epub+zip');
  });
  it('lists every type for shared extensions', () => {
    expect(mimeHeadline('.ts', items)?.value).toBe('video/mp2t or application/typescript');
  });
  it('maps types to extensions', () => {
    expect(mimeHeadline('image/jpeg', items)?.value).toBe('.jpg .jpeg .jpe .jfif');
    expect(mimeHeadline('IMAGE/PNG', items)?.value).toBe('.png');
  });
  it('falls back for unknown dotted extensions only', () => {
    expect(mimeHeadline('data.qqq', items)?.value).toBe('application/octet-stream');
    expect(mimeHeadline('qqq', items)).toBeNull();
    expect(mimeHeadline('nope/nope', items)).toBeNull();
  });
  it('search finds by type and description', () => {
    expect(searchRef(items, 'spreadsheet').length).toBeGreaterThan(2);
    expect(searchRef(items, 'font/woff2')[0].code).toBe('font/woff2');
  });
});
