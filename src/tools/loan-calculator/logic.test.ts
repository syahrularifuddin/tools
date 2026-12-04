import { describe, expect, it } from 'vitest';
import { amortize, annuity, mortgage, paymentDate, periodsFor, validate, validateMortgage, type LoanInput, type MortgageInput } from './logic';

const base: LoanInput = { amount: 200000, rate: 0.05, months: 360, freq: 'monthly', extra: 0, digits: 2 };
const sum = (xs: number[]) => xs.reduce((a, b) => a + Math.round(b * 100), 0) / 100;

describe('loan amortization', () => {
  it('textbook: 200,000 at 5 % for 30 years = 1,073.64 a month', () => {
    const r = amortize(base);
    expect(r.payment).toBe(1073.64);
    expect(r.rows).toHaveLength(360);
    expect(r.periods).toBe(360);
  });

  it('matches the closed form with a second method (balance recursion)', () => {
    // Independent: payment that leaves zero balance after n periods, found by bisection.
    const P = 100_000_000, r = 0.06 / 12, n = 360;
    let lo = 0, hi = P;
    for (let k = 0; k < 200; k++) {
      const mid = (lo + hi) / 2;
      let b = P;
      for (let j = 0; j < n; j++) b = b * (1 + r) - mid;
      if (b > 0) lo = mid; else hi = mid;
    }
    expect(annuity(P, r, n)).toBeCloseTo(lo, 4);
    expect(amortize({ ...base, amount: P, rate: 0.06, digits: 0 }).payment).toBe(599551);
  });

  it('schedule sums exactly: principal = amount, payments = principal + interest', () => {
    for (const freq of ['monthly', 'biweekly', 'weekly'] as const) {
      for (const digits of [0, 2]) {
        const r = amortize({ ...base, amount: 123456.78, rate: 0.0733, freq, digits });
        const amount = digits === 0 ? 123457 : 123456.78;
        expect(sum(r.rows.map((x) => x.principal))).toBe(amount);
        expect(sum(r.rows.map((x) => x.interest))).toBe(r.totalInterest);
        expect(sum(r.rows.map((x) => x.payment))).toBe(r.totalPaid);
        expect(Math.round((r.totalPaid - r.totalInterest) * 100) / 100).toBe(amount);
        expect(r.rows.at(-1)!.balance).toBe(0);
        // Only the last payment may differ from the regular one, and only by a little.
        r.rows.slice(0, -1).forEach((x) => expect(x.payment).toBe(r.payment));
        // Rounding drift: at most ~one minor unit per period, compounded to the end of the term.
        const g = 0.0733 / r.perYear;
        expect(Math.abs(r.lastPayment - r.payment)).toBeLessThan(10 ** -digits * ((1 + g) ** r.scheduled - 1) / g);
        // Yearly totals add up too.
        expect(sum(r.years.map((x) => x.principal))).toBe(amount);
      }
    }
  });

  it('zero rate divides evenly and the last payment absorbs the remainder', () => {
    const r = amortize({ ...base, amount: 1000, rate: 0, months: 3 });
    expect(r.rows.map((x) => x.payment)).toEqual([333.33, 333.33, 333.34]);
    expect(r.totalInterest).toBe(0);
  });

  it('extra payments shorten the loan and cut interest', () => {
    const plain = amortize(base);
    const extra = amortize({ ...base, extra: 200 });
    expect(extra.periods).toBeLessThan(plain.periods);
    expect(extra.totalInterest).toBeLessThan(plain.totalInterest);
    expect(sum(extra.rows.map((x) => x.principal))).toBe(200000);
  });

  it('biweekly and weekly periods', () => {
    expect(periodsFor(360, 'biweekly')).toBe(780);
    expect(periodsFor(360, 'weekly')).toBe(1560);
    const r = amortize({ ...base, freq: 'biweekly' });
    expect(r.payment).toBeCloseTo(annuity(200000, 0.05 / 26, 780), 2);
  });

  it('40 years weekly stays fast', () => {
    const t = performance.now();
    const r = amortize({ ...base, amount: 5e9, months: 480, freq: 'weekly', digits: 0 });
    expect(r.rows).toHaveLength(2080);
    expect(performance.now() - t).toBeLessThan(50);
  });

  it('huge loans stay finite and exact', () => {
    const r = amortize({ ...base, amount: 1e12, rate: 0.3, months: 600, digits: 0 });
    expect(Number.isFinite(r.totalPaid)).toBe(true);
    expect(r.totalPaid - r.totalInterest).toBe(1e12);
  });

  it('tiny loans settle in the last row', () => {
    const r = amortize({ ...base, amount: 1, rate: 0.2, months: 600, digits: 0 });
    expect(r.rows.at(-1)!.balance).toBe(0);
    expect(r.totalPaid - r.totalInterest).toBe(1);
  });

  it('validates', () => {
    expect(validate(base)).toBeNull();
    expect(validate({ ...base, amount: NaN })).toMatch(/number/);
    expect(validate({ ...base, amount: 0 })).toMatch(/more than zero/);
    expect(validate({ ...base, amount: -5 })).toMatch(/more than zero/);
    expect(validate({ ...base, amount: 1e15 })).toMatch(/too large/);
    expect(validate({ ...base, amount: 0.4, digits: 0 })).toMatch(/too small/);
    expect(validate({ ...base, rate: -0.01 })).toMatch(/rate/);
    expect(validate({ ...base, months: 0 })).toMatch(/term/);
    expect(validate({ ...base, months: 601 })).toMatch(/term/);
    expect(validate({ ...base, extra: -1 })).toMatch(/negative/);
  });
});

