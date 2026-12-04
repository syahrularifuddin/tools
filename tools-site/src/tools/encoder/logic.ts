// Text encoders/decoders. Pure: strings and bytes in, strings and bytes out.
// Every codec works on UTF-8 bytes or Unicode code points; invalid input throws an Error with a short message.

export type Dir = 'encode' | 'decode';
export type CodecId = 'base64' | 'base32' | 'url' | 'html' | 'hex' | 'binary' | 'octal' | 'ascii' | 'unicode' | 'codepoint' | 'rot13' | 'morse' | 'json';

export interface Opts {
  urlSafe: boolean;   // base64: - and _ instead of + and /, no padding
  uriFull: boolean;   // url encode: keep URL syntax (encodeURI) instead of encoding everything
  plusSpace: boolean; // url decode: + means space (form encoding)
  htmlAll: boolean;   // html encode: also encode every non-ASCII character
  keepAscii: boolean; // unicode encode: leave printable ASCII as is
  sep: boolean;       // hex/binary/octal/ascii: separate bytes with spaces
}
export const defaultOpts: Opts = { urlSafe: false, uriFull: false, plusSpace: true, htmlAll: false, keepAscii: false, sep: true };

export interface Codec { id: CodecId; name: string; plain: string; coded: string; symmetric?: boolean }
export const codecs: Codec[] = [
  { id: 'base64', name: 'Base64', plain: 'Text', coded: 'Base64' },
  { id: 'base32', name: 'Base32 (RFC 4648)', plain: 'Text', coded: 'Base32' },
  { id: 'url', name: 'URL (percent-encoding)', plain: 'Text', coded: 'URL-encoded' },
  { id: 'html', name: 'HTML entities', plain: 'Text', coded: 'HTML' },
  { id: 'hex', name: 'Hexadecimal', plain: 'Text', coded: 'Hex' },
  { id: 'binary', name: 'Binary', plain: 'Text', coded: 'Binary' },
  { id: 'octal', name: 'Octal', plain: 'Text', coded: 'Octal' },
  { id: 'ascii', name: 'ASCII / decimal codes', plain: 'Text', coded: 'Codes' },
  { id: 'unicode', name: 'Unicode escapes (\\u)', plain: 'Text', coded: 'Escapes' },
  { id: 'codepoint', name: 'Code points (U+)', plain: 'Text', coded: 'Code points' },
  { id: 'rot13', name: 'ROT13', plain: 'Text', coded: 'ROT13', symmetric: true },
  { id: 'morse', name: 'Morse code', plain: 'Text', coded: 'Morse' },
  { id: 'json', name: 'JSON string escape', plain: 'Text', coded: 'Escaped' },
];
export const codecById = Object.fromEntries(codecs.map((c) => [c.id, c])) as Record<CodecId, Codec>;

export interface Result { text: string; note?: string; error?: string; bytes?: Uint8Array; ext?: string }

const enc = new TextEncoder();
export const utf8 = (s: string) => enc.encode(s);

/** UTF-8 bytes to text. Invalid sequences become U+FFFD and add a note. */
export function bytesToText(b: Uint8Array): { text: string; valid: boolean } {
  try { return { text: new TextDecoder('utf-8', { fatal: true }).decode(b), valid: true }; }
  catch { return { text: new TextDecoder('utf-8').decode(b), valid: false }; }
}
const NOT_UTF8 = 'These bytes are not valid UTF-8 text; invalid bytes are shown as �.';

// ---- Base64 ----
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
export function bytesToBase64(b: Uint8Array, urlSafe = false): string {
  let bin = '';
  for (let i = 0; i < b.length; i += 0x8000) bin += String.fromCharCode(...b.subarray(i, i + 0x8000));
  const out = btoa(bin);
  return urlSafe ? out.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') : out;
}

