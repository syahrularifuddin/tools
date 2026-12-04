import * as random from '../../lib/random';

export type Rng = typeof random;

/** One item per non-blank line, trimmed. Duplicates are separate entries (extra chances). */
export const parseList = (text: string): string[] => text.split(/\r?\n/).map((x) => x.trim()).filter(Boolean);

export function validatePick(items: string[], n: number): string | null {
  if (!items.length) return 'Add at least one item, one per line.';
  if (!Number.isInteger(n) || n < 1) return 'Pick at least 1, as a whole number.';
  if (n > items.length) return `There ${items.length === 1 ? 'is only 1 item' : `are only ${items.length} items`} in the list.`;
  return null;
}

/** N winners without replacement: the first N of a Fisher–Yates shuffle. */
export const pickN = (items: string[], n: number, rng: Rng = random): string[] => rng.shuffle(items).slice(0, n);

export const shuffleList = (items: string[], rng: Rng = random): string[] => rng.shuffle(items);

/** Remove one occurrence of each picked item. */
export function without(items: string[], picked: string[]): string[] {
  const left = items.slice();
  for (const p of picked) {
    const i = left.indexOf(p);
    if (i >= 0) left.splice(i, 1);
  }
  return left;
}
