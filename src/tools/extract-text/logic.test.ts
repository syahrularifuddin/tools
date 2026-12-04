import { describe, expect, it } from 'vitest';
import { extract } from './logic';

const all = { unique: false, sort: false };

describe('urls', () => {
  it('finds http, https and www links and trims sentence punctuation', () => {
    const t = 'See https://example.com/a?b=1, (www.test.org/page) and http://x.io/wiki/Foo_(bar). Done';
    expect(extract(t, 'urls', all).items).toEqual(['https://example.com/a?b=1', 'www.test.org/page', 'http://x.io/wiki/Foo_(bar)']);
  });
  it('ignores bare words and emails', () => {
    expect(extract('mail me at a@b.com or visit example', 'urls').items).toEqual([]);
  });
});

describe('emails', () => {
  it('finds emails, including Unicode and plus addressing', () => {
    const t = 'Write to Ana.B+news@mail.example.co.id, josé@correo.es or <ops@x.io>. Not @handle or a@b.';
    expect(extract(t, 'emails', all).items).toEqual(['Ana.B+news@mail.example.co.id', 'josé@correo.es', 'ops@x.io']);
  });
  it('unique is case-insensitive', () => {
    expect(extract('A@x.com a@X.com', 'emails')).toEqual({ items: ['A@x.com'], found: 2 });
  });
});

describe('hashtags and mentions', () => {
  it('hashtags need a letter and are not entities or anchors', () => {
    const t = '#Launch day! #2026 #café_au_lait &#38; page/#top x#no #Launch';
    expect(extract(t, 'hashtags', all).items).toEqual(['#Launch', '#café_au_lait', '#Launch']);
    expect(extract(t, 'hashtags').items).toEqual(['#Launch', '#café_au_lait']);
  });
  it('mentions skip emails and trailing dots', () => {
    expect(extract('Thanks @halo_tools and @ana.b. Email me@site.com', 'mentions', all).items).toEqual(['@halo_tools', '@ana.b']);
  });
});

describe('numbers', () => {
  it('integers, decimals, signs, thousands and exponents', () => {
    const t = 'Paid 1,234.50 on 3 items, −7 °C, -2.5, 6.02e23 and v2; 2026-01-05';
    expect(extract(t, 'numbers', all).items).toEqual(['1,234.50', '3', '-7', '-2.5', '6.02e23', '2', '2026', '01', '05']);
  });
  it('sorts numerically', () => {
    expect(extract('10 9 1,000 -3 9', 'numbers', { unique: true, sort: true }).items).toEqual(['-3', '9', '10', '1,000']);
  });
});

describe('phones', () => {
  it('finds common formats and skips dates and short numbers', () => {
    const t = 'Call +62 812-3456-7890, (021) 555 0199 or 555-0123. Date 2026-01-05, 12/05/2024, code 1234, pi 3.14159265.';
    expect(extract(t, 'phones', all).items).toEqual(['+62 812-3456-7890', '(021) 555 0199', '555-0123']);
  });
  it('unique compares digits only', () => {
    expect(extract('0812 3456 7890 and 0812-3456-7890', 'phones').items).toEqual(['0812 3456 7890']);
  });
});

describe('edge cases', () => {
  it('empty text and huge text', () => {
    expect(extract('', 'urls')).toEqual({ items: [], found: 0 });
    const big = 'mail a1@x.io then https://x.io/p #tag @me 42 '.repeat(20000);
    expect(extract(big, 'emails').found).toBe(20000);
    expect(extract(big, 'urls').items).toEqual(['https://x.io/p']);
  });
  it('a long run with no @ stays linear for every kind', () => {
    const run = 'a.'.repeat(20000);
    for (const k of ['urls', 'emails', 'hashtags', 'mentions', 'numbers', 'phones'] as const) {
      const t = performance.now();
      extract(run, k);
      expect(performance.now() - t).toBeLessThan(200);
    }
  });
});
