import { describe, it, expect } from 'vitest';
import { STYLES, styleById, toPlain, isUpsideDown } from './logic';

const conv = (id: string, s: string) => styleById[id].convert(s);

describe('styles', () => {
  it('has about 30 unique styles', () => {
    expect(STYLES.length).toBeGreaterThanOrEqual(28);
    expect(new Set(STYLES.map((s) => s.id)).size).toBe(STYLES.length);
  });

  it('maps to the Unicode Mathematical Alphanumeric blocks', () => {
    expect(conv('bold', 'Hello 2')).toBe('𝐇𝐞𝐥𝐥𝐨 𝟐');
    expect(conv('italic', 'hi')).toBe('ℎ𝑖'); // reserved slot U+1D455 → U+210E
    expect(conv('script', 'BEe')).toBe('ℬℰℯ');
    expect(conv('fraktur', 'CHIRZ')).toBe('ℭℌℑℜℨ');
    expect(conv('doubleStruck', 'NQR1')).toBe('ℕℚℝ𝟙');
    expect(conv('monospace', 'az09')).toBe('𝚊𝚣𝟶𝟿');
    expect(conv('sansBold', 'A')).toBe('𝗔');
  });

  it('enclosed and fullwidth forms', () => {
    expect(conv('circled', 'Ab0 9')).toBe('Ⓐⓑ⓪ ⑨');
    expect(conv('negSquared', 'ab')).toBe('🅰🅱');
    expect(conv('fullwidth', 'Hi! 1')).toBe('Ｈｉ！　１');
    expect(conv('parenthesized', 'a1')).toBe('⒜⑴');
  });

  it('small caps, superscript, subscript leave unknown letters alone', () => {
    expect(conv('smallCaps', 'Halo')).toBe('ʜᴀʟᴏ');
    expect(conv('superscript', 'x2+q')).toBe('ˣ²⁺q');
    expect(conv('subscript', 'H2O')).toBe('H₂O');
  });

  it('upside down reverses and flips', () => {
    expect(conv('upsideDown', 'Hello!')).toBe('¡ollǝH');
    expect(conv('mirror', 'abc')).toBe('cba');
  });

  it('combining marks skip spaces and keep emoji intact', () => {
    expect(conv('strike', 'ab c')).toBe('a̶b̶ c̶');
    expect(conv('underline', '👍🏽')).toBe('👍🏽̲');
  });

  it('leaves non-Latin text and empty input alone', () => {
    for (const s of STYLES) {
      expect(s.convert('')).toBe('');
      expect(s.convert('日本').replace(/[̶̸̲̳̅ ]/g, '')).toMatch(/日本|本日/);
    }
  });
});

describe('toPlain', () => {
  it('round-trips every letter/digit style', () => {
    const text = 'Quick Brown Fox 2024';
    for (const id of ['bold', 'italic', 'boldItalic', 'script', 'boldScript', 'fraktur', 'boldFraktur', 'doubleStruck', 'sans', 'sansBold', 'sansItalic', 'sansBoldItalic', 'monospace', 'fullwidth', 'circled', 'strike', 'underline', 'slash', 'overline', 'doubleUnderline']) {
      expect(toPlain(conv(id, text)), id).toBe(text);
    }
  });

  it('caps-only styles come back uppercase', () => {
    expect(toPlain(conv('negCircled', 'Hi 5'))).toBe('HI 5');
    expect(toPlain(conv('squared', 'ok'))).toBe('OK');
  });

  it('small caps, superscript and upside down', () => {
    expect(toPlain('ʜᴀʟᴏ')).toBe('halo');
    expect(toPlain('ˣ²')).toBe('x2');
    expect(isUpsideDown(conv('upsideDown', 'Hello world'))).toBe(true);
    expect(toPlain(conv('upsideDown', 'Hello world'))).toBe('Hello world');
    expect(isUpsideDown('Hello world')).toBe(false);
  });

  it('keeps ordinary text, accents and emoji', () => {
    expect(toPlain('Café 👍 já')).toBe('Café 👍 já');
    expect(toPlain('')).toBe('');
  });
});
