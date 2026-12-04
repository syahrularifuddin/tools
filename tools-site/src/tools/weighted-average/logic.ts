// Weighted mean: Σ(value × weight) ÷ Σ weight.
import { clean } from '../../lib/num';
import { sum } from '../statistics-calculator/logic';

export interface Row { v: number; w: number }
export type Result = { mean: number; sumW: number; sumVW: number; shares: number[] } | { error: string };

export function weighted(rows: Row[]): Result {
  if (!rows.length) return { error: 'Add at least one row with a value and a weight.' };
  const bad = rows.findIndex((r) => !Number.isFinite(r.v) || !Number.isFinite(r.w));
  if (bad >= 0) return { error: `Row ${bad + 1}: enter a number for the value and the weight.` };
  if (rows.some((r) => r.w < 0)) return { error: 'Weights cannot be negative.' };
  const sumW = sum(rows.map((r) => r.w));
  if (sumW === 0) return { error: 'The weights add up to zero.' };
  const sumVW = sum(rows.map((r) => r.v * r.w));
  const mean = clean(sumVW / sumW);
  if (!Number.isFinite(mean)) return { error: 'The numbers are too large.' };
  return { mean, sumW: clean(sumW), sumVW: clean(sumVW), shares: rows.map((r) => clean((r.v * r.w) / sumW)) };
}
