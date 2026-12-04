import { describe, expect, it } from 'vitest';
import { totals, validate, lineError, addDays, sample, kinds, fileName, fmtDate, type TotalsInput, type Kind } from './logic';

const t = (over: Partial<TotalsInput>): TotalsInput => ({ lines: [], discount: 0, discountType: 'percent', tax: 0, taxMode: 'exclusive', digits: 0, ...over });

describe('totals', () => {
  it('sample invoice (IDR): 5% discount then 11% tax on top', () => {
    const r = totals(t({ lines: [{ q: 1, p: 7500000 }, { q: 5, p: 400000 }, { q: 12, p: 150000 }], discount: 5, tax: 11 }));
    expect(r.amounts).toEqual([7500000, 2000000, 1800000]);
    expect(r.subtotal).toBe(11300000);
    expect(r.discount).toBe(565000);
    expect(r.taxable).toBe(10735000);
    expect(r.tax).toBe(1180850); // 10,735,000 × 0.11
    expect(r.total).toBe(11915850);
  });

  it('rounds each line half away from zero to cents, and the total is the sum of displayed lines', () => {
    const r = totals(t({ lines: [{ q: 3, p: 0.335 }, { q: 1, p: 1.005 }, { q: 0.333, p: 10 }], digits: 2 }));
    expect(r.amounts).toEqual([1.01, 1.01, 3.33]); // 1.005 → 1.01, not 1.00
    expect(r.subtotal).toBe(5.35);
    expect(r.total).toBe(5.35);
  });

  it('no float noise: 3 × 0.1', () => {
    expect(totals(t({ lines: [{ q: 3, p: 0.1 }], digits: 2 })).total).toBe(0.3);
  });

  it('decimal hours × rate', () => {
    const r = totals(t({ lines: [{ q: 7.5, p: 250000 }, { q: 22.25, p: 250000 }, { q: 1.5, p: 250000 }] }));
    expect(r.qty).toBe(31.25);
    expect(r.total).toBe(7812500);
  });

  it('tax inclusive: 111 at 11% is 100 net + 11 tax, total unchanged', () => {
    const r = totals(t({ lines: [{ q: 1, p: 111 }], tax: 11, taxMode: 'inclusive', digits: 2 }));
    expect(r.tax).toBe(11);
    expect(r.total).toBe(111);
  });

  it('tax inclusive: the tax is what is left after rounding the net', () => {
    // 100 / 1.11 = 90.09009… → net 90.09, tax 9.91
    const r = totals(t({ lines: [{ q: 1, p: 100 }], tax: 11, taxMode: 'inclusive', digits: 2 }));
    expect(r.tax).toBe(9.91);
    expect(r.total).toBe(100);
  });

  it('fixed-amount discount', () => {
    const r = totals(t({ lines: [{ q: 2, p: 50 }], discount: 15.5, discountType: 'amount', tax: 10, digits: 2 }));
    expect(r.discount).toBe(15.5);
    expect(r.tax).toBe(8.45);
    expect(r.total).toBe(92.95);
  });

  it('100% discount gives zero tax and zero total', () => {
    const r = totals(t({ lines: [{ q: 3, p: 999 }], discount: 100, tax: 11 }));
    expect(r.discount).toBe(2997);
    expect(r.tax).toBe(0);
    expect(r.total).toBe(0);
  });

  it('credit note: negative lines, tax and total are negative and symmetric', () => {
    const r = totals(t({ lines: [{ q: 1, p: -400000 }, { q: 1, p: -100000 }], tax: 11 }));
    expect(r.subtotal).toBe(-500000);
    expect(r.tax).toBe(-55000);
    expect(r.total).toBe(-555000);
    // half away from zero on the negative side too: −1.005 → −1.01
    expect(totals(t({ lines: [{ q: 1, p: -1.005 }], digits: 2 })).total).toBe(-1.01);
  });

  it('no lines → zeros, never −0', () => {
    const r = totals(t({ tax: 11 }));
    expect(Object.is(r.total, 0)).toBe(true);
    expect(Object.is(r.tax, 0)).toBe(true);
  });
});

describe('validate', () => {
  it('discount and tax bounds', () => {
    expect(validate(t({ discount: 101 }))).toMatch(/100%/);
    expect(validate(t({ discount: -1 }))).toMatch(/0 or more/);
    expect(validate(t({ lines: [{ q: 1, p: 10 }], discount: 11, discountType: 'amount' }))).toMatch(/larger/);
    expect(validate(t({ lines: [{ q: 1, p: 10 }], discount: 10, discountType: 'amount' }))).toBeNull();
    expect(validate(t({ lines: [{ q: 1, p: -10 }], discount: 1, discountType: 'amount' }))).toMatch(/larger/);
    expect(validate(t({ tax: NaN }))).toMatch(/tax/);
    expect(validate(t({ tax: 101 }))).toMatch(/tax/);
  });
  it('line errors', () => {
    expect(lineError({ q: NaN, p: 1 })).toMatch(/quantity/);
    expect(lineError({ q: 1, p: NaN })).toMatch(/price/);
    expect(lineError({ q: 1e9, p: 1e9 })).toMatch(/large/);
    expect(lineError({ q: -1, p: 5 })).toBeNull();
  });
});

describe('helpers', () => {
  it('addDays crosses months and leap days in UTC', () => {
    expect(addDays('2028-02-20', 14)).toBe('2028-03-05');
    expect(addDays('2026-12-25', 14)).toBe('2027-01-08');
    expect(addDays('junk', 1)).toBe('');
  });
  it('every kind has a sample that balances and a due date only when used', () => {
    for (const k of Object.keys(kinds) as Kind[]) {
      const s = sample(k, '2026-03-01');
      expect(s.number.startsWith(kinds[k].prefix)).toBe(true);
      expect(Boolean(s.due)).toBe(Boolean(kinds[k].due));
      expect(s.items.length).toBeGreaterThan(0);
    }
  });
  it('file names are safe', () => {
    expect(fileName('INV/2026 #7', 'invoice')).toBe('INV-2026-7.pdf');
    expect(fileName('  ', 'credit')).toBe('credit-note.pdf');
  });
  it('formats a date without shifting the day', () => {
    expect(fmtDate('2026-03-01', 'en-US')).toBe('Mar 1, 2026');
    expect(fmtDate('', 'en-US')).toBe('');
  });
});

describe('pdf', () => {
  it('draws a valid multi-page PDF and survives characters outside WinAnsi', async () => {
    const { makePdf } = await import('./pdf');
    const { PDFDocument } = await import('@cantoo/pdf-lib');
    const rows = Array.from({ length: 120 }, (_, i) => [`Item ${i + 1} 日本 — a long description that wraps across the column`, '1', 'Rp 1,000', 'Rp 1,000']);
    const bytes = await makePdf({
      title: 'Invoice', number: 'INV-0001', meta: [['Date', 'Mar 1, 2026']],
      parties: [{ label: 'From', text: 'Halo Studio\nBandung' }, { label: 'Bill to', text: 'PT Contoh' }],
      columns: [{ label: 'Description', right: false }, { label: 'Qty', right: true }, { label: 'Unit price', right: true }, { label: 'Amount', right: true }],
      rows, totals: [{ label: 'Total', value: 'Rp 120,000', strong: true }], notes: 'Thanks',
    });
    expect(new TextDecoder().decode(bytes.slice(0, 5))).toBe('%PDF-');
    const doc = await PDFDocument.load(bytes);
    expect(doc.getPageCount()).toBeGreaterThan(1);
    expect(doc.getTitle()).toBe('Invoice INV-0001');
  });
});
