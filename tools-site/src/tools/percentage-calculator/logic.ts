// Percentage questions. All results are percentages or values rounded to 15 significant digits.
import { clean } from '../../lib/num';

export type Mode = 'of' | 'what' | 'change' | 'diff';
export type Result = { value: number } | { error: string };

export function percent(mode: Mode, x: number, y: number): Result {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return { error: 'Enter both numbers.' };
  let v: number;
  switch (mode) {
    case 'of': v = (x / 100) * y; break; // X% of Y
    case 'what': // X is what % of Y
      if (y === 0) return { error: 'The total cannot be zero.' };
      v = (x / y) * 100; break;
    case 'change': // from X to Y
      if (x === 0) return { error: 'A percentage change from zero is undefined.' };
      v = ((y - x) / Math.abs(x)) * 100; break;
    case 'diff': // symmetric: |X − Y| / mean(X, Y)
      if (x + y === 0) return { error: 'The two values average to zero, so the difference is undefined.' };
      v = (Math.abs(x - y) / Math.abs((x + y) / 2)) * 100; break;
  }
  v = clean(v);
  return Number.isFinite(v) ? { value: v } : { error: 'The result is too large.' };
}
