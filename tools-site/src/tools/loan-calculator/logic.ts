// Loan maths for loan-calculator and its presets (emi-calculator, mortgage-calculator).
// The schedule runs in integer minor units so every row and the totals add up exactly.
import { toMinor, fromMinor } from '../../lib/money';

export type Freq = 'monthly' | 'biweekly' | 'weekly';
export const perYear: Record<Freq, number> = { monthly: 12, biweekly: 26, weekly: 52 };

export const MAX_YEARS = 50;
export const MAX_AMOUNT = 1e12;

export interface LoanInput {
  amount: number;
  /** Annual nominal rate as a fraction (0.06 = 6 %). */
  rate: number;
  /** Term in months (may be fractional; converted to whole payment periods). */
  months: number;
  freq: Freq;
  /** Extra principal paid with every regular payment. */
  extra: number;
  /** Currency minor-unit digits (IDR 0, USD 2). */
  digits: number;
}

/** One payment. Money in major units, already rounded to the currency's minor unit. */
export interface Row { n: number; payment: number; principal: number; interest: number; balance: number }
export interface YearRow { year: number; payment: number; principal: number; interest: number; balance: number }

export interface LoanResult {
  /** Regular scheduled payment (without extra). */
  payment: number;
  /** Periods in the contract term. */
  scheduled: number;
  /** Periods actually paid (fewer with extra payments). */
  periods: number;
  lastPayment: number;
  totalPaid: number;
  totalInterest: number;
  rows: Row[];
  years: YearRow[];
  perYear: number;
}

export function periodsFor(months: number, freq: Freq): number {
  return Math.max(1, Math.round((months / 12) * perYear[freq]));
}

/** Annuity payment P·r / (1 − (1 + r)^−n); P / n when r = 0. */
export function annuity(principal: number, r: number, n: number): number {
  if (r === 0) return principal / n;
  // 1 − (1 + r)^−n written with expm1/log1p so tiny rates keep their precision.
  return (principal * r) / -Math.expm1(-n * Math.log1p(r));
}

export function validate(i: LoanInput): string | null {
  if (![i.amount, i.rate, i.months, i.extra].every(Number.isFinite)) return 'Fill in every field with a number.';
  if (i.amount <= 0) return 'The loan amount must be more than zero.';
  if (i.amount > MAX_AMOUNT) return 'That loan amount is too large.';
  if (toMinor(i.amount, i.digits) < 1) return 'The loan amount is too small for this currency.';
  if (i.rate < 0 || i.rate > 1) return 'The interest rate must be between 0 and 100 %.';
  if (i.months <= 0 || i.months > MAX_YEARS * 12) return `The term must be between 1 month and ${MAX_YEARS} years.`;
  if (i.extra < 0) return 'The extra payment cannot be negative.';
  if (i.extra > MAX_AMOUNT) return 'That extra payment is too large.';
  return null;
}

export function amortize(i: LoanInput): LoanResult {
  const ppy = perYear[i.freq];
  const n = periodsFor(i.months, i.freq);
  const r = i.rate / ppy;
  const d = i.digits;
  const pay = toMinor(annuity(i.amount, r, n), d);
  const extra = toMinor(i.extra, d);
  const m = (x: number) => fromMinor(x, d);

  let bal = toMinor(i.amount, d);
  let paid = 0, interestSum = 0;
  const rows: Row[] = [];
  const years: YearRow[] = [];
  let y: YearRow | null = null;
  for (let k = 1; k <= n && bal > 0; k++) {
    const interest = Math.round(bal * r);
    // Never below zero (only possible for absurdly small loans); the last row settles the rest.
    let principal = Math.max(0, pay + extra - interest);
    if (k === n || principal >= bal) principal = bal;
    bal -= principal;
    const payment = principal + interest;
    paid += payment;
    interestSum += interest;
    rows.push({ n: k, payment: m(payment), principal: m(principal), interest: m(interest), balance: m(bal) });
    const yr = Math.ceil(k / ppy);
    if (!y || y.year !== yr) { y = { year: yr, payment: 0, principal: 0, interest: 0, balance: 0 }; years.push(y); }
    // Accumulate in minor units; converted after the loop.
    y.payment += payment; y.principal += principal; y.interest += interest; y.balance = bal;
  }
  for (const x of years) { x.payment = m(x.payment); x.principal = m(x.principal); x.interest = m(x.interest); x.balance = m(x.balance); }
  return {
    payment: m(pay), scheduled: n, periods: rows.length, lastPayment: rows.at(-1)?.payment ?? 0,
    totalPaid: m(paid), totalInterest: m(interestSum), rows, years, perYear: ppy,
  };
}

