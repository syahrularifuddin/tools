import { describe, it, expect } from 'vitest';
import { inspect, inspectCodePoint } from './logic';

describe('unicode inspector', () => {
  it('ASCII letter', () => {
    const p = inspectCodePoint('A', 1);
    expect(p).toMatchObject({ label: 'U+0041', cp: 65, name: 'Latin capital letter A', category: 'Uppercase letter (Lu)', script: 'Latin', utf8: '41', utf16: '0041' });
  });

  it('é composed vs decomposed', () => {
    const a = inspect('é');
    expect(a).toMatchObject({ count: 1, codePoints: 1, utf16: 1, utf8: 2 });
    expect(a.graphemes[0].points[0]).toMatchObject({ label: 'U+00E9', utf8: 'C3 A9', category: 'Lowercase letter (Ll)' });
    const d = inspect('é');
    expect(d).toMatchObject({ count: 1, codePoints: 2, utf16: 2, utf8: 3 });
    expect(d.graphemes[0].points[1]).toMatchObject({ label: 'U+0301', name: 'Combining acute accent', category: 'Nonspacing mark (Mn)', show: '◌́', utf8: 'CC 81' });
  });

  it('emoji with skin tone is one grapheme, two code points, surrogate pairs', () => {
    const r = inspect('👍🏽');
    expect(r).toMatchObject({ count: 1, codePoints: 2, utf16: 4, utf8: 8 });
    const [thumb, tone] = r.graphemes[0].points;
    expect(thumb).toMatchObject({ label: 'U+1F44D', utf8: 'F0 9F 91 8D', utf16: 'D83D DC4D', category: 'Other symbol (So)' });
    expect(tone.name).toBe('Emoji modifier: skin tone 4');
  });

  it('ZWJ family and flag', () => {
    const r = inspect('👨‍👩‍👧🇮🇩');
    expect(r.count).toBe(2);
    expect(r.codePoints).toBe(7);
    const zwj = r.graphemes[0].points[1];
    expect(zwj).toMatchObject({ label: 'U+200D', name: 'Zero width joiner', show: 'ZWJ', category: 'Format (Cf)', utf8: 'E2 80 8D' });
    expect(r.graphemes[1].points.map((p) => p.name)).toEqual(['Regional indicator symbol letter I', 'Regional indicator symbol letter D']);
  });

  it('invisible and control characters get names and visible labels', () => {
    expect(inspectCodePoint('\n', 1)).toMatchObject({ show: 'LF', category: 'Control (Cc)' });
    expect(inspectCodePoint(' ', 1)).toMatchObject({ show: 'SP', name: 'Space', category: 'Space separator (Zs)' });
    expect(inspectCodePoint(' ', 1)).toMatchObject({ show: 'NBSP' });
    expect(inspectCodePoint('﻿', 1)).toMatchObject({ show: 'BOM' });
    expect(inspectCodePoint('️', 1).name).toBe('Variation selector-16 (emoji style)');
    expect(inspectCodePoint('а', 1).script).toBe('Cyrillic'); // look-alike of Latin a
  });

  it('lone surrogate', () => {
    const r = inspect('a\ud800');
    expect(r).toMatchObject({ codePoints: 2, utf16: 2, utf8: 4 });
    const p = r.graphemes.flatMap((g) => g.points)[1];
    expect(p).toMatchObject({ label: 'U+D800', category: 'Surrogate (Cs)', utf8: 'EF BF BD', utf16: 'D800', show: '�' });
    expect(p.name).toMatch(/Lone high surrogate/);
  });

  it('empty and large input', () => {
    expect(inspect('')).toMatchObject({ count: 0, codePoints: 0, utf16: 0, utf8: 0, truncated: false, graphemes: [] });
    const big = inspect('x'.repeat(5000));
    expect(big.truncated).toBe(true);
    expect(big.count).toBe(5000);
    expect(big.graphemes.length).toBe(2000);
  });
});
