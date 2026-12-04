// Random strings from an alphabet: generic strings, Nano ID style IDs and PINs.
import { randBelow } from '../../lib/random';

export type Rng = { randBelow: (n: number) => number };
const real: Rng = { randBelow };

const UPPER = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const LOWER = 'abcdefghijklmnopqrstuvwxyz';
const DIGITS = '0123456789';

export const CHARSETS = {
  alnum: { label: 'Letters and digits (A–Z a–z 0–9)', chars: UPPER + LOWER + DIGITS },
  nanoid: { label: 'URL-safe, Nano ID (A–Z a–z 0–9 _ -)', chars: UPPER + LOWER + DIGITS + '_-' },
  letters: { label: 'Letters (A–Z a–z)', chars: UPPER + LOWER },
  lower: { label: 'Lowercase and digits (a–z 0–9)', chars: LOWER + DIGITS },
  upper: { label: 'Uppercase and digits (A–Z 0–9)', chars: UPPER + DIGITS },
  hex: { label: 'Hex (0–9 a–f)', chars: '0123456789abcdef' },
  digits: { label: 'Digits (0–9)', chars: DIGITS },
  custom: { label: 'Custom alphabet', chars: '' },
} as const;
export type Charset = keyof typeof CHARSETS;

/** Characters as a reader sees them (an emoji with a skin tone is one), code points where Intl.Segmenter is missing. */
const graphemes = (s: string): string[] =>
  typeof Intl.Segmenter === 'function' ? Array.from(new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(s), (x) => x.segment) : [...s];

/** The distinct characters to draw from. */
export function alphabet(charset: Charset, custom = ''): string[] {
  return [...new Set(charset === 'custom' ? graphemes(custom) : CHARSETS[charset].chars)];
}

export interface Opts { chars: string[]; length: number; count: number; avoidEasy?: boolean }

export const MAX_LENGTH = 1024;
export const MAX_COUNT = 500;

export function validate(o: Opts, pin = false): string | null {
  if (o.chars.length < 2) return 'The alphabet needs at least 2 different characters.';
  const max = pin ? 12 : MAX_LENGTH, min = pin ? 3 : 1;
  if (!Number.isInteger(o.length) || o.length < min || o.length > max) return `Length must be a whole number from ${min} to ${max}.`;
  if (!Number.isInteger(o.count) || o.count < 1 || o.count > MAX_COUNT) return `How many must be from 1 to ${MAX_COUNT}.`;
  return null;
}

/** All one digit, a straight run up or down (1234, 9876), or a repeated half (1212, 123123). */
export function isEasyPin(pin: string): boolean {
  const d = [...pin].map(Number);
  const steps = d.slice(1).map((x, i) => x - d[i]);
  if (steps.every((s) => s === 0) || steps.every((s) => s === 1) || steps.every((s) => s === -1)) return true;
  const h = pin.length / 2;
  return pin.length % 2 === 0 && pin.slice(0, h) === pin.slice(h);
}

/** How many PINs of this length isEasyPin() rejects (no overlaps between the groups for length ≥ 3). */
export function easyPinCount(length: number): number {
  const straights = length <= 10 ? 2 * (11 - length) : 0;
  const halves = length % 2 === 0 ? 10 ** (length / 2) - 10 : 0; // minus the all-same ones
  return 10 + straights + halves;
}

export function generate(o: Opts, rng: Rng = real): string[] {
  const one = () => { let s = ''; for (let i = 0; i < o.length; i++) s += o.chars[rng.randBelow(o.chars.length)]; return s; };
  return Array.from({ length: o.count }, () => {
    for (;;) { const s = one(); if (!o.avoidEasy || !isEasyPin(s)) return s; } // rejection keeps the rest uniform
  });
}

/** log2 of the number of possible results. */
export function entropyBits(size: number, length: number, pinAvoidEasy = false): number {
  if (pinAvoidEasy) return Math.log2(10 ** length - easyPinCount(length));
  return length * Math.log2(size);
}

/** log10 of how many IDs you can make before the chance of any repeat reaches p (birthday bound). */
export function log10IdsForCollision(bits: number, p = 0.01): number {
  // n ≈ sqrt(2 · N · ln(1 / (1 − p))), N = 2^bits
  return ((1 + bits + Math.log2(Math.log(1 / (1 - p)))) / 2) * Math.LOG10E * Math.LN2;
}

const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
/** A huge number given by its log10, as "3.4 × 10¹⁸" (or plain digits below a million). */
export function fromLog10(l: number, small: (n: number) => string = String): string {
  if (!Number.isFinite(l)) return '—';
  if (l < 6) return small(Math.round(10 ** l));
  let e = Math.floor(l), m = Math.round(10 ** (l - e) * 10) / 10;
  if (m >= 10) { m = 1; e++; }
  return `${m} × 10${[...String(e)].map((c) => SUP[Number(c)]).join('')}`;
}