/** Date of payment k, where payment 1 falls one period after `start` (YYYY-MM-DD, treated as UTC). */
export function paymentDate(start: string, freq: Freq, k: number): string {
  const [y, mo, d] = start.split('-').map(Number);
  if (freq === 'monthly') {
    const first = new Date(Date.UTC(y, mo - 1 + k, 1));
    const last = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
    first.setUTCDate(Math.min(d, last)); // 31 Jan + 1 month = 28/29 Feb
    return first.toISOString().slice(0, 10);
  }
  return new Date(Date.UTC(y, mo - 1, d + k * (freq === 'weekly' ? 7 : 14))).toISOString().slice(0, 10);
}

export const isIsoDate = (s: string): boolean => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s));

// ---- Mortgage ---------------------------------------------------------------------------

export interface MortgageInput {
  price: number;
  /** Down payment: a fraction of the price when downIsPct, else an amount. */
  down: number;
  downIsPct: boolean;
  rate: number;
  months: number;
  taxYear: number;
  insuranceYear: number;
  /** PMI as a yearly fraction of the original loan, charged while the balance is above 80 % of the price. */
  pmiRate: number;
  hoaMonth: number;
  extra: number;
  digits: number;
}

export interface MortgageResult extends LoanResult {
  downAmount: number;
  loan: number;
  /** Loan-to-value at the start. */
  ltv: number;
  tax: number;
  insurance: number;
  pmi: number;
  hoa: number;
  /** First month: principal & interest + tax + insurance + PMI + HOA. */
  monthlyTotal: number;
  pmiMonths: number;
  totalPmi: number;
  /** Everything paid over the life of the loan, down payment excluded. */
  totalCost: number;
}

export function mortgageLoan(i: Pick<MortgageInput, 'price' | 'down' | 'downIsPct' | 'digits'>): { downAmount: number; loan: number } {
  const downM = toMinor(i.downIsPct ? i.price * i.down : i.down, i.digits);
  const priceM = toMinor(i.price, i.digits);
  return { downAmount: fromMinor(downM, i.digits), loan: fromMinor(priceM - downM, i.digits) };
}

export function validateMortgage(i: MortgageInput): string | null {
  const nums = [i.price, i.down, i.rate, i.months, i.taxYear, i.insuranceYear, i.pmiRate, i.hoaMonth, i.extra];
  if (!nums.every(Number.isFinite)) return 'Fill in every field with a number.';
  if (i.price <= 0 || i.price > MAX_AMOUNT) return 'Enter a home price above zero.';
  if (i.down < 0 || (i.downIsPct ? i.down > 1 : i.down > i.price)) return 'The down payment must be between zero and the home price.';
  if ([i.taxYear, i.insuranceYear, i.pmiRate, i.hoaMonth].some((x) => x < 0)) return 'Costs cannot be negative.';
  if ([i.taxYear, i.insuranceYear, i.hoaMonth].some((x) => x > MAX_AMOUNT) || i.pmiRate > 0.2) return 'One of the costs is too large.';
  const { loan } = mortgageLoan(i);
  if (loan <= 0) return 'The down payment covers the whole price: there is nothing to borrow.';
  return validate({ amount: loan, rate: i.rate, months: i.months, freq: 'monthly', extra: i.extra, digits: i.digits });
}

export function mortgage(i: MortgageInput): MortgageResult {
  const d = i.digits;
  const { downAmount, loan } = mortgageLoan(i);
  const res = amortize({ amount: loan, rate: i.rate, months: i.months, freq: 'monthly', extra: i.extra, digits: d });
  const tax = toMinor(i.taxYear / 12, d);
  const insurance = toMinor(i.insuranceYear / 12, d);
  const hoa = toMinor(i.hoaMonth, d);
  const pmiM = toMinor((loan * i.pmiRate) / 12, d);
  const cap = toMinor(i.price * 0.8, d);
  // PMI for month k is due while the balance owed at the start of that month exceeds 80 % of the price.
  let pmiMonths = 0;
  let before = toMinor(loan, d);
  if (pmiM > 0) {
    for (const row of res.rows) {
      if (before <= cap) break;
      pmiMonths++;
      before = toMinor(row.balance, d);
    }
  }
  const months = res.periods;
  const escrow = (tax + insurance + hoa) * months + pmiM * pmiMonths;
  const pmiNow = pmiMonths > 0 ? pmiM : 0;
  return {
    ...res,
    downAmount, loan, ltv: loan / i.price,
    tax: fromMinor(tax, d), insurance: fromMinor(insurance, d), pmi: fromMinor(pmiNow, d), hoa: fromMinor(hoa, d),
    monthlyTotal: fromMinor(toMinor(res.payment, d) + toMinor(i.extra, d) + tax + insurance + pmiNow + hoa, d),
    pmiMonths, totalPmi: fromMinor(pmiM * pmiMonths, d),
    totalCost: fromMinor(toMinor(res.totalPaid, d) + escrow, d),
  };
}
