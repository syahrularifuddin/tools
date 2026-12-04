// Add or remove a sales tax (VAT, GST, PPN) in integer minor units.
import { toMinor, fromMinor } from '../../lib/money';

export type Mode = 'add' | 'remove';
export interface Result { net: number; tax: number; gross: number }

export const MAX_AMOUNT = 1e13;

export const presets = [
  { label: 'PPN 11 %', rate: '11' },
  { label: 'PPN 12 %', rate: '12' },
  { label: 'PB1 10 %', rate: '10' },
  { label: 'SG GST 9 %', rate: '9' },
  { label: 'MY SST 8 %', rate: '8' },
  { label: 'AE VAT 5 %', rate: '5' },
  { label: 'UK VAT 20 %', rate: '20' },
  { label: 'DE VAT 19 %', rate: '19' },
] as const;

export function validate(amount: number, rate: number): string | null {
  if (!Number.isFinite(amount)) return 'Enter an amount.';
  if (amount < 0) return 'The amount cannot be negative.';
  if (amount > MAX_AMOUNT) return 'That amount is too large.';
  if (!Number.isFinite(rate)) return 'Enter a tax rate.';
  if (rate < 0 || rate > 1000) return 'The tax rate must be between 0 and 1000 %.';
  return null;
}

/**
 * `add`: amount is net; tax = round(net × rate).
 * `remove`: amount is gross; net = round(gross ÷ (1 + rate)), tax = gross − net, so net + tax = gross exactly.
 * Rate is a percentage (11 = 11 %). Rounding is half up to the minor unit.
 */
export function vat(amount: number, ratePct: number, mode: Mode, digits: number): Result {
  const a = toMinor(amount, digits);
  if (mode === 'add') {
    const tax = toMinor((a * ratePct) / 100, 0);
    return { net: fromMinor(a, digits), tax: fromMinor(tax, digits), gross: fromMinor(a + tax, digits) };
  }
  const net = toMinor((a * 100) / (100 + ratePct), 0);
  return { net: fromMinor(net, digits), tax: fromMinor(a - net, digits), gross: fromMinor(a, digits) };
}
