// Business documents (invoice, receipt, quote, credit note, purchase order…): totals in integer minor units.
// Rounding rule: every line is rounded half away from zero to the currency's smallest unit; the discount and the
// tax are each rounded once on the document total with the same rule. So the total is exactly
// sum(displayed lines) − discount + tax (exclusive) or sum(displayed lines) − discount (inclusive).
import { toMinor, fromMinor } from '../../lib/money';

export type Kind = 'invoice' | 'receipt' | 'quote' | 'bill' | 'proforma' | 'credit' | 'po' | 'packing' | 'hours' | 'expense';
export type TaxMode = 'exclusive' | 'inclusive';
export type DiscountType = 'percent' | 'amount';

export interface KindInfo {
  title: string; prefix: string; from: string; to: string;
  /** Label of the second date ('' = not used). */
  due: string; dueDays: number;
  ref: string; qty: string; price: string; total: string;
  /** false: no prices at all (packing slip). */
  prices: boolean;
}

const base: KindInfo = {
  title: 'Invoice', prefix: 'INV', from: 'From', to: 'Bill to', due: 'Due date', dueDays: 14,
  ref: 'Reference', qty: 'Qty', price: 'Unit price', total: 'Total due', prices: true,
};

export const kinds: Record<Kind, KindInfo> = {
  invoice: base,
  receipt: { ...base, title: 'Receipt', prefix: 'RCT', to: 'Received from', due: '', total: 'Amount paid' },
  quote: { ...base, title: 'Quotation', prefix: 'QUO', to: 'Prepared for', due: 'Valid until', dueDays: 30, total: 'Total' },
  bill: { ...base, title: 'Bill', prefix: 'BILL', total: 'Amount due' },
  proforma: { ...base, title: 'Pro forma invoice', prefix: 'PF', due: 'Valid until', dueDays: 30, total: 'Total' },
  credit: { ...base, title: 'Credit note', prefix: 'CN', to: 'Credit to', due: '', ref: 'Original invoice', total: 'Total credit' },
  po: { ...base, title: 'Purchase order', prefix: 'PO', from: 'Buyer', to: 'Supplier', due: 'Deliver by', total: 'Order total' },
  packing: { ...base, title: 'Packing slip', prefix: 'PS', from: 'Ship from', to: 'Ship to', due: '', ref: 'Order number', prices: false, total: '' },
  hours: { ...base, qty: 'Hours', price: 'Hourly rate' },
  expense: { ...base, title: 'Expense report', prefix: 'EXP', from: 'Employee', to: 'Submitted to', due: '', price: 'Cost', total: 'Total to reimburse' },
};

export type Item = { d: string; q: string; p: string };

const from = 'Halo Studio\nJl. Melati 12, Bandung 40115\nhello@halostudio.example';
const to = 'PT Contoh Jaya\nJl. Sudirman 45, Jakarta 10210\nfinance@contoh.example';

const samples: Record<Kind, { items: Item[]; tax: string; mode: TaxMode; discount: string; notes: string; from?: string; to?: string; ref?: string }> = {
  invoice: {
    items: [{ d: 'Website design', q: '1', p: '7500000' }, { d: 'Content writing (pages)', q: '5', p: '400000' }, { d: 'Hosting, 12 months', q: '12', p: '150000' }],
    tax: '11', mode: 'exclusive', discount: '5', notes: 'Please pay by bank transfer to BCA 123 456 7890 (Halo Studio).\nThank you for your business.',
  },
  receipt: {
    items: [{ d: 'Coffee beans 250 g', q: '2', p: '95000' }, { d: 'Drip kettle', q: '1', p: '420000' }],
    tax: '11', mode: 'inclusive', discount: '0', notes: 'Paid in full by QRIS. Prices include tax.',
  },
  quote: {
    items: [{ d: 'Mobile app prototype', q: '1', p: '12000000' }, { d: 'User testing sessions', q: '4', p: '850000' }],
    tax: '11', mode: 'exclusive', discount: '0', notes: '50% deposit on acceptance, balance on delivery.',
  },
  bill: {
    items: [{ d: 'Office cleaning, monthly', q: '1', p: '1800000' }, { d: 'Window cleaning', q: '2', p: '350000' }],
    tax: '11', mode: 'exclusive', discount: '0', notes: 'Please pay by the due date.',
  },
  proforma: {
    items: [{ d: 'Ceramic mugs (carton of 24)', q: '10', p: '960000' }, { d: 'Freight to Jakarta', q: '1', p: '750000' }],
    tax: '11', mode: 'exclusive', discount: '0', notes: 'Goods ship after payment is received. This is not a tax invoice.',
  },
  credit: {
    items: [{ d: 'Returned: content writing (pages)', q: '1', p: '-400000' }, { d: 'Goodwill credit', q: '1', p: '-100000' }],
    tax: '11', mode: 'exclusive', discount: '0', ref: 'INV-0001', notes: 'This credit will be applied to your next invoice.',
  },
  po: {
    items: [{ d: 'A4 copy paper (box of 5 reams)', q: '20', p: '265000' }, { d: 'Toner cartridge, black', q: '4', p: '1150000' }],
    tax: '11', mode: 'exclusive', discount: '0', from: to, to: from, notes: 'Deliver to the front desk, Mon to Fri 09:00 to 17:00.',
  },
  packing: {
    items: [{ d: 'Ceramic mug, white', q: '24', p: '' }, { d: 'Gift box', q: '24', p: '' }, { d: 'Packing tape', q: '2', p: '' }],
    tax: '0', mode: 'exclusive', discount: '0', ref: 'PO-0042', notes: 'Handle with care: fragile.',
  },
  hours: {
    items: [{ d: 'Design review, week 1', q: '7.5', p: '250000' }, { d: 'Front-end build', q: '22.25', p: '250000' }, { d: 'Client call', q: '1.5', p: '250000' }],
    tax: '0', mode: 'exclusive', discount: '0', notes: 'Hours from the shared timesheet.',
  },
  expense: {
    items: [{ d: '3 Mar: taxi to client office', q: '1', p: '125000' }, { d: '3 Mar: lunch with client', q: '1', p: '340000' }, { d: '4 Mar: train Jakarta to Bandung', q: '2', p: '150000' }],
    tax: '0', mode: 'exclusive', discount: '0', from: 'Rina Wijaya\nDesign team', to: 'Halo Studio, Finance', notes: 'Receipts attached.',
  },
};

