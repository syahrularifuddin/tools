export type Compounding = 'yearly' | 'semiannual' | 'quarterly' | 'monthly' | 'daily' | 'continuous';
export type ContribFreq = 'monthly' | 'quarterly' | 'yearly';

export const compoundingPerYear: Record<Exclude<Compounding, 'continuous'>, number> = {
  yearly: 1, semiannual: 2, quarterly: 4, monthly: 12, daily: 365,
};
export const contribPerYear: Record<ContribFreq, number> = { monthly: 12, quarterly: 4, yearly: 1 };

export interface Input {
  principal: number;
  /** Annual nominal rate as a fraction (0.05 = 5 %). */
  rate: number;
  years: number;
  compounding: Compounding;
  contribution: number;
  contribFreq: ContribFreq;
  /** Contributions at the start of each period (annuity due) instead of the end. */
  atStart: boolean;
}

export interface YearRow { year: number; deposits: number; interest: number; totalDeposits: number; totalInterest: number; balance: number }
export interface Result { balance: number; totalDeposits: number; totalInterest: number; rows: YearRow[]; effectiveRate: number }

export const MAX_YEARS = 100;

/** Growth factor per contribution period. */
export function periodRate(rate: number, compounding: Compounding, m: number): number {
  if (compounding === 'continuous') return Math.expm1(rate / m);
  const n = compoundingPerYear[compounding];
  return Math.pow(1 + rate / n, n / m) - 1;
}

/** Effective annual rate (APY). */
export function effectiveAnnual(rate: number, compounding: Compounding): number {
  return periodRate(rate, compounding, 1);
}

export function validate(i: Input): string | null {
  if (![i.principal, i.rate, i.years, i.contribution].every(Number.isFinite)) return 'Fill in every field with a number.';
  if (i.principal < 0 || i.contribution < 0) return 'Amounts cannot be negative.';
  if (i.rate <= -1) return 'The rate must be above −100 %.';
  if (i.years <= 0 || i.years > MAX_YEARS) return `Years must be between 0 and ${MAX_YEARS}.`;
  return null;
}

export function compound(i: Input): Result {
  const m = contribPerYear[i.contribFreq];
  const g = periodRate(i.rate, i.compounding, m);
  // Whole contribution periods, then plain growth for any part period left (0.5 years yearly = 1.1^0.5).
  const exact = i.years * m;
  const periods = Math.floor(exact + 1e-9);
  const part = exact - periods > 1e-9 ? exact - periods : 0;
  let balance = i.principal;
  let totalDeposits = i.principal;
  const rows: YearRow[] = [];
  let yDeposits = 0, yInterest = 0;
  for (let p = 1; p <= periods; p++) {
    if (i.atStart) { balance += i.contribution; yDeposits += i.contribution; }
    const interest = balance * g;
    balance += interest;
    yInterest += interest;
    if (!i.atStart) { balance += i.contribution; yDeposits += i.contribution; }
    if (p % m === 0 || (p === periods && !part)) close(Math.ceil(p / m));
  }
  if (part) {
    const interest = balance * Math.expm1(part * Math.log1p(g));
    balance += interest;
    yInterest += interest;
    close(Math.ceil(i.years - 1e-9));
  }
  function close(year: number) {
    totalDeposits += yDeposits;
    rows.push({ year, deposits: yDeposits, interest: yInterest, totalDeposits, totalInterest: balance - totalDeposits, balance });
    yDeposits = 0; yInterest = 0;
  }
  return { balance, totalDeposits, totalInterest: balance - totalDeposits, rows, effectiveRate: effectiveAnnual(i.rate, i.compounding) };
}
