import { describe, expect, it } from 'vitest';
import { analyze, flesch, fleschLabel, fmtDuration, syllables, words } from './logic';

describe('words', () => {
  it('counts words, not punctuation or spaces', () => {
    expect(words('Hello, world!  It’s 2026.')).toEqual(['Hello', 'world', 'It’s', '2026']);
    expect(words('')).toEqual([]);
    expect(words('— … !!!')).toEqual([]);
  });
  it('splits scripts without spaces', () => {
    expect(words('我喜欢猫').length).toBeGreaterThanOrEqual(2);
  });
});

describe('syllables', () => {
  it('estimates English syllables', () => {
    expect(syllables('cat')).toBe(1);
    expect(syllables('make')).toBe(1);
    expect(syllables('table')).toBe(2);
    expect(syllables('reading')).toBe(2);
    expect(syllables('syllable')).toBe(3);
    expect(syllables('123')).toBe(0);
  });
});

describe('flesch', () => {
  it('matches the formula by hand', () => {
    // 6 words, 1 sentence, 6 syllables: 206.835 - 1.015*6 - 84.6*1
    expect(flesch(6, 1, 6)).toBeCloseTo(116.145, 6);
    expect(analyze('The cat sat on the mat.').flesch).toBeCloseTo(116.145, 6);
    expect(fleschLabel(116)).toBe('Very easy');
    expect(fleschLabel(65)).toBe('Plain English');
    expect(fleschLabel(10)).toBe('Very difficult');
  });
  it('is not given for non-English or tiny text', () => {
    expect(analyze('Привет мир, как дела сегодня?').flesch).toBeNull();
    expect(analyze('Hi').flesch).toBeNull();
  });
});

describe('analyze', () => {
  const text = 'The quick brown fox jumps.\nThe fox sleeps!\n\nA new paragraph? Yes.';
  const r = analyze(text);
  it('counts the basics', () => {
    expect(r.words).toBe(12);
    expect(r.chars).toBe(text.length);
    expect(r.charsNoSpaces).toBe(text.replace(/\s/g, '').length);
    expect(r.bytes).toBe(text.length);
    expect(r.sentences).toBe(4);
    expect(r.paragraphs).toBe(2);
    expect(r.lines).toBe(3);
  });
  it('top words skip common words, case-insensitive', () => {
    expect(r.top[0]).toEqual({ word: 'fox', count: 2 });
    expect(r.top.find((t) => t.word === 'the')).toBeUndefined();
    expect(analyze(text, { wpm: 238, speakWpm: 150, skipCommon: false }).top[0]).toEqual({ word: 'fox', count: 2 });
  });
  it('reading and speaking time', () => {
    const t = analyze('word '.repeat(476));
    expect(t.readingSec).toBeCloseTo(120, 6);
    expect(t.speakingSec).toBeCloseTo((476 / 150) * 60, 6);
  });
  it('Unicode: graphemes, bytes and emoji', () => {
    const u = analyze('café 👨‍👩‍👧 é');
    expect(u.chars).toBe(8);
    expect(u.charsNoSpaces).toBe(6);
    expect(u.bytes).toBe(new TextEncoder().encode('café 👨‍👩‍👧 é').length);
    expect(u.longestWord).toBe('café');
  });
  it('empty input gives zeros, never NaN', () => {
    const e = analyze('');
    expect(e).toMatchObject({ words: 0, chars: 0, bytes: 0, sentences: 0, paragraphs: 0, lines: 0, readingSec: 0, avgWordLen: 0, flesch: null });
    expect(Object.values(e).filter((v) => typeof v === 'number' && !Number.isFinite(v))).toEqual([]);
  });
  it('huge input', () => {
    const big = 'The quick brown fox jumps over the lazy dog. '.repeat(20000);
    expect(analyze(big).words).toBe(180000);
  });
});

describe('fmtDuration', () => {
  it('formats', () => {
    expect(fmtDuration(0)).toBe('0 sec');
    expect(fmtDuration(44.6)).toBe('45 sec');
    expect(fmtDuration(200)).toBe('3 min 20 sec');
    expect(fmtDuration(120)).toBe('2 min');
    expect(fmtDuration(3900)).toBe('1 hr 5 min');
  });
});