/** Accepts standard and URL-safe alphabets, whitespace, missing padding and a data: URL prefix. */
export function base64ToBytes(input: string): { bytes: Uint8Array; mime: string } {
  let s = input.trim();
  let mime = '';
  const m = /^data:([^;,]*)(?:;[^;,]*)*;base64,/i.exec(s);
  if (m) { mime = m[1].toLowerCase(); s = s.slice(m[0].length); }
  s = s.replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/');
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(s)) {
    const bad = /[^A-Za-z0-9+/=]/.exec(s)?.[0];
    throw new Error(bad ? `"${bad}" is not a Base64 character.` : 'Padding (=) can only appear at the end.');
  }
  s = s.replace(/=+$/, '');
  if (s.length % 4 === 1) throw new Error('Invalid length: one character too many or too few.');
  const bytes = new Uint8Array(Math.floor((s.length * 3) / 4));
  let val = 0, bits = 0, j = 0;
  for (let i = 0; i < s.length; i++) {
    val = ((val << 6) | B64.indexOf(s[i])) & 0xffffff; bits += 6;
    if (bits >= 8) { bits -= 8; bytes[j++] = (val >>> bits) & 255; }
  }
  return { bytes, mime };
}

export const dataUrl = (b: Uint8Array, mime: string) => `data:${mime || 'application/octet-stream'};base64,${bytesToBase64(b)}`;

/** Guess a file extension from magic bytes (or a data: URL type). */
export function sniffExt(b: Uint8Array, mime = ''): string {
  const starts = (...sig: number[]) => sig.every((v, i) => b[i] === v);
  if (starts(0x89, 0x50, 0x4e, 0x47)) return 'png';
  if (starts(0xff, 0xd8, 0xff)) return 'jpg';
  if (starts(0x47, 0x49, 0x46, 0x38)) return 'gif';
  if (starts(0x52, 0x49, 0x46, 0x46) && b[8] === 0x57 && b[9] === 0x45) return 'webp';
  if (starts(0x25, 0x50, 0x44, 0x46)) return 'pdf';
  if (starts(0x50, 0x4b, 0x03, 0x04)) return 'zip';
  if (starts(0x1f, 0x8b)) return 'gz';
  const fromMime = /^[a-z]+\/([a-z0-9]+)(?:\+xml)?$/.exec(mime)?.[1];
  if (fromMime) return fromMime === 'jpeg' ? 'jpg' : fromMime === 'plain' ? 'txt' : fromMime;
  return 'bin';
}

// ---- Base32 (RFC 4648 §6) ----
const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
export function base32Encode(b: Uint8Array): string {
  let out = '', bits = 0, val = 0;
  for (const byte of b) {
    val = (val << 8) | byte; bits += 8;
    while (bits >= 5) { out += B32[(val >>> (bits - 5)) & 31]; bits -= 5; }
    val &= (1 << bits) - 1;
  }
  if (bits) out += B32[(val << (5 - bits)) & 31];
  return out + '='.repeat((8 - (out.length % 8)) % 8);
}
export function base32Decode(input: string): Uint8Array {
  const s = input.replace(/\s+/g, '').toUpperCase().replace(/=+$/, '');
  const bad = /[^A-Z2-7]/.exec(s)?.[0];
  if (bad) throw new Error(bad === '=' ? 'Padding (=) can only appear at the end.' : `"${bad}" is not a Base32 character (A–Z, 2–7).`);
  if ([1, 3, 6].includes(s.length % 8)) throw new Error('Invalid length for Base32.');
  const out: number[] = [];
  let bits = 0, val = 0;
  for (const ch of s) {
    val = (val << 5) | B32.indexOf(ch); bits += 5;
    if (bits >= 8) { out.push((val >>> (bits - 8)) & 255); bits -= 8; }
    val &= (1 << bits) - 1;
  }
  return new Uint8Array(out);
}

// ---- Number-per-byte formats ----
function tokens(s: string): string[] { return s.trim().split(/[\s,;]+/).filter(Boolean); }

function radixDecode(input: string, radix: 2 | 8 | 16, name: string): Uint8Array {
  const width = radix === 2 ? 8 : radix === 8 ? 3 : 2;
  const digit = radix === 2 ? /^[01]+$/ : radix === 8 ? /^[0-7]+$/ : /^[0-9a-f]+$/i;
  let toks = radix === 16
    ? [input.replace(/0x|\\x/gi, '').replace(/[\s,;:-]+/g, '')]
    : tokens(input.replace(radix === 2 ? /0b/gi : /0o/gi, ''));
  if (toks.length === 1 && toks[0].length > width) {
    const t = toks[0];
    if (t.length % width) throw new Error(radix === 16 ? 'Odd number of hex digits.' : `A run of ${name} digits must be a multiple of ${width} long, or separate bytes with spaces.`);
    toks = t.match(new RegExp(`.{${width}}`, 'g')) ?? [];
  }
  return new Uint8Array(toks.filter(Boolean).map((t) => {
    if (!digit.test(t)) throw new Error(`"${t}" is not ${name}.`);
    const v = parseInt(t, radix);
    if (v > 255) throw new Error(`"${t}" is larger than one byte (255).`);
    return v;
  }));
}
const radixEncode = (b: Uint8Array, radix: number, width: number, sep: boolean) =>
  Array.from(b, (v) => v.toString(radix).padStart(width, '0')).join(sep ? ' ' : '');

