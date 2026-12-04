import { describe, expect, it } from 'vitest';
import { prefixForCount, splitCidr, validateSplit } from './logic';
import { parseIp, toDotted } from '../subnet-calculator/logic';

const ip = (s: string) => parseIp(s) as number;

describe('cidr-splitter', () => {
  it('a /24 into 4 gives /26 blocks', () => {
    expect(prefixForCount(24, 4)).toBe(26);
    const r = splitCidr(ip('192.168.0.0'), 24, 26);
    expect(r.count).toBe(4);
    expect(r.rows.map((x) => `${toDotted(x.network)}/${x.prefix}`)).toEqual(['192.168.0.0/26', '192.168.0.64/26', '192.168.0.128/26', '192.168.0.192/26']);
    expect(r.rows[3].usable).toBe(62);
    expect(toDotted(r.rows[3].broadcast)).toBe('192.168.0.255');
  });
  it('rounds the count up to a power of two', () => {
    expect(prefixForCount(24, 3)).toBe(26);
    expect(prefixForCount(24, 5)).toBe(27);
    expect(prefixForCount(16, 1)).toBe(16);
  });
  it('uses the network address even if a host is given', () => {
    expect(toDotted(splitCidr(ip('10.1.2.3'), 16, 17).rows[1].network)).toBe('10.1.128.0');
  });
  it('caps rows but reports the full count', () => {
    const r = splitCidr(ip('10.0.0.0'), 8, 24, 100);
    expect(r.count).toBe(65536);
    expect(r.rows).toHaveLength(100);
  });
  it('top of the address space', () => {
    const r = splitCidr(ip('255.255.255.0'), 24, 25);
    expect(toDotted(r.rows[1].broadcast)).toBe('255.255.255.255');
  });
  it('validates', () => {
    expect(validateSplit(24, 23)).toMatch(/\/24/);
    expect(validateSplit(24, 33)).toMatch(/32/);
    expect(validateSplit(24, 24.5)).toMatch(/whole/);
    expect(validateSplit(24, 32)).toBeNull();
  });
});
