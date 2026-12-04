import { describe, it, expect } from 'vitest';
import {
  convert, codecs, defaultOpts, sample, base32Encode, base32Decode, bytesToBase64, base64ToBytes, utf8, htmlDecode,
  sniffExt, unicodeUnescape, type CodecId,
} from './logic';
import { entities } from './entities';
import { morseTimeline } from './morse-audio';

const enc = (c: CodecId, s: string, o = {}) => convert(c, 'encode', s, { ...defaultOpts, ...o });
const dec = (c: CodecId, s: string, o = {}) => convert(c, 'decode', s, { ...defaultOpts, ...o });
const str = (s: string) => new TextDecoder().decode(utf8(s));

describe('Base64 (RFC 4648 §10 test vectors)', () => {
  const v: [string, string][] = [['', ''], ['f', 'Zg=='], ['fo', 'Zm8='], ['foo', 'Zm9v'], ['foob', 'Zm9vYg=='], ['fooba', 'Zm9vYmE='], ['foobar', 'Zm9vYmFy']];
  it.each(v)('%s ↔ %s', (plain, coded) => {
    expect(enc('base64', plain).text).toBe(coded);
    expect(dec('base64', coded).text).toBe(plain);
  });
  it('UTF-8 and emoji', () => {
    expect(enc('base64', 'Hello').text).toBe('SGVsbG8=');
    expect(enc('base64', 'é').text).toBe('w6k=');
    expect(enc('base64', '👋').text).toBe('8J+Riw==');
    expect(dec('base64', '8J+Riw==').text).toBe('👋');
  });
  it('URL-safe alphabet, missing padding, whitespace', () => {
    expect(enc('base64', '\u{fb}\u{ff}', { urlSafe: true }).text).toBe('w7vDvw');
    expect(bytesToBase64(new Uint8Array([0xfb, 0xff, 0xbf]), true)).toBe('-_-_');
    expect(bytesToBase64(new Uint8Array([0xfb, 0xff, 0xbf]))).toBe('+/+/');
    expect([...base64ToBytes('-_-_').bytes]).toEqual([0xfb, 0xff, 0xbf]);
    expect(dec('base64', 'Zm9v\nYmE').text).toBe('fooba');
  });
  it('data URL prefix and file type', () => {
    const r = dec('base64', 'data:text/plain;charset=utf-8;base64,SGk=');
    expect(r.text).toBe('Hi');
    const png = dec('base64', 'iVBORw0KGgo=');
    expect(png.ext).toBe('png');
    expect(png.text).toBe('');
    expect(png.note).toMatch(/binary data.*png/);
    expect(sniffExt(new Uint8Array([1]), 'image/jpeg')).toBe('jpg');
  });
  it('large input does not overflow the call stack', () => {
    const big = new Uint8Array(300_000).fill(65);
    expect(base64ToBytes(bytesToBase64(big)).bytes.length).toBe(300_000);
  });
  it('rejects junk', () => {
    expect(dec('base64', 'abc$').error).toMatch(/not a Base64 character/);
    expect(dec('base64', 'abcde').error).toMatch(/length/);
    expect(dec('base64', 'ab=c').error).toMatch(/Padding/);
  });
  it('invalid UTF-8 gets a note', () => {
    const r = dec('base64', '/w==');
    expect(r.text).toBe('�');
    expect(r.note).toMatch(/not valid UTF-8/);
  });
});

describe('Base32 (RFC 4648 §10 test vectors)', () => {
  const v: [string, string][] = [['', ''], ['f', 'MY======'], ['fo', 'MZXQ===='], ['foo', 'MZXW6==='], ['foob', 'MZXW6YQ='], ['fooba', 'MZXW6YTB'], ['foobar', 'MZXW6YTBOI======']];
  it.each(v)('%s ↔ %s', (plain, coded) => {
    expect(base32Encode(utf8(plain))).toBe(coded);
    expect(new TextDecoder().decode(base32Decode(coded))).toBe(plain);
  });
  it('lowercase, no padding, emoji round trip', () => {
    expect(dec('base32', 'mzxw6ytboi').text).toBe('foobar');
    expect(dec('base32', enc('base32', 'Halo 👋').text).text).toBe('Halo 👋');
  });
  it('rejects junk', () => {
    expect(dec('base32', 'MZ1W').error).toMatch(/not a Base32/);
    expect(dec('base32', 'M').error).toMatch(/length/);
  });
});