// ---- HTML entities ----
// HTML 4 named entities (the set every browser and editor knows) plus a few common HTML5 ones.
const LATIN1 = 'nbsp iexcl cent pound curren yen brvbar sect uml copy ordf laquo not shy reg macr deg plusmn sup2 sup3 acute micro para middot cedil sup1 ordm raquo frac14 frac12 frac34 iquest Agrave Aacute Acirc Atilde Auml Aring AElig Ccedil Egrave Eacute Ecirc Euml Igrave Iacute Icirc Iuml ETH Ntilde Ograve Oacute Ocirc Otilde Ouml times Oslash Ugrave Uacute Ucirc Uuml Yacute THORN szlig agrave aacute acirc atilde auml aring aelig ccedil egrave eacute ecirc euml igrave iacute icirc iuml eth ntilde ograve oacute ocirc otilde ouml divide oslash ugrave uacute ucirc uuml yacute thorn yuml';
const GREEK = 'Alpha Beta Gamma Delta Epsilon Zeta Eta Theta Iota Kappa Lambda Mu Nu Xi Omicron Pi Rho _ Sigma Tau Upsilon Phi Chi Psi Omega';
const OTHER = 'quot:34 amp:38 apos:39 lt:60 gt:62 OElig:338 oelig:339 Scaron:352 scaron:353 Yuml:376 fnof:402 circ:710 tilde:732 thetasym:977 upsih:978 piv:982 ensp:8194 emsp:8195 thinsp:8201 zwnj:8204 zwj:8205 lrm:8206 rlm:8207 ndash:8211 mdash:8212 lsquo:8216 rsquo:8217 sbquo:8218 ldquo:8220 rdquo:8221 bdquo:8222 dagger:8224 Dagger:8225 bull:8226 hellip:8230 permil:8240 prime:8242 Prime:8243 lsaquo:8249 rsaquo:8250 oline:8254 frasl:8260 euro:8364 image:8465 weierp:8472 real:8476 trade:8482 alefsym:8501 larr:8592 uarr:8593 rarr:8594 darr:8595 harr:8596 crarr:8629 lArr:8656 uArr:8657 rArr:8658 dArr:8659 hArr:8660 forall:8704 part:8706 exist:8707 empty:8709 nabla:8711 isin:8712 notin:8713 ni:8715 prod:8719 sum:8721 minus:8722 lowast:8727 radic:8730 prop:8733 infin:8734 ang:8736 and:8743 or:8744 cap:8745 cup:8746 int:8747 there4:8756 sim:8764 cong:8773 asymp:8776 ne:8800 equiv:8801 le:8804 ge:8805 sub:8834 sup:8835 nsub:8836 sube:8838 supe:8839 oplus:8853 otimes:8855 perp:8869 sdot:8901 lceil:8968 rceil:8969 lfloor:8970 rfloor:8971 lang:9001 rang:9002 loz:9674 spades:9824 clubs:9827 hearts:9829 diams:9830 Tab:9 NewLine:10 nbsp:160 check:10003 cross:10007 star:9734 starf:9733 phone:9742 female:9792 male:9794 sharp:9839 flat:9837 natural:9838 half:189 laquo:171 raquo:187 hyphen:8208 dash:8208 horbar:8213 numsp:8199 puncsp:8200 hairsp:8202 ZeroWidthSpace:8203 NoBreak:8288 InvisibleTimes:8290 bigstar:9733 commat:64 num:35 dollar:36 percnt:37 lpar:40 rpar:41 ast:42 plus:43 comma:44 period:46 sol:47 colon:58 semi:59 equals:61 quest:63 lsqb:91 bsol:92 rsqb:93 Hat:94 lowbar:95 grave:96 lcub:123 verbar:124 rcub:125 excl:33';

