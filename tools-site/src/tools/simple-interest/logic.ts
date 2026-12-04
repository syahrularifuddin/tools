export type TimeUnit = 'years' | 'months' | 'days';
export type DayBasis = 365 | 360;

export interface Input {
  principal: number;
  /** Annual rate as a fraction (0.05 = 5 %). */
  rate: number;
  time: number;
  unit: TimeUnit;
  dayBasis: DayBasis;
}

export interface Result { years: number; interest: number; total: number; perYear: number }

export const MAX_YEARS = 1000;

export function toYears(time: number, unit: TimeUnit, basis: DayBasis): number {
  return unit === 'years' ? time : unit === 'months' ? time / 12 : time / basis;
}

export function validate(i: Input): string | null {
  if (![i.principal, i.rate, i.time].every(Number.isFinite)) return 'Fill in every field with a number.';
  if (i.principal < 0) return 'The principal cannot be negative.';
  if (i.rate < 0) return 'The rate cannot be negative.';
  if (i.time < 0) return 'The term cannot be negative.';
  if (toYears(i.time, i.unit, i.dayBasis) > MAX_YEARS) return `Keep the term under ${MAX_YEARS} years.`;
  if (!Number.isFinite(i.principal * i.rate * MAX_YEARS)) return 'That amount is too large to compute.';
  return null;
}

export function simpleInterest(i: Input): Result {
  const years = toYears(i.time, i.unit, i.dayBasis);
  const perYear = i.principal * i.rate;
  const interest = perYear * years;
  return { years, interest, total: i.principal + interest, perYear };
}
