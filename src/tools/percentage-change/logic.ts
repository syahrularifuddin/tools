// Percentage change between an old and a new value, and the reverse (original from final and %).
import { clean } from '../../lib/num';
import { percent } from '../percentage-calculator/logic';

export type Change = { pct: number; diff: number } | { error: string };

export function change(oldV: number, newV: number): Change {
  const r = percent('change', oldV, newV);
  return 'error' in r ? r : { pct: r.value, diff: clean(newV - oldV) };
}

/** The value before a change of `pct` % that ended at `finalV`: finalV ÷ (1 + pct/100). */
export function original(finalV: number, pct: number): { value: number } | { error: string } {
  if (!Number.isFinite(finalV) || !Number.isFinite(pct)) return { error: 'Enter both numbers.' };
  if (pct === -100) return { error: 'After a −100% change everything is 0, so the original cannot be recovered.' };
  const v = clean(finalV / (1 + pct / 100));
  return Number.isFinite(v) ? { value: v } : { error: 'The result is too large.' };
}
