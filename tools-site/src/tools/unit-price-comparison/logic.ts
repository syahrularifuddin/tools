// Normalise prices to a common unit (grams, millilitres or pieces) and rank by value.
export type Dim = 'mass' | 'volume' | 'count';
export interface Unit { id: string; label: string; dim: Dim; /** Base units (g, ml, piece) in one of these. */ f: number }

export const units: Unit[] = [
  { id: 'g', label: 'g', dim: 'mass', f: 1 },
  { id: 'kg', label: 'kg', dim: 'mass', f: 1000 },
  { id: 'oz', label: 'oz', dim: 'mass', f: 28.349523125 },
  { id: 'lb', label: 'lb', dim: 'mass', f: 453.59237 },
  { id: 'ml', label: 'ml', dim: 'volume', f: 1 },
  { id: 'l', label: 'L', dim: 'volume', f: 1000 },
  { id: 'floz', label: 'fl oz (US)', dim: 'volume', f: 29.5735295625 },
  { id: 'piece', label: 'piece', dim: 'count', f: 1 },
];
export const unitById = Object.fromEntries(units.map((u) => [u.id, u])) as Record<string, Unit>;

/** Units a price can be shown "per", by dimension. */
export const perUnits: Record<Dim, { id: string; label: string; f: number }[]> = {
  mass: [{ id: '100g', label: '100 g', f: 100 }, { id: 'kg', label: 'kg', f: 1000 }, { id: 'oz', label: 'oz', f: 28.349523125 }, { id: 'lb', label: 'lb', f: 453.59237 }],
  volume: [{ id: '100ml', label: '100 ml', f: 100 }, { id: 'l', label: 'L', f: 1000 }, { id: 'floz', label: 'fl oz', f: 29.5735295625 }],
  count: [{ id: 'piece', label: 'piece', f: 1 }],
};

export interface Item { price: number; qty: number; unit: string }
export type Row =
  | { status: 'ok'; perBase: number; rank: number; best: boolean; /** Fraction more expensive than the best (0 for the best). */ more: number }
  | { status: 'invalid' | 'other-dim' };

export interface Comparison { dim: Dim | null; rows: Row[]; bestPerBase: number; count: number }

export function itemError(it: Item): string {
  if (!Number.isFinite(it.price) || !Number.isFinite(it.qty)) return 'Enter a price and a quantity.';
  if (it.price < 0) return 'The price cannot be negative.';
  if (it.qty <= 0) return 'The quantity must be more than zero.';
  if (!unitById[it.unit]) return 'Pick a unit.';
  return '';
}

/** Compare items in the dimension of the first valid one. Equal unit prices share a rank. */
export function compare(items: Item[]): Comparison {
  const valid = items.map((it) => !itemError(it));
  const first = items.findIndex((_, k) => valid[k]);
  const dim = first < 0 ? null : unitById[items[first].unit].dim;
  const per = items.map((it, k) => (valid[k] && unitById[it.unit].dim === dim ? it.price / (it.qty * unitById[it.unit].f) : NaN));
  const sorted = per.filter(Number.isFinite).sort((a, b) => a - b);
  const best = sorted[0] ?? NaN;
  const same = (a: number, b: number) => Math.abs(a - b) <= 1e-12 * Math.max(Math.abs(a), Math.abs(b));
  const rows: Row[] = items.map((_, k) => {
    if (!valid[k]) return { status: 'invalid' };
    const p = per[k];
    if (!Number.isFinite(p)) return { status: 'other-dim' };
    const rank = 1 + sorted.findIndex((x) => x === p || same(x, p));
    const isBest = same(p, best);
    return { status: 'ok', perBase: p, rank, best: isBest, more: isBest ? 0 : best === 0 ? Infinity : p / best - 1 };
  });
  return { dim, rows, bestPerBase: best, count: sorted.length };
}
