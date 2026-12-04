// Integer base conversion (bases 2–36) on BigInt, so size is limited only by the input cap.

export const MAX_DIGITS = 10000;
const PREFIX: Record<string, number> = { '0x': 16, '0b': 2, '0o': 8 };

export type Parsed = { value: bigint } | { error: string } | { empty: true };

/**
 * Parse an integer written in `base`. Accepts a leading +/-, the prefix that matches the
 * base (0x for 16, 0b for 2, 0o for 8), and spaces/underscores as digit separators.
 */
export function parseBase(input: string, base: number): Parsed {
  if (!Number.isInteger(base) || base < 2 || base > 36) return { error: 'Base must be a whole number from 2 to 36' };
  let s = input.replace(/[\s_]/g, '').replace(/^[−–]/, '-');
  if (s === '') return { empty: true };
  let neg = false;
  if (s[0] === '-' || s[0] === '+') { neg = s[0] === '-'; s = s.slice(1); }
  const p = s.slice(0, 2).toLowerCase();
  if (PREFIX[p] === base) s = s.slice(2);
  if (s === '') return { error: 'Enter some digits' };
  if (s.length > MAX_DIGITS) return { error: `Up to ${MAX_DIGITS.toLocaleString('en-US')} digits` };
  for (const ch of s) {
    const d = digitValue(ch);
    if (d < 0 || d >= base) {
      return { error: `“${ch}” is not a base-${base} digit (use ${digitRange(base)})` };
    }
  }
  let v: bigint;
  if (base === 10) v = BigInt(s);
  else if (base === 16) v = BigInt('0x' + s);
  else if (base === 8) v = BigInt('0o' + s);
  else if (base === 2) v = BigInt('0b' + s);
  else {
    // Chunked Horner: fold up to 10 digits into a Number first to keep BigInt ops few.
    v = 0n;
    const B = BigInt(base);
    for (let i = 0; i < s.length; i += 10) {
      const chunk = s.slice(i, i + 10);
      v = v * B ** BigInt(chunk.length) + BigInt(parseInt(chunk, base));
    }
  }
  return { value: neg ? -v : v };
}

function digitValue(ch: string): number {
  const c = ch.toLowerCase().charCodeAt(0);
  if (c >= 48 && c <= 57) return c - 48;
  if (c >= 97 && c <= 122) return c - 87;
  return -1;
}

export function digitRange(base: number): string {
  if (base <= 10) return `0–${base - 1}`;
  return `0–9 and A–${String.fromCharCode(64 + base - 10)}`;
}

/** Digits of v in base, upper-case letters. */
export function toBase(v: bigint, base: number): string {
  return v.toString(base).toUpperCase();
}

/** Insert a space every `n` digits from the right (sign kept in front). */
export function group(digits: string, n: number): string {
  const neg = digits.startsWith('-');
  const d = neg ? digits.slice(1) : digits;
  const out = d.replace(new RegExp(`\\B(?=(.{${n}})+$)`, 'g'), ' ');
  return neg ? '-' + out : out;
}

/** Bits needed for |v| (0 needs 1 bit). */
export function bitLength(v: bigint): number {
  const a = v < 0n ? -v : v;
  return a === 0n ? 1 : a.toString(2).length;
}