export const entities: Record<string, number> = (() => {
  const t: Record<string, number> = {};
  LATIN1.split(' ').forEach((n, i) => (t[n] = 160 + i));
  GREEK.split(' ').forEach((n, i) => { if (n !== '_') { t[n] = 913 + i; t[n.toLowerCase()] = 945 + i; } });
  t.sigmaf = 962;
  for (const pair of OTHER.split(' ')) { const [n, v] = pair.split(':'); t[n] = Number(v); }
  return t;
})();

const HTML_BASIC: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export function htmlEncode(s: string, all: boolean): string {
  let out = '';
  for (const ch of s) {
    const cp = ch.codePointAt(0)!;
    out += HTML_BASIC[ch] ?? (all && cp > 126 ? `&#x${cp.toString(16).toUpperCase()};` : ch);
  }
  return out;
}
export function htmlDecode(s: string): { text: string; unknown: string[] } {
  const unknown = new Set<string>();
  const text = s.replace(/&(?:#(\d+);?|#[xX]([0-9a-fA-F]+);?|([A-Za-z][A-Za-z0-9]*);)/g, (all, dec: string, hex: string, name: string) => {
    if (name) {
      const v = entities[name];
      if (v === undefined) { unknown.add(all); return all; }
      return String.fromCodePoint(v);
    }
    const cp = dec ? Number(dec) : parseInt(hex, 16);
    // Like browsers: 0, surrogates and out-of-range values decode to U+FFFD.
    return cp === 0 || cp > 0x10ffff || (cp >= 0xd800 && cp <= 0xdfff) ? '�' : String.fromCodePoint(cp);
  });
  return { text, unknown: [...unknown] };
}

// ---- Unicode escapes ----
export function unicodeEscape(s: string, keepAscii: boolean): string {
  let out = '';
  for (let i = 0; i < s.length; i++) {
    const u = s.charCodeAt(i);
    out += keepAscii && u >= 0x20 && u <= 0x7e && u !== 0x5c ? s[i] : `\\u${u.toString(16).padStart(4, '0')}`;
  }
  return out;
}
const SIMPLE_ESC: Record<string, string> = { n: '\n', r: '\r', t: '\t', b: '\b', f: '\f', v: '\v', 0: '\0', '\\': '\\', '"': '"', "'": "'", '/': '/' };
export function unicodeUnescape(s: string): string {
  return s.replace(/\\(u\{([0-9a-fA-F]+)\}|u([0-9a-fA-F]{4})|x([0-9a-fA-F]{2})|U([0-9a-fA-F]{8})|.|$)/g, (all, _x, braced: string, u4: string, x2: string, u8: string) => {
    if (u4 || x2) return String.fromCharCode(parseInt(u4 || x2, 16));
    if (braced || u8) {
      const cp = parseInt(braced || u8, 16);
      if (cp > 0x10ffff) throw new Error(`${all} is beyond the last code point (U+10FFFF).`);
      return String.fromCodePoint(cp);
    }
    const c = all.slice(1);
    if (c === 'u' || c === 'x') throw new Error(`Incomplete escape "${all}": \\u needs 4 hex digits, \\x needs 2.`);
    return SIMPLE_ESC[c] ?? (c || '\\');
  });
}

// ---- Code points ----
export const toCodePoints = (s: string) => Array.from(s, (ch) => `U+${ch.codePointAt(0)!.toString(16).toUpperCase().padStart(4, '0')}`).join(' ');
export function fromCodePoints(s: string): string {
  return tokens(s.replace(/U\+/gi, ' ').replace(/0x/gi, ' ')).map((t) => {
    if (!/^[0-9a-f]{1,6}$/i.test(t)) throw new Error(`"${t}" is not a hexadecimal code point.`);
    const cp = parseInt(t, 16);
    if (cp > 0x10ffff) throw new Error(`U+${t.toUpperCase()} is beyond the last code point (U+10FFFF).`);
    return String.fromCodePoint(cp);
  }).join('');
}

