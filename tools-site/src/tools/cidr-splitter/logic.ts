import { subnet, type Subnet } from '../subnet-calculator/logic';

/** New prefix length needed to make at least `count` equal subnets out of a /prefix. */
export function prefixForCount(prefix: number, count: number): number {
  return prefix + Math.ceil(Math.log2(count));
}

/** Validation for the new prefix; null when fine. */
export function validateSplit(prefix: number, newPrefix: number): string | null {
  if (!Number.isInteger(newPrefix)) return 'The new prefix must be a whole number.';
  if (newPrefix < prefix) return `The new prefix must be /${prefix} or longer.`;
  if (newPrefix > 32) return 'That needs a prefix longer than /32; ask for fewer subnets.';
  return null;
}

/** Split network/prefix into /newPrefix blocks; returns at most `limit` rows plus the full count. */
export function splitCidr(ip: number, prefix: number, newPrefix: number, limit = 1024): { count: number; rows: Subnet[] } {
  const base = subnet(ip, prefix).network;
  const count = 2 ** (newPrefix - prefix);
  const size = 2 ** (32 - newPrefix);
  const rows: Subnet[] = [];
  for (let i = 0; i < Math.min(count, limit); i++) rows.push(subnet(base + i * size, newPrefix));
  return { count, rows };
}