describe('URL', () => {
  it('component vs full URL', () => {
    expect(enc('url', 'a b&c=d/é').text).toBe('a%20b%26c%3Dd%2F%C3%A9');
    expect(enc('url', 'https://example.com/a b?q=é', { uriFull: true }).text).toBe('https://example.com/a%20b?q=%C3%A9');
    expect(enc('url', '👋').text).toBe('%F0%9F%91%8B');
  });
  it('decodes + as space only when asked', () => {
    expect(dec('url', 'a+b%20c').text).toBe('a b c');
    expect(dec('url', 'a+b', { plusSpace: false }).text).toBe('a+b');
  });
  it('errors', () => {
    expect(dec('url', '%E0%A4%A').error).toMatch(/percent-encoding/);
    expect(dec('url', '100%').error).toMatch(/percent-encoding/);
    expect(enc('url', '\ud83d').error).toMatch(/surrogate/);
  });
});

describe('HTML entities', () => {
  it('encodes the five special characters', () => {
    expect(enc('html', `<a href="x">Tom & 'Jerry'</a>`).text).toBe('&lt;a href=&quot;x&quot;&gt;Tom &amp; &#39;Jerry&#39;&lt;/a&gt;');
  });
  it('optionally encodes non-ASCII by code point (one entity per emoji)', () => {
    expect(enc('html', 'é👋', { htmlAll: true }).text).toBe('&#xE9;&#x1F44B;');
    expect(enc('html', 'é').text).toBe('é');
  });
  it('decodes named, decimal and hex references', () => {
    expect(dec('html', '&lt;b&gt; &amp;amp; &copy; &eacute; &#233; &#xE9; &#x1F44B; &hellip; &Omega; &sigmaf;', { entities }).text).toBe('<b> &amp; © é é é 👋 … Ω ς');
    expect(entities.nbsp).toBe(160);
    expect(entities.times).toBe(215);
    expect(entities.yuml).toBe(255);
    expect(entities.Sigma).toBe(931);
    expect(entities.omega).toBe(969);
  });
  it('invalid numbers become U+FFFD; unknown names stay as typed', () => {
    expect(htmlDecode('&#0; &#xD800; &#x110000;').text).toBe('� � �');
    const r = dec('html', 'a &bogus; b & c');
    expect(r.text).toBe('a &bogus; b & c');
    expect(r.note).toMatch(/&bogus;/);
    expect(htmlDecode('&constructor; &toString; &__proto__; &amp;').text).toBe('&constructor; &toString; &__proto__; &');
  });
  it('round trip', () => {
    const s = `<p class="x">"Café" & 'crème' 👋</p>`;
    expect(dec('html', enc('html', s, { htmlAll: true }).text, { entities }).text).toBe(s);
  });
});

describe('Hex, binary, octal', () => {
  it('known answers', () => {
    expect(enc('hex', 'Hi').text).toBe('48 69');
    expect(enc('hex', 'é', { sep: false }).text).toBe('c3a9');
    expect(enc('binary', 'Hi').text).toBe('01001000 01101001');
    expect(enc('octal', 'Hi').text).toBe('110 151');
    expect(enc('hex', '👋').text).toBe('f0 9f 91 8b');
  });
  it('tolerant decoding', () => {
    expect(dec('hex', '0x48, 0x69').text).toBe('Hi');
    expect(dec('hex', '48:69').text).toBe('Hi');
    expect(dec('hex', '0x1 0x2').text).toBe('\x01\x02'); // separate tokens stay separate bytes
    expect(dec('hex', '0x48 6').text).toBe('H\x06');
    expect(dec('hex', 'F09F918B').text).toBe('👋');
    expect(dec('binary', '0100100001101001').text).toBe('Hi');
    expect(dec('binary', '1001000 1101001').text).toBe('Hi');
    expect(dec('octal', '110151').text).toBe('Hi');
  });
  it('errors', () => {
    expect(dec('hex', '486').error).toMatch(/Odd/);
    expect(dec('hex', '4g').error).toMatch(/not hexadecimal/);
    expect(dec('binary', '0100100').error).toBeUndefined(); // 7 bits is one byte
    expect(dec('binary', '010010000').error).toMatch(/multiple of 8/);
    expect(dec('binary', '2').error).toMatch(/not binary/);
    expect(dec('octal', '777').error).toMatch(/larger than one byte/);
    expect(dec('hex', 'ff').note).toMatch(/not valid UTF-8/);
  });
  it('round trips Unicode', () => {
    const s = 'Ünïcödé 日本 👨‍👩‍👧';
    for (const c of ['hex', 'binary', 'octal', 'base64', 'base32'] as CodecId[]) expect(dec(c, enc(c, s).text).text).toBe(s);
  });
});

