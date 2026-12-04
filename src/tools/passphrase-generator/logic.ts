// Passphrases: words drawn uniformly from our own list (words.ts, loaded lazily).
import { randBelow } from '../../lib/random';

export type Rng = { randBelow: (n: number) => number };

export const SEPARATORS = { hyphen: '-', space: ' ', dot: '.', underscore: '_', comma: ',' } as const;
export type Separator = keyof typeof SEPARATORS;

export interface PpOpts { words: number; separator: Separator; capitalize: boolean; digit: boolean }

export const parseWords = (text: string): string[] => text.split(/\s+/).filter(Boolean);

export function validate(o: PpOpts): string | null {
  if (!Number.isInteger(o.words) || o.words < 3 || o.words > 20) return 'Words must be a whole number from 3 to 20.';
  return null;
}

export function generatePassphrase(list: readonly string[], o: PpOpts, rng: Rng = { randBelow }): string {
  const words = Array.from({ length: o.words }, () => list[rng.randBelow(list.length)])
    .map((w) => (o.capitalize ? w[0].toUpperCase() + w.slice(1) : w));
  if (o.digit) words[rng.randBelow(words.length)] += String(rng.randBelow(10));
  return words.join(SEPARATORS[o.separator]);
}

/** Bits: each word log2(list size); a digit adds log2(10 × number of places it can go). */
export function entropyBits(listSize: number, o: PpOpts): number {
  return o.words * Math.log2(listSize) + (o.digit ? Math.log2(10 * o.words) : 0);
}