// ---- Decimal codes ----
export const toDecimal = (s: string, sep: boolean) => Array.from(s, (ch) => ch.codePointAt(0)).join(sep ? ' ' : ',');
export function fromDecimal(s: string): string {
  return tokens(s).map((t) => {
    if (!/^\d+$/.test(t)) throw new Error(`"${t}" is not a decimal character code.`);
    const cp = Number(t);
    if (cp > 0x10ffff) throw new Error(`${t} is beyond the last code point (1114111).`);
    return String.fromCodePoint(cp);
  }).join('');
}

// ---- ROT13 ----
export const rot13 = (s: string) => s.replace(/[a-z]/gi, (c) => {
  const base = c <= 'Z' ? 65 : 97;
  return String.fromCharCode(((c.charCodeAt(0) - base + 13) % 26) + base);
});

// ---- Morse (ITU) ----
const MORSE_PAIRS = 'A.- B-... C-.-. D-.. E. F..-. G--. H.... I.. J.--- K-.- L.-.. M-- N-. O--- P.--. Q--.- R.-. S... T- U..- V...- W.-- X-..- Y-.-- Z--.. 0----- 1.---- 2..--- 3...-- 4....- 5..... 6-.... 7--... 8---.. 9----. ..-.-.- ,--..-- ?..--.. \'.----. !-.-.-- /-..-. (-.--. )-.--.- &.-... :---... ;-.-.-. =-...- +.-.-. --....- _..--.- ".-..-. $...-..- @.--.-.';
export const morseTable: Record<string, string> = Object.fromEntries(MORSE_PAIRS.split(' ').map((p) => [p[0], p.slice(1)]));
const morseReverse: Record<string, string> = Object.fromEntries(Object.entries(morseTable).map(([k, v]) => [v, k]));

export function morseEncode(s: string): { text: string; skipped: string[] } {
  const skipped = new Set<string>();
  const words = s.toUpperCase().split(/\s+/).filter(Boolean).map((w) => Array.from(w).map((ch) => {
    const code = morseTable[ch];
    if (!code) skipped.add(ch);
    return code;
  }).filter(Boolean).join(' ')).filter(Boolean);
  return { text: words.join(' / '), skipped: [...skipped] };
}
export function morseDecode(s: string): { text: string; unknown: string[] } {
  const unknown = new Set<string>();
  const norm = s.replace(/[•·∙]/g, '.').replace(/[−–—_]/g, '-').trim();
  if (norm && !/^[.\-\s/|]+$/.test(norm)) throw new Error('Morse code uses only dots (.), dashes (-), spaces between letters and / between words.');
  const text = norm.split(/\s*[/|]\s*|\s{3,}/).map((w) => w.split(/\s+/).filter(Boolean).map((code) => {
    const ch = morseReverse[code];
    if (!ch) unknown.add(code);
    return ch ?? '�';
  }).join('')).filter(Boolean).join(' ');
  return { text, unknown: [...unknown] };
}

/** On/off tone timings in units (dot = 1). Gaps: 1 inside a letter, 3 between letters, 7 between words. */
export function morseTimeline(code: string): { tones: { start: number; len: number }[]; total: number } {
  const tones: { start: number; len: number }[] = [];
  let t = 0;
  const words = code.trim().split(/\s*\/\s*/).filter(Boolean);
  words.forEach((w, wi) => {
    if (wi) t += 7;
    w.split(/\s+/).filter(Boolean).forEach((letter, li) => {
      if (li) t += 3;
      Array.from(letter).forEach((el, ei) => {
        if (ei) t += 1;
        const len = el === '-' ? 3 : el === '.' ? 1 : 0;
        if (len) { tones.push({ start: t, len }); t += len; }
      });
    });
  });
  return { tones, total: t };
}

