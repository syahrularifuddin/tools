import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { toBase64, base64Length, snippet, altFromName } from './logic';

const s = (t: string) => new TextEncoder().encode(t);

describe('toBase64', () => {
  it('RFC 4648 test vectors', () => {
    expect(['', 'f', 'fo', 'foo', 'foob', 'fooba', 'foobar'].map((t) => toBase64(s(t))))
      .toEqual(['', 'Zg==', 'Zm8=', 'Zm9v', 'Zm9vYg==', 'Zm9vYmE=', 'Zm9vYmFy']);
  });
  it('matches Node for binary fixtures, across chunk boundaries', () => {
    for (const n of ['sample.bmp', 'sample.png', 'large.jpg']) {
      const b = new Uint8Array(readFileSync(new URL(`../../../e2e/fixtures/${n}`, import.meta.url)));
      expect(toBase64(b)).toBe(Buffer.from(b).toString('base64'));
    }
    const odd = new Uint8Array(3 * 4096 + 1).map((_, i) => (i * 7) & 255);
    expect(toBase64(odd)).toBe(Buffer.from(odd).toString('base64'));
  });
  it('base64Length', () => {
    expect(base64Length(0)).toBe(0);
    expect(base64Length(1)).toBe(4);
    expect(base64Length(78)).toBe(104);
  });
});

describe('snippets', () => {
  const o = { alt: 'Logo "A" & <b>', width: 4, height: 2 };
  it('each kind', () => {
    expect(snippet('uri', 'image/png', 'QUJD', o)).toBe('data:image/png;base64,QUJD');
    expect(snippet('base64', 'image/png', 'QUJD', o)).toBe('QUJD');
    expect(snippet('css', 'image/png', 'QUJD', o)).toBe('background-image: url("data:image/png;base64,QUJD");');
    expect(snippet('html', 'image/png', 'QUJD', o)).toBe('<img src="data:image/png;base64,QUJD" alt="Logo &quot;A&quot; &amp; &lt;b>" width="4" height="2">');
    expect(snippet('markdown', 'image/png', 'QUJD', { alt: 'a [b]' })).toBe('![a b](data:image/png;base64,QUJD)');
    expect(JSON.parse(snippet('json', 'image/png', 'QUJD', o))).toEqual({ mime: 'image/png', data: 'QUJD' });
  });
  it('altFromName', () => {
    expect(altFromName('my_photo-01.jpg')).toBe('my photo 01');
    expect(altFromName('.png')).toBe('image');
  });
});