describe('ASCII codes, Unicode escapes, code points', () => {
  it('decimal codes', () => {
    expect(enc('ascii', 'Hello').text).toBe('72 101 108 108 111');
    expect(dec('ascii', '72, 105').text).toBe('Hi');
    expect(enc('ascii', '👋').text).toBe('128075');
    expect(enc('ascii', '👋').note).toMatch(/outside ASCII/);
    expect(dec('ascii', '1114112').error).toMatch(/beyond/);
    expect(dec('ascii', 'abc').error).toMatch(/not a decimal/);
  });
  it('\\u escapes use UTF-16 units (surrogate pairs for emoji)', () => {
    expect(enc('unicode', 'Hi').text).toBe('\\u0048\\u0069');
    expect(enc('unicode', 'é👋', { keepAscii: true }).text).toBe('\\u00e9\\ud83d\\udc4b');
    expect(enc('unicode', 'a\\b', { keepAscii: true }).text).toBe('a\\u005cb');
    expect(dec('unicode', '\\ud83d\\udc4b \\u{1F44B} \\x41 \\n').text).toBe('👋 👋 A \n');
    expect(dec('unicode', 'caf\\u00E9').text).toBe('café');
    expect(dec('unicode', '\\u12').error).toMatch(/Incomplete/);
    expect(dec('unicode', '\\u{110000}').error).toMatch(/beyond/);
    expect(unicodeUnescape('end\\')).toBe('end\\');
  });
  it('code points', () => {
    expect(enc('codepoint', 'Hi👋').text).toBe('U+0048 U+0069 U+1F44B');
    expect(dec('codepoint', 'U+0048 u+69, 1F44B').text).toBe('Hi👋');
    expect(dec('codepoint', 'U+110000').error).toMatch(/beyond/);
    expect(dec('codepoint', 'U+ZZ').error).toMatch(/not a hexadecimal/);
  });
  it('lone surrogates survive escapes', () => {
    expect(enc('unicode', '\ud800').text).toBe('\\ud800');
    expect(enc('codepoint', '\ud800').text).toBe('U+D800');
  });
});

describe('ROT13', () => {
  it('known answer and self-inverse', () => {
    expect(enc('rot13', 'Hello, World!').text).toBe('Uryyb, Jbeyq!');
    expect(dec('rot13', 'Uryyb, Jbeyq!').text).toBe('Hello, World!');
    expect(enc('rot13', 'Café 👋').text).toBe('Pnsé 👋');
  });
});

describe('Morse', () => {
  it('known answers', () => {
    expect(enc('morse', 'SOS').text).toBe('... --- ...');
    expect(enc('morse', 'Hello world').text).toBe('.... . .-.. .-.. --- / .-- --- .-. .-.. -..');
    expect(dec('morse', '.... .. / - .... . .-. .').text).toBe('HI THERE');
    expect(dec('morse', '•••  −−−  •••').text).toBe('SOS');
  });
  it('skips and flags what it cannot code', () => {
    const r = enc('morse', 'Hi 👋');
    expect(r.text).toBe('.... ..');
    expect(r.note).toMatch(/👋/);
    expect(dec('morse', '...... .-').text).toBe('�A');
    expect(dec('morse', 'abc').error).toMatch(/dots/);
  });
  it('timeline uses 1/3/7 unit gaps', () => {
    // E = 1 unit; "E E" = 1 + 7 + 1
    expect(morseTimeline('. / .').total).toBe(9);
    // A = .- : 1 + 1 + 3 = 5; "A A" letters: 5 + 3 + 5
    expect(morseTimeline('.- .-').total).toBe(13);
    expect(morseTimeline('').tones).toEqual([]);
  });
});

describe('JSON string escape', () => {
  it('escapes', () => {
    expect(enc('json', 'Line\n"q" \\ \t').text).toBe('Line\\n\\"q\\" \\\\ \\t');
    expect(enc('json', '👋').text).toBe('👋');
    expect(enc('json', '\ud800').text).toBe('\\ud800');
  });
  it('unescapes, with or without surrounding quotes', () => {
    expect(dec('json', 'Line\\n\\"q\\" \\u00e9').text).toBe('Line\n"q" é');
    expect(dec('json', '"a\\tb"').text).toBe('a\tb');
    expect(dec('json', 'raw\nline').text).toBe('raw\nline');
  });
  it('errors', () => {
    expect(dec('json', 'bad \\q').error).toMatch(/Invalid escape/);
    expect(dec('json', 'a"b').error).toMatch(/unescaped/);
  });
});

describe('every codec', () => {
  it('handles empty input', () => {
    for (const c of codecs) for (const d of ['encode', 'decode'] as const) {
      const r = convert(c.id, d, '');
      expect(r.error, `${c.id} ${d}`).toBeUndefined();
      expect(r.text).toBe('');
    }
  });
  it('samples decode back to the plain sample', () => {
    for (const c of codecs) {
      const r = dec(c.id, sample(c.id, 'decode'));
      expect(r.error, c.id).toBeUndefined();
      const back = c.id === 'morse' ? sample(c.id, 'encode').toUpperCase() : str(sample(c.id, 'encode'));
      expect(r.text, c.id).toBe(back);
    }
  });
});
