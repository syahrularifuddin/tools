// Marketing ratios that all have the shape  result = a ÷ b × k , solved for any one of the three.

export type Metric = 'roas' | 'cpc' | 'cpm' | 'ctr' | 'conversion';
export type Solve = 'r' | 'a' | 'b';
export type Kind = 'money' | 'count' | 'ratio' | 'percent';

export interface Field { label: string; kind: Kind }
export interface MetricDef { a: Field; b: Field; r: Field; k: number;
  /** Names of the three "work out" choices (r, a, b); distinct from the input labels. */
  solveFor: [string, string, string]; formula: string; defaults: { a: string; b: string; r: string } }

export const metrics: Record<Metric, MetricDef> = {
  roas: { solveFor: ['ROAS', 'Revenue needed', 'Spend allowed'], a: { label: 'Revenue from ads', kind: 'money' }, b: { label: 'Ad spend', kind: 'money' }, r: { label: 'ROAS', kind: 'ratio' }, k: 1,
    formula: 'ROAS = revenue from ads ÷ ad spend', defaults: { a: '25000000', b: '5000000', r: '5' } },
  cpc: { solveFor: ['CPC', 'Budget', 'Clicks bought'], a: { label: 'Ad spend', kind: 'money' }, b: { label: 'Clicks', kind: 'count' }, r: { label: 'Cost per click', kind: 'money' }, k: 1,
    formula: 'CPC = ad spend ÷ clicks', defaults: { a: '2000000', b: '1250', r: '1600' } },
  cpm: { solveFor: ['CPM', 'Budget', 'Impressions bought'], a: { label: 'Ad spend', kind: 'money' }, b: { label: 'Impressions', kind: 'count' }, r: { label: 'CPM (cost per 1,000 impressions)', kind: 'money' }, k: 1000,
    formula: 'CPM = ad spend ÷ impressions × 1,000', defaults: { a: '3000000', b: '400000', r: '7500' } },
  ctr: { solveFor: ['CTR', 'Expected clicks', 'Impressions needed'], a: { label: 'Clicks', kind: 'count' }, b: { label: 'Impressions', kind: 'count' }, r: { label: 'Click-through rate', kind: 'percent' }, k: 100,
    formula: 'CTR = clicks ÷ impressions × 100%', defaults: { a: '1250', b: '50000', r: '2.5' } },
  conversion: { solveFor: ['Rate', 'Expected conversions', 'Visitors needed'], a: { label: 'Conversions', kind: 'count' }, b: { label: 'Visitors', kind: 'count' }, r: { label: 'Conversion rate', kind: 'percent' }, k: 100,
    formula: 'Conversion rate = conversions ÷ visitors × 100%', defaults: { a: '48', b: '3200', r: '1.5' } },
};

const MAX = 1e15;

/** Solve for the missing value. Returns the three values, or an error message (never NaN or Infinity). */
export function solve(m: MetricDef, which: Solve, a: number, b: number, r: number): { a: number; b: number; r: number } | { error: string } {
  const given: [number, Field][] = which === 'r' ? [[a, m.a], [b, m.b]] : which === 'a' ? [[b, m.b], [r, m.r]] : [[a, m.a], [r, m.r]];
  for (const [v, f] of given) {
    if (!Number.isFinite(v)) return { error: `Enter the ${lower(f.label)}.` };
    if (v < 0 || v > MAX) return { error: `The ${lower(f.label)} must be 0 or more.` };
  }
  const pct = m.r.kind === 'percent';
  if (which === 'r') {
    if (b === 0) return { error: `The ${lower(m.b.label)} must be above zero (dividing by zero has no answer).` };
    if (pct && a > b) return { error: `${m.a.label} can’t be more than ${lower(m.b.label)}.` };
    return { a, b, r: (a / b) * m.k };
  }
  if (pct && r > 100) return { error: `The ${lower(m.r.label)} can’t be more than 100%.` };
  if (which === 'a') return { a: (r * b) / m.k, b, r };
  if (r === 0) return { error: `The ${lower(m.r.label)} must be above zero to work out the ${lower(m.b.label)}.` };
  return { a, b: (a * m.k) / r, r };
}

const lower = (s: string) => (/^[A-Z]{2,}/.test(s) ? s : s[0].toLowerCase() + s.slice(1));

/** ROAS extras from a profit margin (fraction): break-even ROAS = 1 ÷ margin; profit = revenue × margin − spend. */
export function roasExtras(revenue: number, spend: number, margin: number): { breakEven: number | null; profit: number } {
  return { breakEven: margin > 0 ? 1 / margin : null, profit: revenue * margin - spend };
}
