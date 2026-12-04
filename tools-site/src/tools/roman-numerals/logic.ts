// Standard (strict) Roman numerals, 1–3999.

const VAL: Record<string, number> = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };
const PLACES = [
  ['', 'M', 'MM', 'MMM'],
  ['', 'C', 'CC', 'CCC', 'CD', 'D', 'DC', 'DCC', 'DCCC', 'CM'],
  ['', 'X', 'XX', 'XXX', 'XL', 'L', 'LX', 'LXX', 'LXXX', 'XC'],
  ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'],
];
const STRICT = /^M{0,3}(CM|CD|D?C{0,3})(XC|XL|L?X{0,3})(IX|IV|V?I{0,3})$/;

export interface Part { numeral: string; value: number }
export type Result = { numeral: string; value: number; parts: Part[] } | { error: string };

export function validateNumber(n: number): string | null {
  if (!Number.isFinite(n)) return 'Enter a whole number from 1 to 3999';
  if (!Number.isInteger(n)) return 'Roman numerals are whole numbers only';
  if (n === 0) return 'There is no Roman numeral for zero; enter 1 to 3999';
  if (n < 0) return 'Roman numerals have no negatives; enter 1 to 3999';
  if (n > 3999) return 'Standard numerals stop at 3999 (MMMCMXCIX); larger ones need an overline';
  return null;
}

/** Breakdown by decimal place: 1994 -> M, CM, XC, IV. */
export function parts(n: number): Part[] {
  const digits = String(n).padStart(4, '0').split('').map(Number);
  return digits
    .map((d, i) => ({ numeral: PLACES[i][d], value: d * 10 ** (3 - i) }))
    .filter((p) => p.value > 0);
}

export function toRoman(n: number): Result {
  const e = validateNumber(n);
  if (e) return { error: e };
  const ps = parts(n);
  return { numeral: ps.map((p) => p.numeral).join(''), value: n, parts: ps };
}

/** Lenient value (subtractive rule applied everywhere), used only to suggest a fix. */
function looseValue(s: string): number {
  let total = 0;
  for (let i = 0; i < s.length; i++) {
    const v = VAL[s[i]], next = VAL[s[i + 1]] ?? 0;
    total += v < next ? -v : v;
  }
  return total;
}

function suggest(s: string): string {
  const v = looseValue(s);
  return v >= 1 && v <= 3999 ? ` Did you mean ${parts(v).map((p) => p.numeral).join('')}?` : '';
}

export function fromRoman(input: string): Result {
  const s = input.replace(/\s+/g, '').toUpperCase();
  if (!s) return { error: 'Enter a Roman numeral' };
  const bad = [...s].find((c) => !(c in VAL));
  if (bad) return { error: `“${bad}” is not a Roman numeral symbol; use I, V, X, L, C, D and M.` };
  if (STRICT.test(s)) {
    const value = looseValue(s);
    return { numeral: s, value, parts: parts(value) };
  }
  if (/MMMM/.test(s)) return { error: 'MMMM is too large: standard numerals stop at 3999 (MMMCMXCIX).' };
  const rep = s.match(/(I{4,}|X{4,}|C{4,})/);
  if (rep) return { error: `“${rep[0]}”: I, X and C repeat at most three times in a row; use subtraction instead (IV, XL, CD).${suggest(s)}` };
  const five = s.match(/([VLD]).*\1/);
  if (five) return { error: `${five[1]} appears more than once; V, L and D are never repeated (VV would be X).${suggest(s)}` };
  for (let i = 0; i + 1 < s.length; i++) {
    const a = s[i], b = s[i + 1];
    if (VAL[a] < VAL[b] && !['IV', 'IX', 'XL', 'XC', 'CD', 'CM'].includes(a + b)) {
      const why = 'VLD'.includes(a) ? `${a} is never subtracted` : `${a} can only be subtracted from the next two larger symbols (${a === 'I' ? 'V, X' : a === 'X' ? 'L, C' : 'D, M'})`;
      return { error: `“${a}${b}” is not allowed: ${why}.${suggest(s)}` };
    }
  }
  return { error: `Not a standard numeral: symbols must run from largest to smallest, with only IV, IX, XL, XC, CD and CM for subtraction.${suggest(s)}` };
}
