import { describe, expect, it } from 'vitest';
import { dateToken, renameAll, sanitize, splitName, timeToken, validate, type RenameOptions } from './logic';

const t = new Date(2024, 1, 29, 7, 5, 9).getTime(); // local time: leap day
const files = [
  { name: 'IMG_0002.JPG', size: 300, lastModified: t + 2000 },
  { name: 'IMG_0010.JPG', size: 100, lastModified: t },
  { name: 'notes', size: 200, lastModified: t + 1000 },
];
const base: RenameOptions = { pattern: '{name}-{n}.{ext}', start: 1, pad: 1, find: '', replace: '', regex: false, matchCase: false, caseMode: 'keep', order: 'given' };
const run = (o: Partial<RenameOptions>, f = files) => renameAll(f, { ...base, ...o }).map((r) => r.to);

describe('tokens', () => {
  it('{name}, {n}, {ext}; no trailing dot when there is no extension', () => {
    expect(run({})).toEqual(['IMG_0002-1.JPG', 'IMG_0010-2.JPG', 'notes-3']);
  });
  it('{n} with start and padding', () => {
    expect(run({ pattern: 'photo_{n}.{ext}', start: 9, pad: 3 })).toEqual(['photo_009.JPG', 'photo_010.JPG', 'photo_011']);
  });
  it('{date} and {time} are local, tokens are case-insensitive', () => {
    expect(run({ pattern: '{DATE}_{time}_{name}' }, [files[1]])).toEqual(['2024-02-29_07-05-09_IMG_0010']);
    expect(dateToken(t)).toBe('2024-02-29');
    expect(timeToken(t)).toBe('07-05-09');
  });
  it('unknown tokens stay as typed', () => {
    expect(run({ pattern: '{foo}-{name}' }, [files[2]])).toEqual(['{foo}-notes']);
  });
});

describe('find and replace', () => {
  it('plain text, case-insensitive by default, special characters literal', () => {
    expect(run({ find: 'img_', replace: 'Trip ', pattern: '{name}.{ext}' })).toEqual(['Trip 0002.JPG', 'Trip 0010.JPG', 'notes']);
    expect(run({ find: 'img_', replace: 'x', matchCase: true, pattern: '{name}' })).toEqual(['IMG_0002', 'IMG_0010', 'notes']);
    expect(run({ find: '.', replace: '!', pattern: '{name}' }, [{ name: 'a.b.c', size: 1, lastModified: 0 }])).toEqual(['a!b']);
  });
  it('regex with groups', () => {
    expect(run({ find: 'IMG_0*(\\d+)', replace: 'pic$1', regex: true, pattern: '{name}.{ext}' })).toEqual(['pic2.JPG', 'pic10.JPG', 'notes']);
  });
});

describe('case, order and safety', () => {
  it('case modes', () => {
    expect(run({ caseMode: 'lower', pattern: '{name}.{ext}' })[0]).toBe('img_0002.jpg');
    expect(run({ caseMode: 'upper', pattern: '{name}.{ext}' })[2]).toBe('NOTES');
    expect(run({ caseMode: 'title', pattern: '{name}.{ext}' }, [{ name: 'my holiday-photo.JPG', size: 1, lastModified: 0 }])).toEqual(['My Holiday-Photo.jpg']);
  });
  it('numbering follows the order, results keep the given order', () => {
    expect(run({ order: 'size', pattern: '{n}' })).toEqual(['3', '1', '2']);
    expect(run({ order: 'date', pattern: '{n}' })).toEqual(['3', '1', '2']);
    expect(run({ order: 'name', pattern: '{n}' }, [{ name: 'b10', size: 0, lastModified: 0 }, { name: 'b9', size: 0, lastModified: 0 }])).toEqual(['2', '1']);
  });
  it('works on real File objects (fields live on the prototype)', () => {
    expect(run({ pattern: 'doc_{n}.{ext}', pad: 3 }, [new File(['x'], 'sample.txt')])).toEqual(['doc_001.txt']);
  });
  it('flags duplicates', () => {
    const r = renameAll(files, { ...base, pattern: 'same.{ext}' });
    expect(r.map((x) => x.duplicate)).toEqual([true, true, false]);
  });
  it('sanitize', () => {
    expect(sanitize('a/b\\c:d*?"<>|e')).toBe('a_b_c_d______e');
    expect(sanitize('name. ')).toBe('name');
    expect(sanitize('..')).toBe('file');
    expect(sanitize('   ')).toBe('file');
    expect(splitName('.env')).toEqual(['.env', '']);
    expect(splitName('a.tar.gz')).toEqual(['a.tar', 'gz']);
  });
  it('validate', () => {
    expect(validate(base)).toBeNull();
    expect(validate({ ...base, pattern: ' ' })).toMatch(/pattern/);
    expect(validate({ ...base, start: -1 })).toMatch(/Start/);
    expect(validate({ ...base, start: 1.5 })).toMatch(/Start/);
    expect(validate({ ...base, pad: 0 })).toMatch(/Digits/);
    expect(validate({ ...base, regex: true, find: '(' })).toMatch(/regular expression/);
    expect(validate({ ...base, regex: false, find: '(' })).toBeNull();
  });
});
