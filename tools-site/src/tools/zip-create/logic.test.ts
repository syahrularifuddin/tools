import { describe, expect, it } from 'vitest';
import { strFromU8, unzipSync, zipSync } from 'fflate';
import { cleanPath, uniquePaths } from './logic';

describe('cleanPath', () => {
  it('keeps relative folders and strips anything escaping', () => {
    expect(cleanPath('photos/2024/a.jpg')).toBe('photos/2024/a.jpg');
    expect(cleanPath('/abs/x.txt')).toBe('abs/x.txt');
    expect(cleanPath('C:\\Users\\me\\x.txt')).toBe('Users/me/x.txt');
    expect(cleanPath('../../etc/passwd')).toBe('etc/passwd');
    expect(cleanPath('./a/./b')).toBe('a/b');
    expect(cleanPath('')).toBe('file');
  });
});

describe('uniquePaths', () => {
  it('numbers duplicates before the extension, case-insensitively', () => {
    expect(uniquePaths(['a.txt', 'a.txt', 'A.TXT', 'dir/a.txt', 'noext', 'noext', 'x.tar.gz', 'x.tar.gz']))
      .toEqual(['a.txt', 'a (2).txt', 'A (3).TXT', 'dir/a.txt', 'noext', 'noext (2)', 'x.tar.gz', 'x.tar (2).gz']);
  });
  it('empty list', () => expect(uniquePaths([])).toEqual([]));
});

describe('what the worker builds', () => {
  it('round-trips folders and contents at every level', () => {
    for (const level of [0, 1, 6, 9] as const) {
      const z = zipSync({ 'a.txt': new TextEncoder().encode('hello'.repeat(100)), 'dir/b.txt': new TextEncoder().encode('b') }, { level });
      const out = unzipSync(z);
      expect(strFromU8(out['a.txt'])).toBe('hello'.repeat(100));
      expect(strFromU8(out['dir/b.txt'])).toBe('b');
    }
  });
});
