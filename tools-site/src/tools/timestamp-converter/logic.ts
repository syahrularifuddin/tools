import { MAX_MS } from '../date-difference/dates';

export type Unit = 's' | 'ms' | 'us' | 'ns';
export const UNIT_NAMES: Record<Unit, string> = { s: 'seconds', ms: 'milliseconds', us: 'microseconds', ns: 'nanoseconds' };
const NS_PER: Record<Unit, bigint> = { s: 1_000_000_000n, ms: 1_000_000n, us: 1000n, ns: 1n };

/** Guess the unit from the size of the number: up to 11 digits = seconds, 14 = ms, 17 = µs, else ns. */
export function detectUnit(intDigits: string): Unit {
  const n = intDigits.replace(/^0+/, '').length;
  return n <= 11 ? 's' : n <= 14 ? 'ms' : n <= 17 ? 'us' : 'ns';
}

/** Floor division for BigInt (BigInt "/" truncates toward zero). */
const floorDiv = (a: bigint, b: bigint) => (a % b !== 0n && (a < 0n) !== (b < 0n) ? a / b - 1n : a / b);

export type Parsed = { ns: bigint; ms: number; unit: Unit } | { error: string };

/**
 * Parse a Unix timestamp ("1700000000", "-86400", "1.7e9" is not accepted, "1700000000.5" is).
 * Spaces, commas and underscores are ignored. Exact to the nanosecond via BigInt.
 */
export function parseTimestamp(raw: string, unit: Unit | 'auto' = 'auto'): Parsed {
  const s = raw.trim().replace(/[\s,_']/g, '').replace(/^[−–]/, '-');
  if (!s) return { error: 'Enter a Unix timestamp' };
  const m = /^([+-]?)(\d+)(?:\.(\d+))?$/.exec(s);
  if (!m) return { error: 'Use digits only, like 1700000000' };
  const u: Unit = unit === 'auto' ? detectUnit(m[2]) : unit;
  const per = NS_PER[u];
  const fracDigits = (m[3] ?? '').slice(0, 9);
  let ns = BigInt(m[2]) * per;
  if (fracDigits) ns += (BigInt(fracDigits.padEnd(9, '0')) * per) / 1_000_000_000n;
  if (m[1] === '-') ns = -ns;
  const ms = Number(floorDiv(ns, 1_000_000n));
  if (Math.abs(ms) > MAX_MS) return { error: 'Out of range: dates must be within ±275,000 years of 1970' };
  return { ns, ms, unit: u };
}

/** The same instant in every unit, as exact integer strings (floored). */
export function allUnits(ns: bigint): Record<Unit, string> {
  return { s: String(floorDiv(ns, NS_PER.s)), ms: String(floorDiv(ns, NS_PER.ms)), us: String(floorDiv(ns, NS_PER.us)), ns: String(ns) };
}

/** Sub-millisecond remainder in ns (0–999 999), for showing ".123456789" precision. */
export const subMs = (ns: bigint): number => Number(ns - floorDiv(ns, 1_000_000n) * 1_000_000n);
