import { describe, expect, it } from 'vitest';
import { escapeRegex, escapedPattern, regexLiteral, regexString } from './logic';

const samples = [
  'a.b*c+d?', '(1+2)*[3]', '{x}|^$', 'C:\\path\\file.txt', 'price: $5.00 (approx.)', 'a-b, c/d',
  'line1\nline2\r\n', '😀 + 👍🏽 = ❤️', '\uD83D', 'tab\there', '', '\\\\', ']]>[[', '\u2028\u2029',
];

describe('escapeRegex', () => {
  it('escapes syntax characters only', () => {
    expect(escapeRegex('a.b*c')).toBe('a\\.b\\*c');
    expect(escapeRegex('^[x]{2}$|(y)?+\\')).toBe('\\^\\[x\\]\\{2\\}\\$\\|\\(y\\)\\?\\+\\\\');
    expect(escapeRegex('a-b/c, d')).toBe('a-b/c, d');
    expect(escapeRegex('a/b', true)).toBe('a\\/b');
    expect(escapeRegex('x\ny')).toBe('x\\ny');
  });

  for (const flags of ['', 'u', 'v', 'i', 'm']) {
    it(`matches the original text exactly with flags "${flags}"`, () => {
      for (const s of samples) {
        if ((flags === 'u' || flags === 'v') && s === '\uD83D') continue; // a lone surrogate can't be matched as a code point
        const re = new RegExp(`^${escapeRegex(s)}$`, flags);
        expect(re.test(s), JSON.stringify(s)).toBe(true);
        expect(re.test(`${s}x`)).toBe(false);
      }
    });
  }
});

describe('regexLiteral / regexString', () => {
  it('builds a literal with escaped slashes', () => {
    expect(regexLiteral('a/b.c')).toBe('/a\\/b\\.c/');
    expect(regexLiteral('a/b', true)).toBe('/^a\\/b$/');
    expect(escapedPattern('x+', true)).toBe('^x\\+$');
    expect(regexLiteral('')).toBe('/(?:)/');
  });
  it('builds a string that round-trips through JSON', () => {
    expect(regexString('a.b')).toBe('"a\\\\.b"');
    for (const s of samples) expect(new RegExp(`^${JSON.parse(regexString(s))}$`).test(s)).toBe(true);
  });
});