/** "2026-03-01" + n days, in UTC so DST never shifts it. */
export function addDays(iso: string, n: number): string {
  const t = Date.parse(`${iso}T00:00:00Z`);
  return Number.isFinite(t) ? new Date(t + n * 864e5).toISOString().slice(0, 10) : '';
}

/** First-load state (the sample document) for a kind. */
export function sample(kind: Kind, today: string) {
  const k = kinds[kind], x = samples[kind];
  return {
    from: x.from ?? from, to: x.to ?? to, number: `${k.prefix}-0001`, date: today,
    due: k.due ? addDays(today, k.dueDays) : '', ref: x.ref ?? '',
    items: x.items.map((i) => ({ ...i })), discount: x.discount, discountType: 'percent' as string,
    tax: x.tax, taxMode: x.mode as string, notes: x.notes,
  };
}

/** x in minor units (10^d), rounded half away from zero; float noise is removed first. */
const minorOf = (x: number, d: number) => (x < 0 ? -toMinor(-x, d) : toMinor(x, d)) || 0;
const rnd = (x: number) => minorOf(x, 0);

export interface Line { q: number; p: number }
export interface TotalsInput { lines: Line[]; discount: number; discountType: DiscountType; tax: number; taxMode: TaxMode; digits: number }
export interface Totals { amounts: number[]; qty: number; subtotal: number; discount: number; taxable: number; tax: number; total: number }

export const MAX = 1e13;

export function lineError(l: Line): string | null {
  if (!Number.isFinite(l.q)) return 'Enter a quantity.';
  if (!Number.isFinite(l.p)) return 'Enter a price.';
  if (Math.abs(l.q) > 1e9 || Math.abs(l.p) > MAX || Math.abs(l.q * l.p) > MAX) return 'That amount is too large.';
  return null;
}

/** Totals, in major units. All arithmetic happens in integer minor units. */
export function totals(t: TotalsInput): Totals {
  const amounts = t.lines.map((l) => minorOf(l.q * l.p, t.digits));
  const subtotal = amounts.reduce((a, b) => a + b, 0);
  const discount = t.discountType === 'percent' ? rnd((subtotal * t.discount) / 100) : minorOf(t.discount, t.digits);
  const taxable = subtotal - discount;
  let tax: number, total: number;
  if (t.taxMode === 'inclusive') {
    tax = taxable - rnd((taxable * 100) / (100 + t.tax));
    total = taxable;
  } else {
    tax = rnd((taxable * t.tax) / 100);
    total = taxable + tax;
  }
  const m = (n: number) => fromMinor(n, t.digits) || 0;
  return {
    amounts: amounts.map(m), qty: t.lines.reduce((a, l) => a + l.q, 0),
    subtotal: m(subtotal), discount: m(discount), taxable: m(taxable), tax: m(tax), total: m(total),
  };
}

/** Document-level problems with the discount and tax. Line problems come from lineError. */
export function validate(t: TotalsInput): string | null {
  if (!Number.isFinite(t.discount) || t.discount < 0) return 'Enter a discount of 0 or more.';
  if (t.discountType === 'percent' && t.discount > 100) return 'A discount can be at most 100%.';
  if (t.discountType === 'amount') {
    const sub = t.lines.reduce((a, l) => a + minorOf(l.q * l.p, t.digits), 0);
    if (t.discount > 0 && minorOf(t.discount, t.digits) > Math.max(sub, 0)) return 'The discount is larger than the subtotal.';
  }
  if (!Number.isFinite(t.tax) || t.tax < 0 || t.tax > 100) return 'Enter a tax rate from 0 to 100%.';
  return null;
}

/** Dates are stored as YYYY-MM-DD; show them in the user's locale without a time-zone shift. */
export function fmtDate(iso: string, loc: string): string {
  const t = Date.parse(`${iso}T00:00:00Z`);
  return Number.isFinite(t) ? new Intl.DateTimeFormat(loc, { dateStyle: 'medium', timeZone: 'UTC' }).format(t) : '';
}

/** A safe file name from the document number. */
export function fileName(number: string, kind: Kind): string {
  const n = number.trim().replace(/[^\w.-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
  return `${n || kinds[kind].title.toLowerCase().replace(/\s+/g, '-')}.pdf`;
}
