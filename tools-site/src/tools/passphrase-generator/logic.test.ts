import { describe, expect, it } from 'vitest';
import { seeded } from '../random-number/test-rng';
import words from './words';
import { entropyBits, generatePassphrase, parseWords, validate, type PpOpts } from './logic';

const list = parseWords(words);
const base: PpOpts = { words: 6, separator: 'hyphen', capitalize: false, digit: false };

describe('word list', () => {
  it('has at least 2048 unique lowercase words of 3–9 letters', () => {
    expect(list.length).toBeGreaterThanOrEqual(2048);
    expect(new Set(list).size).toBe(list.length);
    for (const w of list) expect(w).toMatch(/^[a-z]{3,9}$/);
  });
});

describe('generatePassphrase', () => {
  it('joins the right number of list words', () => {
    const p = generatePassphrase(list, base, seeded(1));
    const parts = p.split('-');
    expect(parts).toHaveLength(6);
    for (const w of parts) expect(list).toContain(w);
  });
  it('capitalises and adds one digit', () => {
    const p = generatePassphrase(list, { ...base, separator: 'space', capitalize: true, digit: true }, seeded(7));
    const parts = p.split(' ');
    expect(parts.every((w) => /^[A-Z][a-z]+\d?$/.test(w))).toBe(true);
    expect(p.match(/\d/g)).toHaveLength(1);
  });
  it('uses each separator', () => {
    expect(generatePassphrase(['a', 'b'], { ...base, words: 3, separator: 'dot' }, seeded(2))).toMatch(/^[ab]\.[ab]\.[ab]$/);
    expect(generatePassphrase(['a'], { ...base, words: 3, separator: 'underscore' })).toBe('a_a_a');
    expect(generatePassphrase(['a'], { ...base, words: 3, separator: 'comma' })).toBe('a,a,a');
  });
  it('is random with real randomness', () => {
    expect(generatePassphrase(list, base)).not.toBe(generatePassphrase(list, base));
  });
});

describe('entropy', () => {
  it('is words × log2(list size), plus the digit', () => {
    expect(entropyBits(2048, base)).toBe(66);
    expect(entropyBits(2048, { ...base, digit: true })).toBeCloseTo(66 + Math.log2(60), 10);
    expect(entropyBits(7776, { ...base, words: 5 })).toBeCloseTo(64.62, 2); // diceware-sized list
  });
  it('validates the word count', () => {
    expect(validate(base)).toBeNull();
    expect(validate({ ...base, words: 2 })).toMatch(/3 to 20/);
    expect(validate({ ...base, words: 21 })).toMatch(/3 to 20/);
    expect(validate({ ...base, words: NaN })).toMatch(/3 to 20/);
  });
});
