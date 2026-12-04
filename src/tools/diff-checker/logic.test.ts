import { describe, expect, it } from 'vitest';
import { diffArrays } from 'diff';
import { compareTexts, countText, diffText, lineList, lineRows, tokenize, validate, type DiffArrays, type Opts } from './logic';

const fn = diffArrays as unknown as DiffArrays;
const o = (gran: Opts['gran'], extra: Partial<Opts> = {}): Opts => ({ gran, ignoreCase: false, ignoreWs: false, ...extra });

describe('tokenize', () => {
  it('splits lines and normalises CRLF', () => {
    expect(tokenize('a\r\nb\rc', 'lines')).toEqual(['a', 'b', 'c']);
    expect(tokenize('', 'lines')).toEqual([]);
  });
  it('words keep whitespace and punctuation as tokens', () => {
    expect(tokenize('Hi, wörld  2x', 'words')).toEqual(['Hi', ',', ' ', 'wörld', '  ', '2x']);
  });
  it('chars are graphemes (emoji and combining marks stay whole)', () => {
    expect(tokenize('é👍🏽a', 'chars')).toEqual(['é', '👍🏽', 'a']);
  });
});

describe('compareTexts', () => {
  it('counts one changed word', () => {
    const r = compareTexts(fn, 'the quick fox', 'the slow fox', o('words'))!;
    expect(r.added).toBe(1);
    expect(r.removed).toBe(1);
    expect(diffText(r.ops, 'words')).toBe('the [-quick-]{+slow+} fox');
  });
  it('line diff counts lines', () => {
    const r = compareTexts(fn, 'a\nb\nc', 'a\nB\nc\nd', o('lines'))!;
    expect([r.added, r.removed]).toEqual([2, 1]);
    expect(diffText(r.ops, 'lines')).toBe('  a\n- b\n+ B\n  c\n+ d');
  });
  it('identical texts are the same', () => {
    expect(compareTexts(fn, 'x y', 'x y', o('words'))!.same).toBe(true);
    expect(compareTexts(fn, '', '', o('lines'))!.same).toBe(true);
  });
  it('ignore case keeps each side its own text', () => {
    const r = compareTexts(fn, 'Hello\nWorld', 'hello\nworld', o('lines', { ignoreCase: true }))!;
    expect(r.same).toBe(true);
    expect(r.ops[0].a).toEqual(['Hello', 'World']);
    expect(r.ops[0].b).toEqual(['hello', 'world']);
  });
  it('ignore whitespace in lines collapses runs and trims', () => {
    expect(compareTexts(fn, 'a  b ', ' a b', o('lines', { ignoreWs: true }))!.same).toBe(true);
    expect(compareTexts(fn, 'a  b ', ' a b', o('lines'))!.same).toBe(false);
  });
  it('ignore whitespace in words treats spacing runs as equal', () => {
    expect(compareTexts(fn, 'a b\tc', 'a   b c', o('words', { ignoreWs: true }))!.same).toBe(true);
  });
  it('char diff', () => {
    const r = compareTexts(fn, 'kitten', 'sitting', o('chars'))!;
    expect(diffText(r.ops, 'chars')).toBe('[-k-]{+s+}itt[-e-]{+i+}n{+g+}');
    expect([r.added, r.removed]).toEqual([3, 2]);
  });
  it('everything added from empty', () => {
    const r = compareTexts(fn, '', 'one two', o('words'))!;
    expect([r.added, r.removed]).toEqual([2, 0]);
  });
  it('returns null when the diff library gives up', () => {
    expect(compareTexts(() => undefined, 'a', 'b', o('lines'))).toBeNull();
  });
});

describe('rows', () => {
  it('pairs a removed block with the following added block', () => {
    const r = compareTexts(fn, 'a\nb\nc\nd', 'a\nX\nd', o('lines'))!;
    expect(lineRows(r.ops)).toEqual([
      { l: { n: 1, text: 'a', t: 'eq' }, r: { n: 1, text: 'a', t: 'eq' } },
      { l: { n: 2, text: 'b', t: 'del' }, r: { n: 2, text: 'X', t: 'add' } },
      { l: { n: 3, text: 'c', t: 'del' }, r: null },
      { l: { n: 4, text: 'd', t: 'eq' }, r: { n: 3, text: 'd', t: 'eq' } },
    ]);
    expect(lineList(r.ops).map((l) => `${l.sign}${l.n}`)).toEqual([' 1', '-2', '-3', '+2', ' 3']);
  });
});

it('validate and countText', () => {
  expect(validate('a', 'b')).toBeNull();
  expect(validate('x'.repeat(300_001), '')).toMatch(/up to/);
  expect(countText(1, 'words', 'added')).toBe('1 word added');
  expect(countText(1200, 'chars', 'removed', '1,200')).toBe('1,200 characters removed');
});
