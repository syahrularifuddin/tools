export type Mode = 'future' | 'present';

export interface Input {
  mode: Mode;
  /** 'future': cost today. 'present': an amount in the future. */
  amount: number;
  /** Annual inflation as a fraction (0.03 = 3 %). */
  inflation: number;
  years: number;
}

export interface Result {
  /** 'future': cost after `years`. 'present': worth in today's money. */
  value: number;
  /** (1 + i)^years − 1: how much prices rise in total. */
  cumulative: number;
  /** 1 − 1/(1 + i)^years: share of purchasing power lost. */
  powerLost: number;
}

export const MAX_YEARS = 200;

export function validate(i: Input): string | null {
  if (![i.amount, i.inflation, i.years].every(Number.isFinite)) return 'Fill in every field with a number.';
  if (i.amount < 0) return 'The amount cannot be negative.';
  if (i.inflation <= -1) return 'Inflation must be above −100 %.';
  if (i.years < 0 || i.years > MAX_YEARS) return `Years must be between 0 and ${MAX_YEARS}.`;
  const r = inflate(i);
  if (![r.value, r.cumulative].every(Number.isFinite)) return 'Those numbers are too large to compute.';
  return null;
}

export function inflate(i: Input): Result {
  const factor = Math.exp(i.years * Math.log1p(i.inflation));
  return {
    value: i.mode === 'future' ? i.amount * factor : i.amount / factor,
    cumulative: factor - 1,
    powerLost: 1 - 1 / factor,
  };
}

/** Fisher equation: real = (1 + nominal) / (1 + inflation) − 1. */
export function realReturn(nominal: number, inflation: number): number {
  return (1 + nominal) / (1 + inflation) - 1;
}
