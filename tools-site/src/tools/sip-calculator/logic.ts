export interface Input {
  monthly: number;
  /** Expected annual return as a fraction (0.12 = 12 %), compounded monthly at r/12. */
  rate: number;
  years: number;
  /** Yearly increase of the monthly amount as a fraction (0.1 = 10 %). */
  stepUp: number;
}

export interface YearRow { year: number; monthly: number; invested: number; totalInvested: number; value: number }
export interface Result { value: number; invested: number; returns: number; rows: YearRow[] }

export const MAX_YEARS = 50;

export function validate(i: Input): string | null {
  if (![i.monthly, i.rate, i.years, i.stepUp].every(Number.isFinite)) return 'Fill in every field with a number.';
  if (i.monthly < 0) return 'The monthly investment cannot be negative.';
  if (i.rate <= -1) return 'The return must be above −100 %.';
  if (i.stepUp < 0 || i.stepUp > 1) return 'The step-up must be between 0 and 100 %.';
  if (Math.round(i.years * 12) < 1 || i.years > MAX_YEARS) return `Years must be between 1 month and ${MAX_YEARS} years.`;
  if (!Number.isFinite(sip(i).value)) return 'That amount is too large to compute.';
  return null;
}

/** Month-by-month simulation: invest at the start of each month, then grow by r/12. */
export function sip(i: Input): Result {
  const g = i.rate / 12;
  const months = Math.round(i.years * 12);
  let value = 0, invested = 0, yInvested = 0, amount = i.monthly;
  const rows: YearRow[] = [];
  for (let m = 1; m <= months; m++) {
    value = (value + amount) * (1 + g);
    invested += amount;
    yInvested += amount;
    if (m % 12 === 0 || m === months) {
      rows.push({ year: Math.ceil(m / 12), monthly: amount, invested: yInvested, totalInvested: invested, value });
      yInvested = 0;
      if (m % 12 === 0) amount *= 1 + i.stepUp;
    }
  }
  return { value, invested, returns: value - invested, rows };
}
