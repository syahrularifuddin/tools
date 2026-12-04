// Numbers to words in English (short scale) and Indonesian (terbilang). Works on digit
// strings, so values far beyond 2^53 stay exact.

export type Lang = 'en' | 'id';
export interface Parsed { neg: boolean; int: string; frac: string }

export const MAX_INT_DIGITS = 36; // up to 10^36 − 1 (decillions / desiliun)
export const MAX_FRAC_DIGITS = 20;

/**
 * Parse typed text with the locale's decimal mark. Grouping (spaces, "_", "'" and the other
 * mark) is removed. In comma-decimal locales "1.5" is still 1.5 unless it looks like grouping ("1.500").
 */
export function parseNumber(raw: string, dec: string): Parsed | { error: string } {
  let s = raw.trim().replace(/[\s  _']/g, '').replace(/[−–]/g, '-');
  if (!s) return { error: 'Enter a number.' };
  if (dec === ',') {
    if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
    else if (/^[-+]?\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  } else s = s.replace(/,/g, '');
  const m = /^([-+]?)(\d*)(?:\.(\d*))?$/.exec(s);
  if (!m || !(m[2] || m[3])) return { error: 'Enter a number such as 1234.56.' };
  const int = m[2].replace(/^0+(?=\d)/, '') || '0';
  const frac = m[3] ?? '';
  if (int.length > MAX_INT_DIGITS) return { error: `Up to ${MAX_INT_DIGITS} digits before the decimal point.` };
  if (frac.length > MAX_FRAC_DIGITS) return { error: `Up to ${MAX_FRAC_DIGITS} decimal places.` };
  return { neg: m[1] === '-' && /[1-9]/.test(int + frac), int, frac };
}

const EN_ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve',
  'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const EN_TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
const EN_SCALES = ['', 'thousand', 'million', 'billion', 'trillion', 'quadrillion', 'quintillion', 'sextillion', 'septillion',
  'octillion', 'nonillion', 'decillion'];
const ID_ONES = ['nol', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan'];
const ID_SCALES = ['', 'ribu', 'juta', 'miliar', 'triliun', 'kuadriliun', 'kuintiliun', 'sekstiliun', 'septiliun',
  'oktiliun', 'noniliun', 'desiliun'];

function en999(n: number): string {
  const h = Math.floor(n / 100), r = n % 100, out: string[] = [];
  if (h) out.push(`${EN_ONES[h]} hundred`);
  if (r) out.push(r < 20 ? EN_ONES[r] : EN_TENS[Math.floor(r / 10)] + (r % 10 ? `-${EN_ONES[r % 10]}` : ''));
  return out.join(' ');
}

function id999(n: number): string {
  const h = Math.floor(n / 100), r = n % 100, out: string[] = [];
  if (h) out.push(h === 1 ? 'seratus' : `${ID_ONES[h]} ratus`);
  if (r === 10) out.push('sepuluh');
  else if (r === 11) out.push('sebelas');
  else if (r > 11 && r < 20) out.push(`${ID_ONES[r - 10]} belas`);
  else if (r >= 20) out.push(`${ID_ONES[Math.floor(r / 10)]} puluh` + (r % 10 ? ` ${ID_ONES[r % 10]}` : ''));
  else if (r) out.push(ID_ONES[r]);
  return out.join(' ');
}

/** Words for a string of digits (no sign, no decimals). */
export function intWords(digits: string, lang: Lang): string {
  const d = digits.replace(/^0+(?=\d)/, '');
  if (/^0*$/.test(d)) return lang === 'en' ? 'zero' : 'nol';
  const groups: number[] = [];
  for (let end = d.length; end > 0; end -= 3) groups.unshift(Number(d.slice(Math.max(0, end - 3), end)));
  const out: string[] = [];
  groups.forEach((g, i) => {
    const k = groups.length - 1 - i;
    if (!g) return;
    if (lang === 'en') out.push(en999(g) + (k ? ` ${EN_SCALES[k]}` : ''));
    else if (k === 1 && g === 1) out.push('seribu');
    else out.push(id999(g) + (k ? ` ${ID_SCALES[k]}` : ''));
  });
  return out.join(' ');
}

function digitWords(digits: string, lang: Lang): string {
  return [...digits].map((c) => (lang === 'en' ? EN_ONES : ID_ONES)[Number(c)]).join(' ');
}

const ORD: Record<string, string> = { one: 'first', two: 'second', three: 'third', five: 'fifth', eight: 'eighth', nine: 'ninth', twelve: 'twelfth' };

/** English ordinal of cardinal words: "twenty-one" -> "twenty-first". */
export function ordinal(words: string): string {
  return words.replace(/[a-z]+$/, (w) => ORD[w] ?? (w.endsWith('y') ? `${w.slice(0, -1)}ieth` : `${w}th`));
}

export function toWords(p: Parsed, lang: Lang, opts: { ordinal?: boolean } = {}): string {
  let w = intWords(p.int, lang);
  if (opts.ordinal && lang === 'en' && !/[1-9]/.test(p.frac)) w = ordinal(w); // "1.0" is first
  const frac = p.frac.replace(/0+$/, '');
  if (frac) w += ` ${lang === 'en' ? 'point' : 'koma'} ${digitWords(frac, lang)}`;
  return (p.neg ? 'minus ' : '') + w;
}

// Money ---------------------------------------------------------------------------------

export interface CurrencyWords { name: string; en: [string, string, string?, string?]; id: [string, string?]; digits: number }

export const CURRENCY_WORDS: Record<string, CurrencyWords> = {
  IDR: { name: 'Indonesian rupiah', en: ['rupiah', 'rupiah', 'sen', 'sen'], id: ['rupiah', 'sen'], digits: 0 },
  USD: { name: 'US dollar', en: ['dollar', 'dollars', 'cent', 'cents'], id: ['dolar', 'sen'], digits: 2 },
  EUR: { name: 'Euro', en: ['euro', 'euros', 'cent', 'cents'], id: ['euro', 'sen'], digits: 2 },
  SGD: { name: 'Singapore dollar', en: ['Singapore dollar', 'Singapore dollars', 'cent', 'cents'], id: ['dolar Singapura', 'sen'], digits: 2 },
  JPY: { name: 'Japanese yen', en: ['yen', 'yen'], id: ['yen'], digits: 0 },
  GBP: { name: 'British pound', en: ['pound', 'pounds', 'penny', 'pence'], id: ['pound sterling', 'pence'], digits: 2 },
};

/** Round a parsed amount half-up to `digits` decimals. Returns major and minor unit digit strings. */
export function roundAmount(p: Parsed, digits: number): { major: bigint; minor: bigint } {
  const scale = 10n ** BigInt(digits);
  let scaled = BigInt(p.int) * scale + BigInt(p.frac.padEnd(digits, '0').slice(0, digits) || '0');
  if ((p.frac[digits] ?? '0') >= '5') scaled += 1n;
  return { major: scaled / scale, minor: scaled % scale };
}

/** "one thousand two hundred thirty-four dollars and fifty cents" / "seribu dua ratus tiga puluh empat rupiah". */
export function moneyWords(p: Parsed, code: string, lang: Lang, withMinor = true): string {
  const c = CURRENCY_WORDS[code] ?? CURRENCY_WORDS.USD;
  const digits = withMinor && c.en[2] ? (c.digits || 2) : 0;
  const { major, minor } = roundAmount(p, digits);
  const neg = p.neg && (major > 0n || minor > 0n) ? 'minus ' : '';
  if (lang === 'en') {
    let w = `${intWords(String(major), 'en')} ${major === 1n ? c.en[0] : c.en[1]}`;
    if (minor) w += ` and ${intWords(String(minor), 'en')} ${minor === 1n ? c.en[2] : c.en[3]}`;
    return neg + w;
  }
  let w = `${intWords(String(major), 'id')} ${c.id[0]}`;
  if (minor) w += ` ${intWords(String(minor), 'id')} ${c.id[1]}`;
  return neg + w;
}

export type Case = 'lower' | 'sentence' | 'title' | 'upper';

export function applyCase(s: string, c: Case): string {
  switch (c) {
    case 'lower': return s;
    case 'upper': return s.toUpperCase();
    case 'sentence': return s.charAt(0).toUpperCase() + s.slice(1);
    case 'title': return s.replace(/(^|[\s-])(\p{L})/gu, (_, sep: string, ch: string) => sep + ch.toUpperCase());
  }
}
