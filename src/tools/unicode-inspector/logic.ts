import { rows as ascii } from '../ascii-table/logic';

const CATEGORIES: [string, string][] = [
  ['Lu', 'Uppercase letter'], ['Ll', 'Lowercase letter'], ['Lt', 'Titlecase letter'], ['Lm', 'Modifier letter'], ['Lo', 'Other letter'],
  ['Mn', 'Nonspacing mark'], ['Mc', 'Spacing mark'], ['Me', 'Enclosing mark'],
  ['Nd', 'Decimal digit'], ['Nl', 'Letter number'], ['No', 'Other number'],
  ['Pc', 'Connector punctuation'], ['Pd', 'Dash punctuation'], ['Ps', 'Open punctuation'], ['Pe', 'Close punctuation'],
  ['Pi', 'Initial quote'], ['Pf', 'Final quote'], ['Po', 'Other punctuation'],
  ['Sm', 'Math symbol'], ['Sc', 'Currency symbol'], ['Sk', 'Modifier symbol'], ['So', 'Other symbol'],
  ['Zs', 'Space separator'], ['Zl', 'Line separator'], ['Zp', 'Paragraph separator'],
  ['Cc', 'Control'], ['Cf', 'Format'], ['Cs', 'Surrogate'], ['Co', 'Private use'], ['Cn', 'Unassigned'],
];
const SCRIPTS = ['Latin', 'Greek', 'Cyrillic', 'Armenian', 'Hebrew', 'Arabic', 'Devanagari', 'Bengali', 'Thai', 'Georgian',
  'Hangul', 'Hiragana', 'Katakana', 'Han', 'Javanese', 'Balinese', 'Common', 'Inherited'];

// Compiled once; each code point has exactly one general category.
const catRes = CATEGORIES.map(([c, name]) => ({ re: new RegExp(`^\\p{gc=${c}}$`, 'u'), label: `${name} (${c})`, c }));
const scriptRes = SCRIPTS.map((sc) => ({ re: new RegExp(`^\\p{sc=${sc}}$`, 'u'), sc }));

// Names for the characters people inspect text to find: invisible, spacing, joining and look-alike ones.
// ponytail: no full Unicode name table (≈1 MB); other characters show their category and script only.
const NAMES: Record<number, [string, string?]> = {
  0x85: ['Next line', 'NEL'], 0xa0: ['No-break space', 'NBSP'], 0xad: ['Soft hyphen', 'SHY'],
  0x300: ['Combining grave accent'], 0x301: ['Combining acute accent'], 0x302: ['Combining circumflex accent'],
  0x303: ['Combining tilde'], 0x308: ['Combining diaeresis'], 0x30a: ['Combining ring above'], 0x327: ['Combining cedilla'],
  0x34f: ['Combining grapheme joiner', 'CGJ'], 0x61c: ['Arabic letter mark', 'ALM'], 0x180e: ['Mongolian vowel separator', 'MVS'],
  0x2000: ['En quad'], 0x2001: ['Em quad'], 0x2002: ['En space'], 0x2003: ['Em space'], 0x2004: ['Three-per-em space'],
  0x2005: ['Four-per-em space'], 0x2006: ['Six-per-em space'], 0x2007: ['Figure space'], 0x2008: ['Punctuation space'],
  0x2009: ['Thin space'], 0x200a: ['Hair space'], 0x200b: ['Zero width space', 'ZWSP'], 0x200c: ['Zero width non-joiner', 'ZWNJ'],
  0x200d: ['Zero width joiner', 'ZWJ'], 0x200e: ['Left-to-right mark', 'LRM'], 0x200f: ['Right-to-left mark', 'RLM'],
  0x2010: ['Hyphen'], 0x2011: ['Non-breaking hyphen'], 0x2012: ['Figure dash'], 0x2013: ['En dash'], 0x2014: ['Em dash'],
  0x2018: ['Left single quotation mark'], 0x2019: ['Right single quotation mark'], 0x201c: ['Left double quotation mark'],
  0x201d: ['Right double quotation mark'], 0x2022: ['Bullet'], 0x2026: ['Horizontal ellipsis'],
  0x2028: ['Line separator', 'LSEP'], 0x2029: ['Paragraph separator', 'PSEP'],
  0x202a: ['Left-to-right embedding', 'LRE'], 0x202b: ['Right-to-left embedding', 'RLE'], 0x202c: ['Pop directional formatting', 'PDF'],
  0x202d: ['Left-to-right override', 'LRO'], 0x202e: ['Right-to-left override', 'RLO'], 0x202f: ['Narrow no-break space', 'NNBSP'],
  0x205f: ['Medium mathematical space', 'MMSP'], 0x2060: ['Word joiner', 'WJ'], 0x2061: ['Function application'],
  0x2062: ['Invisible times'], 0x2063: ['Invisible separator'], 0x2064: ['Invisible plus'],
  0x2066: ['Left-to-right isolate', 'LRI'], 0x2067: ['Right-to-left isolate', 'RLI'], 0x2068: ['First strong isolate', 'FSI'],
  0x2069: ['Pop directional isolate', 'PDI'], 0x20e3: ['Combining enclosing keycap'], 0x2212: ['Minus sign'],
  0x3000: ['Ideographic space'], 0x3164: ['Hangul filler'], 0xfeff: ['Zero width no-break space (byte order mark)', 'BOM'],
  0xfffc: ['Object replacement character'], 0xfffd: ['Replacement character'],
  0x1f3fb: ['Emoji modifier: skin tone 1–2'], 0x1f3fc: ['Emoji modifier: skin tone 3'], 0x1f3fd: ['Emoji modifier: skin tone 4'],
  0x1f3fe: ['Emoji modifier: skin tone 5'], 0x1f3ff: ['Emoji modifier: skin tone 6'],
};

