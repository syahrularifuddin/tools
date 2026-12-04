import { describe, expect, it } from 'vitest';
import { convertRange } from './logic';
import { fmtCidr } from '../subnet-calculator/logic';

const list = (a: string, b: string) => {
  const r = convertRange(a, b);
  if ('error' in r) throw new Error(r.error);
  return r.cidrs.map(fmtCidr);
};

describe('ip-range-to-cidr', () => {
  it('known ranges', () => {
    expect(list('192.168.0.0', '192.168.0.255')).toEqual(['192.168.0.0/24']);
    expect(list('10.0.0.1', '10.0.0.10')).toEqual(['10.0.0.1/32', '10.0.0.2/31', '10.0.0.4/30', '10.0.0.8/31', '10.0.0.10/32']);
    expect(list('0.0.0.0', '255.255.255.255')).toEqual(['0.0.0.0/0']);
    expect(list('172.16.0.0', '172.31.255.255')).toEqual(['172.16.0.0/12']);
  });
  it('counts addresses', () => {
    const r = convertRange('10.0.0.1', '10.0.0.10');
    expect('addresses' in r && r.addresses).toBe(10);
  });
  it('errors', () => {
    expect(convertRange('999.1.1.1', '1.1.1.1')).toMatchObject({ field: 'start' });
    expect(convertRange('1.1.1.1', '1.1.1')).toMatchObject({ field: 'end' });
    expect(convertRange('10.0.0.5', '10.0.0.1')).toMatchObject({ field: 'both' });
  });
});
