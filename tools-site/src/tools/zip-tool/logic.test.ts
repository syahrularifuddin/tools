import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { unzipSync, zipSync } from 'fflate';
import { MAX_EXTRACT, extractError, isUnsafePath, previewKind, safeBaseName, summarize, treeRows, type Entry } from './logic';

const e = (name: string, originalSize = 10, size = 5, compression = 8): Entry => ({ name, size, originalSize, compression });

describe('paths', () => {
  it('flags traversal and absolute names', () => {
    expect(isUnsafePath('../../etc/passwd')).toBe(true);
    expect(isUnsafePath('a/../../b')).toBe(true);
    expect(isUnsafePath('/abs/file')).toBe(true);
    expect(isUnsafePath('C:\\Windows\\x.dll')).toBe(true);
    expect(isUnsafePath('..\\evil.txt')).toBe(true);
    expect(isUnsafePath('data/numbers.csv')).toBe(false);
    expect(isUnsafePath('a..b/c..txt')).toBe(false);
  });

  it('safeBaseName keeps only the last segment', () => {
    expect(safeBaseName('../../etc/passwd')).toBe('passwd');
    expect(safeBaseName('C:\\Windows\\x.dll')).toBe('x.dll');
    expect(safeBaseName('a/b:c?.txt')).toBe('b_c_.txt');
    expect(safeBaseName('..')).toBe('_');
    expect(safeBaseName('dir/')).toBe('dir');
    expect(safeBaseName('')).toBe('file');
  });
});

describe('treeRows', () => {
  it('adds implied folders, folders first, parents before children', () => {
    const rows = treeRows([e('z.txt'), e('b/y.txt'), e('a/x/1.txt'), e('a/0.txt'), e('a/')]);
    expect(rows.map((r) => `${'  '.repeat(r.depth)}${r.label}${r.dir ? '/' : ''}`)).toEqual([
      'a/', '  x/', '    1.txt', '  0.txt', 'b/', '  y.txt', 'z.txt',
    ]);
    expect(rows[0].entry?.name).toBe('a/');
    expect(rows.find((r) => r.label === 'x')?.entry).toBeUndefined();
  });

  it('marks unsafe rows', () => {
    const rows = treeRows([e('../evil.sh')]);
    expect(rows.find((r) => !r.dir)?.unsafe).toBe(true);
  });

  it('empty archive', () => expect(treeRows([])).toEqual([]));
});

describe('summary and limits', () => {
  it('summarize (".." shows as a folder of its own)', () => {
    expect(summarize([e('a/'), e('a/b.txt', 100, 40), e('c.txt', 50, 50, 0), e('../x', 1, 1)])).toEqual({ files: 3, folders: 2, packed: 91, unpacked: 151, unsafe: 1 });
  });

  it('extractError blocks zip bombs and unknown methods', () => {
    expect(extractError([e('a', 1000)])).toBeNull();
    expect(extractError([e('a', MAX_EXTRACT), e('b', 1)])).toMatch(/over the 256 MB/);
    expect(extractError([e('a', 10, 5, 14)])).toMatch(/compression method/);
    expect(extractError([])).toBeNull();
  });

  it('previewKind', () => {
    expect(previewKind('hello.txt')).toBe('text');
    expect(previewKind('src/README')).toBe('text');
    expect(previewKind('img/logo.PNG')).toBe('image');
    expect(previewKind('a.bin')).toBeNull();
    expect(previewKind('folder/')).toBeNull();
  });
});

describe('fflate contract the worker relies on', () => {
  it('lists the fixture without inflating, then extracts one entry', () => {
    const zip = new Uint8Array(readFileSync(new URL('../../../e2e/fixtures/sample.zip', import.meta.url)));
    const seen: Entry[] = [];
    expect(unzipSync(zip, { filter: (f) => { seen.push({ name: f.name, size: f.size, originalSize: f.originalSize, compression: f.compression }); return false; } })).toEqual({});
    expect(seen.map((s) => [s.name, s.originalSize])).toEqual([['hello.txt', 23], ['data/numbers.csv', 8]]);
    const out = unzipSync(zip, { filter: (f) => f.name === 'hello.txt' });
    expect(new TextDecoder().decode(out['hello.txt'])).toBe('Hello from a zip file.\n');
  });

  it('a lying declared size cannot make it inflate more than declared', () => {
    const big = zipSync({ 'bomb.txt': new Uint8Array(1_000_000) }, { level: 9 });
    // Patch the declared uncompressed size in the central directory to 100 bytes.
    const view = new DataView(big.buffer);
    let cd = big.length - 22;
    while (view.getUint32(cd, true) !== 0x06054b50) cd--;
    const cdStart = view.getUint32(cd + 16, true);
    view.setUint32(cdStart + 24, 100, true);
    const out = unzipSync(big, {});
    expect(out['bomb.txt'].length).toBeLessThanOrEqual(100);
  });
});