function nameOf(cp: number): [string, string?] | null {
  if (cp < 128) { const r = ascii[cp]; return cp < 33 || cp === 127 ? [r.name, r.char] : [r.name]; }
  if (cp >= 0x80 && cp <= 0x9f && !NAMES[cp]) return ['C1 control character', 'CTRL'];
  if (cp >= 0xfe00 && cp <= 0xfe0f) return [`Variation selector-${cp - 0xfe00 + 1}${cp === 0xfe0f ? ' (emoji style)' : cp === 0xfe0e ? ' (text style)' : ''}`, `VS${cp - 0xfe00 + 1}`];
  if (cp >= 0xe0100 && cp <= 0xe01ef) return [`Variation selector-${cp - 0xe0100 + 17}`, `VS${cp - 0xe0100 + 17}`];
  if (cp >= 0x1f1e6 && cp <= 0x1f1ff) return [`Regional indicator symbol letter ${String.fromCharCode(65 + cp - 0x1f1e6)}`];
  if (cp >= 0xe0020 && cp <= 0xe007e) return [`Tag ${String.fromCharCode(cp - 0xe0000)}`, 'TAG'];
  if (cp === 0xe007f) return ['Cancel tag', 'TAG'];
  if (cp >= 0xd800 && cp <= 0xdfff) return [`Lone ${cp < 0xdc00 ? 'high' : 'low'} surrogate (invalid on its own)`, '�'];
  return NAMES[cp] ?? null;
}

export const hex = (n: number, w = 4) => n.toString(16).toUpperCase().padStart(w, '0');
export const cpLabel = (cp: number) => `U+${hex(cp)}`;

export interface CodePoint {
  grapheme: number; cp: number; label: string; show: string; name: string; category: string; script: string;
  utf8: string; utf16: string;
}

const enc = new TextEncoder();

export function inspectCodePoint(ch: string, grapheme: number): CodePoint {
  const cp = ch.codePointAt(0) ?? 0;
  const cat = catRes.find((c) => c.re.test(ch));
  const named = nameOf(cp);
  const invisible = cat && /^(Z|C)/.test(cat.c) && cp !== 0x20;
  const show = named?.[1] && (invisible || cp < 33 || cp === 127)
    ? named[1]
    : cat && /^M/.test(cat.c) ? `◌${ch}` : ch;
  return {
    grapheme, cp, label: cpLabel(cp), show,
    name: named?.[0] ?? '',
    category: cat?.label ?? 'Unknown',
    script: scriptRes.find((s) => s.re.test(ch))?.sc ?? 'Other',
    // Lone surrogates can't be encoded; TextEncoder writes U+FFFD (EF BF BD) instead.
    utf8: [...enc.encode(ch)].map((b) => hex(b, 2)).join(' '),
    utf16: [...Array(ch.length).keys()].map((i) => hex(ch.charCodeAt(i))).join(' '),
  };
}

export function graphemes(text: string): string[] {
  if (typeof Intl !== 'undefined' && 'Segmenter' in Intl) {
    return [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(text)].map((s) => s.segment);
  }
  return [...text];
}

export interface Report {
  graphemes: { text: string; points: CodePoint[] }[];
  count: number; codePoints: number; utf16: number; utf8: number; truncated: boolean;
}

export const MAX_POINTS = 2000;

export function inspect(text: string): Report {
  const gs = graphemes(text);
  const out: Report['graphemes'] = [];
  let n = 0;
  for (const [i, g] of gs.entries()) {
    if (n >= MAX_POINTS) break;
    const points = [...g].map((ch) => inspectCodePoint(ch, i + 1));
    n += points.length;
    out.push({ text: g, points });
  }
  return { graphemes: out, count: gs.length, codePoints: [...text].length, utf16: text.length, utf8: enc.encode(text).length, truncated: out.length < gs.length };
}