describe('payment dates', () => {
  it('monthly clamps to the end of shorter months, including leap years', () => {
    expect(paymentDate('2024-01-31', 'monthly', 1)).toBe('2024-02-29');
    expect(paymentDate('2025-01-31', 'monthly', 1)).toBe('2025-02-28');
    expect(paymentDate('2025-01-31', 'monthly', 2)).toBe('2025-03-31');
    expect(paymentDate('2025-11-15', 'monthly', 360)).toBe('2055-11-15');
  });
  it('weekly and biweekly add days', () => {
    expect(paymentDate('2025-12-25', 'weekly', 1)).toBe('2026-01-01');
    expect(paymentDate('2024-02-20', 'biweekly', 1)).toBe('2024-03-05');
  });
});

describe('mortgage', () => {
  const m: MortgageInput = {
    price: 500_000_000, down: 0.2, downIsPct: true, rate: 0.07, months: 360,
    taxYear: 0, insuranceYear: 0, pmiRate: 0, hoaMonth: 0, extra: 0, digits: 0,
  };

  it('20 % down: loan 400M, P&I 2,661,210, LTV 80 %', () => {
    const r = mortgage(m);
    expect(r.loan).toBe(400_000_000);
    expect(r.downAmount).toBe(100_000_000);
    expect(r.ltv).toBeCloseTo(0.8, 12);
    expect(r.payment).toBe(2661210);
    expect(r.monthlyTotal).toBe(2661210);
    expect(r.pmiMonths).toBe(0);
  });

  it('adds tax, insurance and HOA to the monthly payment', () => {
    const r = mortgage({ ...m, down: 100_000_000, downIsPct: false, taxYear: 1_200_000, insuranceYear: 2_400_000, hoaMonth: 50_000 });
    expect(r.monthlyTotal).toBe(2661210 + 100_000 + 200_000 + 50_000);
    expect(r.totalCost).toBe(r.totalPaid + 350_000 * 360);
  });

  it('PMI runs until the balance reaches 80 % of the price', () => {
    const r = mortgage({ ...m, down: 0.1, pmiRate: 0.006 });
    expect(r.pmi).toBe(225_000); // 450M × 0.6 % / 12
    expect(r.pmiMonths).toBeGreaterThan(0);
    // Balance before the first month without PMI is at or below 400M; before the last PMI month it was above.
    const rows = r.rows;
    expect(rows[r.pmiMonths - 1].balance).toBeLessThanOrEqual(400_000_000);
    expect(r.pmiMonths === 1 || rows[r.pmiMonths - 2].balance > 400_000_000).toBe(true);
    expect(r.totalPmi).toBe(225_000 * r.pmiMonths);
  });

  it('validates', () => {
    expect(validateMortgage(m)).toBeNull();
    expect(validateMortgage({ ...m, down: 1 })).toMatch(/nothing to borrow/);
    expect(validateMortgage({ ...m, down: 1.2 })).toMatch(/down payment/);
    expect(validateMortgage({ ...m, price: 0 })).toMatch(/home price/);
    expect(validateMortgage({ ...m, taxYear: -1 })).toMatch(/negative/);
    expect(validateMortgage({ ...m, rate: NaN })).toMatch(/number/);
  });
});
