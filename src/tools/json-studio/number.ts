// Number handling shared with tools that only need it (kept apart so they don't load the whole JSON core).

/** A number whose digits a JavaScript double would change (e.g. 12345678901234567890). */
export class BigNum {
  constructor(public raw: string) {}
  toString() { return this.raw; }
}

const digitsOf = (s: string) => s.replace(/^-/, '').replace(/[eE].*$/, '').replace('.', '').replace(/^0+/, '').replace(/0+$/, '');

/** Number from JSON text, or BigNum when a double would not keep the digits. */
export function toNumber(raw: string): number | BigNum {
  const n = Number(raw);
  if (!Number.isFinite(n)) return new BigNum(raw);
  if (raw.length > 15 && digitsOf(raw) !== digitsOf(String(Math.abs(n)).replace(/e.*$/, ''))) return new BigNum(raw);
  return n;
}
