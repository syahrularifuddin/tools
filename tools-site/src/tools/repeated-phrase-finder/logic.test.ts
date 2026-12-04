import { describe, expect, it } from 'vitest';
import { chunks, findPhrases, validate, type PhraseReq } from './logic';

const base: PhraseReq = { text: '', minN: 2, maxN: 4, minCount: 2, skipSub: true, skipCommon: true };
const run = (text: string, o: Partial<PhraseReq> = {}) => findPhrases({ ...base, ...o, text });

describe('chunks', () => {
  it('splits at punctuation, not at spaces or line breaks', () => {
    expect(chunks('Hello big\nworld, again. Yes')).toEqual([['hello', 'big', 'world'], ['again'], ['yes']]);
    expect(chunks('')).toEqual([]);
  });
});

describe('findPhrases', () => {
  const text = 'At the end of the day we ship. At the end of the day we rest. The end.';
  it('keeps the longest phrase when shorter ones only appear inside it', () => {
    const r = run(text);
    // "the end" also appears alone ("The end."), so it has a higher count, stays and sorts first.
    expect(r.phrases[0]).toEqual({ phrase: 'the end', n: 2, count: 3 });
    expect(r.phrases).toContainEqual({ phrase: 'at the end of', n: 4, count: 2 });
    expect(r.phrases.find((p) => p.phrase === 'at the end')).toBeUndefined();
  });
  it('lists sub-phrases when asked, and common-word phrases when not skipped', () => {
    const r = run(text, { skipSub: false, skipCommon: false });
    expect(r.phrases.find((p) => p.phrase === 'at the end')?.count).toBe(2);
    expect(r.phrases.find((p) => p.phrase === 'of the')?.count).toBe(2);
    expect(run(text).phrases.find((p) => p.phrase === 'of the')).toBeUndefined();
  });
  it('respects length range and minimum count', () => {
    expect(run(text, { minN: 5, maxN: 6 }).phrases[0]).toEqual({ phrase: 'at the end of the day', n: 6, count: 2 });
    expect(run(text, { minCount: 3 }).phrases).toEqual([{ phrase: 'the end', n: 2, count: 3 }]);
  });
  it('is case-insensitive and Unicode-aware', () => {
    expect(run('Café crème. CAFÉ CRÈME!').phrases).toEqual([{ phrase: 'café crème', n: 2, count: 2 }]);
  });
  it('validates options', () => {
    expect(validate({ ...base, minN: 1 })).toMatch(/2 to 6/);
    expect(validate({ ...base, minN: 5, maxN: 3 })).toMatch(/longer/);
    expect(validate({ ...base, minCount: 1 })).toMatch(/at least 2/);
    expect(run(text, { minN: 7 }).phrases).toEqual([]);
  });
  it('empty and huge input', () => {
    expect(run('')).toEqual({ phrases: [], total: 0, words: 0 });
    const big = 'lorem ipsum dolor sit amet consectetur. '.repeat(20000);
    const r = run(big, { maxN: 6 });
    expect(r.words).toBe(120000);
    expect(r.phrases[0]).toEqual({ phrase: 'lorem ipsum dolor sit amet consectetur', n: 6, count: 20000 });
  });
});
