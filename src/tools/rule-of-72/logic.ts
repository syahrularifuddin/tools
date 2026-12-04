export const RULES = [72, 70, 69.3] as const;
export const MAX_RATE = 10; // 1000 %
export const MAX_YEARS = 1000;

export interface Estimate { rule: number; value: number }
export interface Doubling { exact: number; estimates: Estimate[] }

/** Years to double at an annual rate (fraction), compounded yearly. */
export function yearsToDouble(rate: number): Doubling {
  return {
    exact: Math.LN2 / Math.log1p(rate),
    estimates: RULES.map((rule) => ({ rule, value: rule / (rate * 100) })),
  };
}

/** Annual rate (fraction) needed to double in `years`, compounded yearly. */
export function rateToDouble(years: number): Doubling {
  return {
    exact: Math.expm1(Math.LN2 / years),
    estimates: RULES.map((rule) => ({ rule, value: rule / years / 100 })),
  };
}

export function validateRate(rate: number): string | null {
  if (!Number.isFinite(rate)) return 'Enter the annual return as a number.';
  if (rate <= 0) return 'At 0 % or a negative rate, money never doubles.';
  if (rate > MAX_RATE) return `Keep the rate at or below ${MAX_RATE * 100} %.`;
  return null;
}

export function validateYears(years: number): string | null {
  if (!Number.isFinite(years)) return 'Enter the number of years.';
  if (years <= 0 || years > MAX_YEARS) return `Years must be between 0 and ${MAX_YEARS}.`;
  return null;
}
