import { parseIp, rangeToCidrs, type Cidr } from '../subnet-calculator/logic';

export type RangeResult = { cidrs: Cidr[]; addresses: number } | { error: string; field: 'start' | 'end' | 'both' };

export function convertRange(start: string, end: string): RangeResult {
  const a = parseIp(start);
  if (a === null) return { error: 'Enter a valid IPv4 address, e.g. 10.0.0.1.', field: 'start' };
  const b = parseIp(end);
  if (b === null) return { error: 'Enter a valid IPv4 address, e.g. 10.0.0.10.', field: 'end' };
  if (a > b) return { error: 'The start address comes after the end address.', field: 'both' };
  return { cidrs: rangeToCidrs(a, b), addresses: b - a + 1 };
}