// ---- JSON string escape ----
export const jsonEscape = (s: string) => JSON.stringify(s).slice(1, -1);
export function jsonUnescape(input: string): string {
  let s = input;
  const quoted = s.length >= 2 && s.startsWith('"') && s.endsWith('"');
  if (!quoted) s = `"${s}"`;
  // Raw line breaks and tabs are not allowed inside JSON strings; accept them as typed.
  s = s.replace(/[\u0000-\u001f]/g, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`);
  try {
    const v: unknown = JSON.parse(s);
    if (typeof v === 'string') return v;
  } catch { /* message below */ }
  throw new Error(quoted ? 'Not a valid JSON string.' : 'Invalid escape sequence, or an unescaped " inside the text.');
}

// ---- One entry point for the UI ----
function decodedBytes(bytes: Uint8Array, ext = 'bin'): Result {
  const { text, valid } = bytesToText(bytes);
  if (valid) return { text, bytes, ext: ext === 'bin' ? 'txt' : ext };
  // A recognised file (an image, a PDF…) is not shown as garbled text.
  if (ext !== 'bin' && ext !== 'txt') return { text: '', bytes, ext, note: `${bytes.length} bytes of binary data (looks like a .${ext} file). Download it to open it.` };
  return { text, bytes, ext, note: NOT_UTF8 };
}

export function convert(codec: CodecId, dir: Dir, input: string, o: Opts = defaultOpts): Result {
  try {
    if (dir === 'encode') {
      switch (codec) {
        case 'base64': return { text: bytesToBase64(utf8(input), o.urlSafe) };
        case 'base32': return { text: base32Encode(utf8(input)) };
        case 'url': return { text: (o.uriFull ? encodeURI : encodeURIComponent)(input) };
        case 'html': return { text: htmlEncode(input, o.htmlAll) };
        case 'hex': return { text: radixEncode(utf8(input), 16, 2, o.sep) };
        case 'binary': return { text: radixEncode(utf8(input), 2, 8, o.sep) };
        case 'octal': return { text: radixEncode(utf8(input), 8, 3, o.sep) };
        case 'ascii': return { text: toDecimal(input, o.sep), note: /[^\0-\x7f]/.test(input) ? 'Characters outside ASCII are shown as their Unicode code point.' : undefined };
        case 'unicode': return { text: unicodeEscape(input, o.keepAscii) };
        case 'codepoint': return { text: toCodePoints(input) };
        case 'rot13': return { text: rot13(input) };
        case 'morse': {
          const r = morseEncode(input);
          return { text: r.text, note: r.skipped.length ? `No Morse code for ${r.skipped.map((c) => `"${c}"`).join(', ')}; skipped.` : undefined };
        }
        case 'json': return { text: jsonEscape(input) };
      }
    }
    switch (codec) {
      case 'base64': {
        const { bytes, mime } = base64ToBytes(input);
        return decodedBytes(bytes, sniffExt(bytes, mime));
      }
      case 'base32': return decodedBytes(base32Decode(input));
      case 'url': {
        try { return { text: decodeURIComponent(o.plusSpace ? input.replace(/\+/g, ' ') : input) }; }
        catch { throw new Error('Invalid percent-encoding: a % must be followed by two hex digits that form UTF-8.'); }
      }
      case 'html': {
        const r = htmlDecode(input);
        return { text: r.text, note: r.unknown.length ? `Unknown entities left as typed: ${r.unknown.slice(0, 5).join(' ')}` : undefined };
      }
      case 'hex': return decodedBytes(radixDecode(input, 16, 'hexadecimal'));
      case 'binary': return decodedBytes(radixDecode(input, 2, 'binary'));
      case 'octal': return decodedBytes(radixDecode(input, 8, 'octal'));
      case 'ascii': return { text: fromDecimal(input) };
      case 'unicode': return { text: unicodeUnescape(input) };
      case 'codepoint': return { text: fromCodePoints(input) };
      case 'rot13': return { text: rot13(input) };
      case 'morse': {
        const r = morseDecode(input);
        return { text: r.text, note: r.unknown.length ? `Unknown codes shown as �: ${r.unknown.join(' ')}` : undefined };
      }
      case 'json': return { text: jsonUnescape(input) };
    }
  } catch (e) {
    if (e instanceof URIError) return { text: '', error: 'The text contains a lone surrogate (half of an emoji), which cannot be percent-encoded.' };
    return { text: '', error: e instanceof Error ? e.message : String(e) };
  }
}

const SAMPLES: Partial<Record<CodecId, string>> = {
  url: 'Café & crème: 50% off?',
  html: '<p class="note">Fish & chips — 5 €</p>',
  morse: 'SOS Help',
  json: 'Line one\nShe said "hi" \\ bye',
  ascii: 'Hello',
};
/** A useful first-load input for a codec and direction. */
export function sample(codec: CodecId, dir: Dir): string {
  const plain = SAMPLES[codec] ?? 'Hello, World! 👋';
  return dir === 'encode' ? plain : convert(codec, 'encode', plain).text;
}
