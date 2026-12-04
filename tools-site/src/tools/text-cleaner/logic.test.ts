import { describe, expect, it } from 'vitest';
import { addNumbers, clean, off, removeNumbers, straighten, type CleanOpts } from './logic';

const run = (text: string, o: Partial<CleanOpts>, tools = {}) => clean(text, { ...off, ...o }, tools).text;

describe('clean', () => {
  it('does nothing with every step off (but normalises line endings)', () => {
    expect(clean('a\r\nb\rc', off)).toEqual({ text: 'a\nb\nc', linesIn: 3, linesOut: 3 });
  });
  it('removes duplicate lines, keeping the first and blank lines', () => {
    expect(run('apple\nBanana\napple\n\nbanana\n\n', { dedupe: true })).toBe('apple\nBanana\n\nbanana\n\n');
    expect(run('apple\nBanana\napple\nbanana', { dedupe: true, ci: true })).toBe('apple\nBanana');
  });
  it('removes empty and whitespace-only lines', () => {
    expect(run('a\n\n  \n\tb\n', { empty: true })).toBe('a\n\tb');
  });
  it('sorts alphabetically, naturally, by length and reversed', () => {
    expect(run('pear\nApple\nbanana', { sort: 'alpha' })).toBe('Apple\nbanana\npear');
    expect(run('file10\nfile2\nfile1', { sort: 'alpha' })).toBe('file1\nfile10\nfile2');
    expect(run('file10\nfile2\nfile1', { sort: 'natural' })).toBe('file1\nfile2\nfile10');
    expect(run('ccc\na\nbb\n🙂🙂', { sort: 'length' })).toBe('a\n🙂🙂\nbb\nccc');
    expect(run('a\nc\nb', { sort: 'alpha', reverse: true })).toBe('c\nb\na');
    expect(run('1\n2\n3', { reverse: true })).toBe('3\n2\n1');
  });
  it('trims and collapses spaces', () => {
    expect(run('  a  b \t c  ', { trim: true })).toBe('a  b \t c');
    expect(run('  a  b \t c  ', { spaces: true })).toBe('a b c');
  });
  it('straightens quotes, dashes and ellipsis', () => {
    expect(straighten('“It’s—fine…” 1–2')).toBe('"It\'s--fine..." 1-2');
    expect(run('‘ok’', { smart: true })).toBe("'ok'");
  });
  it('adds and removes line numbers', () => {
    expect(addNumbers(['a', 'b'])).toEqual(['1. a', '2. b']);
    expect(addNumbers(Array.from({ length: 10 }, () => 'x'))[0]).toBe(' 1. x');
    for (const l of ['1. a', ' 12) a', '3: a', '4 | a', '5\ta', '6 a']) expect(removeNumbers(l)).toBe('a');
    expect(removeNumbers('no number')).toBe('no number');
    expect(run('1. b\n2. a', { numbers: 'remove', sort: 'alpha', }) ).toBe('a\nb');
    expect(run('b\na', { sort: 'alpha', numbers: 'add' })).toBe('1. a\n2. b');
  });
  it('shuffles with the injected shuffler and strips HTML with the injected parser', () => {
    const rev = <T,>(a: readonly T[]) => [...a].reverse();
    expect(run('a\nb\nc', { shuffle: true }, { shuffle: rev })).toBe('c\nb\na');
    expect(run('<b>hi</b>', { html: true }, { stripHtml: (s: string) => s.replace(/<[^>]*>/g, '') })).toBe('hi');
    expect(run('<b>hi</b>', { html: true })).toBe('<b>hi</b>'); // no parser on the server
  });
  it('counts lines in and out', () => {
    expect(clean('', off)).toEqual({ text: '', linesIn: 0, linesOut: 0 });
    expect(clean('a\na\nb', { ...off, dedupe: true })).toMatchObject({ linesIn: 3, linesOut: 2 });
  });
  it('Unicode lines and huge input', () => {
    expect(run('Zoë\nzoe\nÉmile\nemile', { sort: 'alpha', ci: true, dedupe: true })).toBe('emile\nÉmile\nzoe\nZoë');
    const big = Array.from({ length: 100000 }, (_, i) => `line ${i % 1000}`).join('\n');
    const t0 = performance.now();
    expect(clean(big, { ...off, dedupe: true, sort: 'natural' }).linesOut).toBe(1000);
    expect(performance.now() - t0).toBeLessThan(2000);
  });
});
