import * as random from '../../lib/random';

export type Rng = typeof random;
export interface DiceTerm { sign: 1 | -1; count: number; sides: number }
export interface Dice { terms: DiceTerm[]; mod: number }
export interface Roll { terms: (DiceTerm & { rolls: number[] })[]; mod: number; total: number }

export const MAX_DICE = 100;
export const MAX_SIDES = 1000;
export const standardDice = [4, 6, 8, 10, 12, 20, 100];

/** Parse notation like "3d6+2", "d20", "2d8 + 1d4 - 1", "d%". */
export function parseDice(text: string): Dice | { error: string } {
  const src = text.toLowerCase().replace(/\s+/g, '').replace(/[−–]/g, '-').replace(/d%/g, 'd100');
  if (!src) return { error: 'Enter dice like 2d6 or 3d6+2.' };
  if (!/^[+-]?(\d*d\d+|\d+)([+-](\d*d\d+|\d+))*$/.test(src)) return { error: 'Use dice notation like 2d6, d20 or 3d6+2.' };
  const terms: DiceTerm[] = [];
  let mod = 0;
  for (const m of src.matchAll(/([+-]?)(?:(\d*)d(\d+)|(\d+))/g)) {
    const sign = m[1] === '-' ? -1 : 1;
    if (m[4] !== undefined) { mod += sign * Number(m[4]); continue; }
    const count = m[2] === '' ? 1 : Number(m[2]), sides = Number(m[3]);
    if (count < 1) return { error: 'Roll at least one die.' };
    if (sides < 2 || sides > MAX_SIDES) return { error: `Dice need 2 to ${MAX_SIDES} sides.` };
    terms.push({ sign, count, sides });
  }
  if (!terms.length) return { error: 'Add at least one die, like 1d6.' };
  if (terms.reduce((a, t) => a + t.count, 0) > MAX_DICE) return { error: `Roll at most ${MAX_DICE} dice at once.` };
  if (Math.abs(mod) > 1e6) return { error: 'The modifier is too large.' };
  return { terms, mod };
}

export function stats(d: Dice) {
  let min = d.mod, max = d.mod, mean = d.mod;
  for (const t of d.terms) {
    const lo = t.count, hi = t.count * t.sides;
    if (t.sign > 0) { min += lo; max += hi; } else { min -= hi; max -= lo; }
    mean += (t.sign * t.count * (t.sides + 1)) / 2;
  }
  return { min, max, mean };
}

/** Canonical notation: "3d6+2". */
export function notation(d: Dice): string {
  const parts = d.terms.map((t, i) => `${t.sign < 0 ? '-' : i ? '+' : ''}${t.count}d${t.sides}`);
  if (d.mod) parts.push(`${d.mod < 0 ? '-' : '+'}${Math.abs(d.mod)}`);
  return parts.join('');
}

export function roll(d: Dice, rng: Rng = random): Roll {
  const terms = d.terms.map((t) => ({ ...t, rolls: Array.from({ length: t.count }, () => 1 + rng.randBelow(t.sides)) }));
  const total = terms.reduce((a, t) => a + t.sign * t.rolls.reduce((x, y) => x + y, 0), d.mod);
  return { terms, mod: d.mod, total };
}

export const MAX_COINS = 1000;

/** true = heads. */
export const flip = (n: number, rng: Rng = random): boolean[] => Array.from({ length: n }, () => rng.randBelow(2) === 1);
