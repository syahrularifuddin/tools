import { describe, it, expect } from 'vitest';
import { formatCaption, type Options } from './logic';

const B = '⠀';
const base: Options = { filler: 'braille', collapse: true, keepIndent: false, hashtags: 'keep' };

describe('formatCaption', () => {
  it('fills blank lines with an invisible character', () => {
    const r = formatCaption('Hello\n\nWorld', base);
    expect(r.text).toBe(`Hello\n${B}\nWorld`);
    expect(r.filled).toBe(1);
  });

  it('collapses runs of blank lines unless asked not to', () => {
    expect(formatCaption('A\n\n\n\nB', base).text).toBe(`A\n${B}\nB`);
    const r = formatCaption('A\n\n\nB', { ...base, collapse: false });
    expect(r.text).toBe(`A\n${B}\n${B}\nB`);
    expect(r.filled).toBe(2);
  });

  it('trims trailing spaces, edge blank lines and CRLF', () => {
    expect(formatCaption('\n\n  A  \r\n\r\nB \t\n\n', base).text).toBe(`A\n${B}\nB`);
  });

  it('other fillers', () => {
    expect(formatCaption('A\n\nB', { ...base, filler: 'dot' }).text).toBe('A\n.\nB');
    expect(formatCaption('A\n\nB', { ...base, filler: 'hangul' }).text).toBe('A\nㅤ\nB');
    const none = formatCaption('A\n\nB', { ...base, filler: 'none' });
    expect(none.text).toBe('A\n\nB');
    expect(none.filled).toBe(0);
  });

  it('keeps indentation with blank characters', () => {
    expect(formatCaption('List:\n  - one\n\t- two', { ...base, keepIndent: true }).text).toBe(`List:\n${B}${B}- one\n${B}${B}- two`);
  });

  it('moves hashtags to the end, deduped, and drops tag-only lines', () => {
    const r = formatCaption('Sunny day #sun at the #beach.\n\n#Sun #summer\n\nBye', { ...base, hashtags: 'end' });
    expect(r.text).toBe(`Sunny day at the.\n${B}\nBye\n${B}\n#sun #beach #summer`);
    expect(r.hashtags).toEqual(['#sun', '#beach', '#summer']);
  });

  it('removes hashtags and ignores number-only ones and URL fragments', () => {
    const r = formatCaption('Top #1 pick #win see a.com/#x', { ...base, hashtags: 'remove' });
    expect(r.text).toBe('Top #1 pick see a.com/#x');
    expect(r.hashtags).toEqual(['#win']);
  });

  it('handles empty input', () => {
    expect(formatCaption('', base)).toEqual({ text: '', filled: 0, hashtags: [] });
    expect(formatCaption('\n\n\n', { ...base, hashtags: 'end' })).toEqual({ text: '', filled: 0, hashtags: [] });
  });
});
