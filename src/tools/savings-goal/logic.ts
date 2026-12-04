export const MAX_MONTHS = 1200; // 100 years

export interface Common {
  target: number;
  start: number;
  /** Annual return as a fraction, compounded monthly at r/12. */
  rate: number;
}

export interface TimeResult {
  /** Months until the balance first reaches the target, or null if not within MAX_MONTHS. */
  months: number | null;
  reason?: 'never' | 'too-long';
  balance: number;
  deposits: number;
  interest: number;
}

export interface DepositResult { deposit: number; deposits: number; interest: number; balance: number }

export function validateCommon(c: Common): string | null {
  if (![c.target, c.start, c.rate].every(Number.isFinite)) return 'Fill in every field with a number.';
  if (c.target <= 0) return 'The goal must be above zero.';
  if (c.start < 0) return 'The starting balance cannot be negative.';
  if (c.rate < 0 || c.rate > 1) return 'Use an annual return between 0 and 100 %.';
  if (!Number.isFinite(c.target * (1 + c.rate / 12) ** MAX_MONTHS)) return 'That goal is too large to compute.';
  return null;
}

export function validateDeposit(d: number): string | null {
  if (!Number.isFinite(d)) return 'Enter the monthly deposit as a number.';
  if (d < 0) return 'The monthly deposit cannot be negative.';
  return null;
}

export function validateMonths(n: number): string | null {
  if (!Number.isFinite(n)) return 'Enter the number of months.';
  if (!Number.isInteger(n) || n < 1 || n > MAX_MONTHS) return `Use a whole number of months from 1 to ${MAX_MONTHS}.`;
  return null;
}

/** Month-by-month: interest on the balance, then the deposit at the end of the month. */
export function timeToGoal(c: Common, deposit: number): TimeResult {
  const g = c.rate / 12;
  let balance = c.start;
  let m = 0;
  // Tiny tolerance so a target that is hit exactly (e.g. 10 × 100 = 1000) is not missed by float drift.
  while (balance < c.target * (1 - 1e-12) && m < MAX_MONTHS) {
    balance = balance * (1 + g) + deposit;
    m++;
  }
  const deposits = deposit * m;
  const interest = balance - c.start - deposits;
  if (balance >= c.target * (1 - 1e-12)) return { months: m, balance, deposits, interest };
  const never = deposit === 0 && (g === 0 || c.start === 0);
  return { months: null, reason: never ? 'never' : 'too-long', balance, deposits, interest };
}

/** Level end-of-month deposit that reaches the target in exactly `months`. */
export function depositNeeded(c: Common, months: number): DepositResult {
  const g = c.rate / 12;
  const growth = Math.expm1(months * Math.log1p(g)); // (1+g)^n − 1, accurate for small g
  const grownStart = c.start * (1 + growth);
  if (grownStart >= c.target) return { deposit: 0, deposits: 0, interest: grownStart - c.start, balance: grownStart };
  const deposit = g === 0 ? (c.target - c.start) / months : (c.target - grownStart) * g / growth;
  const deposits = deposit * months;
  return { deposit, deposits, interest: c.target - c.start - deposits, balance: c.target };
}

/** "2 years 3 months", "1 year", "5 months". */
export function duration(months: number): string {
  const y = Math.floor(months / 12), m = months % 12;
  const part = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;
  if (y === 0) return part(m, 'month');
  return m === 0 ? part(y, 'year') : `${part(y, 'year')} ${part(m, 'month')}`;
}
