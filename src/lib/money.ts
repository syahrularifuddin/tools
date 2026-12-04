// Money helpers. Amounts that are added, split or taxed are done in integer minor units
// (cents, sen) so 0.1 + 0.2 never shows up on a bill.
import { locale, clean } from './num';
import { getSettings } from './storage';

export const currencies = [
  { code: 'IDR', name: 'Indonesian rupiah' },
  { code: 'USD', name: 'US dollar' },
  { code: 'EUR', name: 'Euro' },
  { code: 'SGD', name: 'Singapore dollar' },
  { code: 'JPY', name: 'Japanese yen' },
  { code: 'GBP', name: 'British pound' },
] as const;

/** Display currency from Settings (prerender: IDR). */
export function currency(): { code: string; symbol: string } {
  if (typeof window === 'undefined') return { code: 'IDR', symbol: '' };
  const s = getSettings();
  return { code: s.currency || 'IDR', symbol: s.currencySymbol || '' };
}

/** Fraction digits a currency uses (IDR 0 for display, JPY 0, USD 2). */
export function currencyDigits(code = currency().code): number {
  if (code === 'IDR') return 0; // rupiah has no minor unit in everyday use
  try {
    return new Intl.NumberFormat('en', { style: 'currency', currency: code }).resolvedOptions().maximumFractionDigits ?? 2;
  } catch { return 2; }
}

export interface MoneyOpts { code?: string; digits?: number; compact?: boolean }

/** Format an amount in the chosen currency. Custom symbol replaces the ISO symbol. */
export function fmtMoney(amount: number, opts: MoneyOpts = {}): string {
  if (!Number.isFinite(amount)) return '—';
  const cur = currency();
  const code = opts.code ?? cur.code;
  const digits = opts.digits ?? currencyDigits(code);
  const nf = moneyFormat(code, digits, !!opts.compact);
  const v = roundTo(amount, digits) || 0; // -0 (e.g. -0.001 rounded) would print as "-$0.00"
  if (!cur.symbol || opts.code) return nf.format(v);
  return nf.formatToParts(v).map((p) => (p.type === 'currency' ? cur.symbol : p.value)).join('');
}

// Creating Intl.NumberFormat is slow; long schedules format thousands of amounts.
const formats = new Map<string, Intl.NumberFormat>();
function moneyFormat(code: string, digits: number, compact: boolean): Intl.NumberFormat {
  const key = `${locale()}|${code}|${digits}|${compact}`;
  let nf = formats.get(key);
  if (!nf) {
    try {
      nf = new Intl.NumberFormat(locale(), {
        style: 'currency', currency: code, currencyDisplay: 'narrowSymbol',
        ...(compact ? { maximumSignificantDigits: 3 } : { minimumFractionDigits: digits, maximumFractionDigits: digits }),
        notation: compact ? 'compact' : 'standard',
      });
    } catch {
      nf = new Intl.NumberFormat(locale(), { maximumFractionDigits: digits });
    }
    formats.set(key, nf);
  }
  return nf;
}

/** x × 10^k done on the decimal string, so there is no binary drift. Handles "1.2e+21" too. */
function shift(x: string, k: number): number {
  const [m, e = '0'] = x.split('e');
  return Number(`${m}e${Number(e) + k}`);
}

/** Round half away from zero to `digits` decimals without binary drift (1.005 -> 1.01). */
export function roundTo(n: number, digits = 2): number {
  if (!Number.isFinite(n) || Math.abs(n) >= 1e15) return n; // already past cent precision
  const m = shift(Math.abs(n).toPrecision(15), digits);
  return Math.sign(n) * shift(String(Math.round(m)), -digits);
}

/** Convert to integer minor units (e.g. cents). */
export function toMinor(n: number, digits = 2): number {
  return Math.round(shift(String(clean(n)), digits));
}

export function fromMinor(m: number, digits = 2): number {
  return shift(String(m), -digits);
}

/**
 * Split an amount (in minor units) into n parts that add up exactly.
 * Remainder units go to the first parts: 1000 / 3 -> [334, 333, 333].
 */
export function splitMinor(total: number, n: number): number[] {
  if (n <= 0 || !Number.isInteger(total)) return [];
  const base = Math.trunc(total / n);
  let rest = total - base * n;
  return Array.from({ length: n }, () => {
    const s = Math.sign(rest);
    rest -= s;
    return base + s;
  });
}

/** Short symbol for input prefixes: the custom symbol, else the locale's narrow symbol (Rp, $, €). */
export function currencySymbol(code = currency().code): string {
  const custom = currency().symbol;
  if (custom && code === currency().code) return custom;
  try {
    return new Intl.NumberFormat(locale(), { style: 'currency', currency: code, currencyDisplay: 'narrowSymbol' })
      .formatToParts(0).find((p) => p.type === 'currency')?.value ?? code;
  } catch { return code; }
}
