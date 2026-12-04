// Break-even point: the units (and revenue) at which contribution covers fixed costs (plus any target profit).

export interface Input { fixed: number; price: number; variable: number; target: number }
export interface Result {
  /** Contribution margin per unit and as a share of price. */
  cm: number; cmRatio: number;
  /** Exact units (may be fractional) and whole units to sell. */
  exact: number; units: number;
  revenue: number;
}

const MAX = 1e13;

export function validate(i: Input): string | null {
  for (const [v, name] of [[i.fixed, 'fixed costs'], [i.price, 'price per unit'], [i.variable, 'variable cost per unit'], [i.target, 'target profit']] as const) {
    if (!Number.isFinite(v)) return `Enter the ${name}.`;
    if (v < 0 || v > MAX) return `The ${name} must be between 0 and 10 trillion.`;
  }
  if (i.price <= i.variable) return 'The price must be higher than the variable cost per unit, or each sale loses money and there is no break-even point.';
  return null;
}

export function breakEven(i: Input): Result {
  const cm = i.price - i.variable;
  const exact = (i.fixed + i.target) / cm;
  // Whole units: round up, but don't let float noise turn 500 into 501.
  const units = Math.ceil(Number(exact.toPrecision(12)));
  return { cm, cmRatio: cm / i.price, exact, units, revenue: units * i.price };
}

/** Revenue and total cost at `steps + 1` evenly spaced unit counts from 0 to `top`. */
export function chartPoints(i: Input, top: number, steps = 10) {
  const xs = Array.from({ length: steps + 1 }, (_, k) => Math.round((top * k) / steps));
  return { xs, revenue: xs.map((x) => x * i.price), cost: xs.map((x) => i.fixed + x * i.variable) };
}
