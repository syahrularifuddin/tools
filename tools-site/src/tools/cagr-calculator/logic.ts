export interface Input { start: number; end: number; years: number }
export interface Result { cagr: number; totalGrowth: number; multiple: number; change: number }

export const MAX_YEARS = 1000;

export function validate(i: Input): string | null {
  if (![i.start, i.end, i.years].every(Number.isFinite)) return 'Fill in every field with a number.';
  if (i.start <= 0) return 'CAGR needs a starting value above zero. From zero or a negative base, growth as a rate is undefined; compare the absolute change instead.';
  if (i.end < 0) return 'CAGR is undefined when the ending value is negative.';
  if (i.years <= 0 || i.years > MAX_YEARS) return `Years must be between 0 and ${MAX_YEARS}.`;
  if (!Number.isFinite(i.end / i.start) || !Number.isFinite(cagr(i).cagr)) return 'Those values are too far apart to compute.';
  return null;
}

export function cagr(i: Input): Result {
  const multiple = i.end / i.start;
  // log form avoids overflow in the ratio's power; end = 0 gives exp(-Infinity) - 1 = -1.
  const rate = i.end === 0 ? -1 : Math.expm1((Math.log(i.end) - Math.log(i.start)) / i.years);
  return { cagr: rate, totalGrowth: multiple - 1, multiple, change: i.end - i.start };
}
