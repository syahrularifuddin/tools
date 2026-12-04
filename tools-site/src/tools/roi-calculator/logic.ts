export interface Input {
  invested: number;
  /** Total amount received back (gain = returned − invested). */
  returned: number;
  /** Holding period in years, or null when not given. */
  years: number | null;
}

export interface Result {
  roi: number;
  gain: number;
  /** null when no holding period is given or the loss exceeds the amount invested. */
  annualised: number | null;
}

export const MAX_YEARS = 1000;

export function validate(i: Input): string | null {
  if (![i.invested, i.returned].every(Number.isFinite)) return 'Fill in the amounts with numbers.';
  if (i.invested <= 0) return 'The amount invested must be above zero.';
  if (!Number.isFinite(i.returned / i.invested)) return 'Those values are too far apart to compute.';
  if (i.years !== null && (!Number.isFinite(i.years) || i.years <= 0 || i.years > MAX_YEARS)) {
    return `The holding period must be between 0 and ${MAX_YEARS} years, or left empty.`;
  }
  return null;
}

export function roi(i: Input): Result {
  const gain = i.returned - i.invested;
  const r = gain / i.invested;
  let annualised: number | null = null;
  if (i.years !== null && i.returned >= 0) {
    annualised = i.returned === 0 ? -1 : Math.expm1(Math.log1p(r) / i.years);
    if (!Number.isFinite(annualised)) annualised = null;
  }
  return { roi: r, gain, annualised };
}
