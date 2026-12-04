import { describe, it, expect } from 'vitest';
import { unzipSync, strFromU8 } from 'fflate';
import { zipFiles, zipNames } from './files';

describe('zipNames', () => {
  it('never reuses a name, even one that looks like a renamed duplicate', () => {
    expect(zipNames(['image (2).webp', 'image.webp', 'image.webp'])).toEqual(['image (2).webp', 'image.webp', 'image (3).webp']);
    expect(zipNames(['A.png', 'a.png', 'a.png'])).toEqual(['A.png', 'a (2).png', 'a (3).png']);
    expect(zipNames(['notes', 'notes'])).toEqual(['notes', 'notes (2)']);
  });
});

describe('zipFiles', () => {
  it('unzips to the same entries', async () => {
    const big = new Uint8Array(200_000).map((_, i) => i % 251);
    const zip = await zipFiles([
      { name: 'a.txt', data: 'héllo' },
      { name: 'b.bin', data: new Blob([big]) },
      { name: 'a.txt', data: new Uint8Array([1, 2, 3]) },
      { name: 'empty.txt', data: new Blob([]) },
    ]);
    expect(zip.type).toBe('application/zip');
    const out = unzipSync(new Uint8Array(await zip.arrayBuffer()));
    expect(Object.keys(out)).toEqual(['a.txt', 'b.bin', 'a (2).txt', 'empty.txt']);
    expect(strFromU8(out['a.txt'])).toBe('héllo');
    expect(out['b.bin']).toEqual(big);
    expect([...out['a (2).txt']]).toEqual([1, 2, 3]);
    expect(out['empty.txt'].length).toBe(0);
  });
});
