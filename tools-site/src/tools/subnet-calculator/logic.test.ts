import { describe, expect, it } from 'vitest';
import { parseIp, toDotted, maskOf, prefixOfMask, parseCidr, subnet, ipClass, ipType, rangeToCidrs, fmtCidr, toBinary } from './logic';

const ip = (s: string) => parseIp(s) as number;

describe('parseIp', () => {
  it('parses dotted quads', () => {
    expect(parseIp('192.168.1.1')).toBe(3232235777);
    expect(parseIp('0.0.0.0')).toBe(0);
    expect(parseIp('255.255.255.255')).toBe(4294967295);
    expect(parseIp(' 10.0.0.1 ')).toBe(167772161);
  });
  it('rejects junk', () => {
    for (const s of ['999.1.1.1', '1.2.3', '1.2.3.4.5', '1.2.3.4x', 'a.b.c.d', '01.2.3.4', '1..2.3', '', '1.2.3.-4', '256.0.0.0'])
      expect(parseIp(s), s).toBeNull();
  });
  it('round-trips', () => {
    expect(toDotted(3232235777)).toBe('192.168.1.1');
    expect(toDotted(4294967295)).toBe('255.255.255.255');
    expect(toBinary(ip('192.168.1.1'))).toBe('11000000.10101000.00000001.00000001');
  });
});

describe('masks', () => {
  it('prefix <-> mask', () => {
    expect(toDotted(maskOf(24))).toBe('255.255.255.0');
    expect(toDotted(maskOf(0))).toBe('0.0.0.0');
    expect(toDotted(maskOf(32))).toBe('255.255.255.255');
    expect(toDotted(maskOf(20))).toBe('255.255.240.0');
    expect(prefixOfMask(ip('255.255.255.128'))).toBe(25);
    expect(prefixOfMask(ip('255.0.255.0'))).toBeNull();
  });
});

describe('parseCidr', () => {
  it('accepts prefix, mask or bare IP', () => {
    expect(parseCidr('192.168.1.10/24')).toEqual({ ip: ip('192.168.1.10'), prefix: 24 });
    expect(parseCidr('192.168.1.10 / 24')).toEqual({ ip: ip('192.168.1.10'), prefix: 24 });
    expect(parseCidr('192.168.1.10 255.255.255.0')).toEqual({ ip: ip('192.168.1.10'), prefix: 24 });
    expect(parseCidr('192.168.1.10/255.255.252.0')).toEqual({ ip: ip('192.168.1.10'), prefix: 22 });
    expect(parseCidr('8.8.8.8')).toEqual({ ip: ip('8.8.8.8'), prefix: 32 });
  });
  it('errors on bad input', () => {
    for (const s of ['', '1.2.3.4/33', '1.2.3.4/', '999.1.1.1/24', '1.2.3.4/24 junk', '1.2.3.4 255.0.255.0', 'hello'])
      expect(parseCidr(s), s).toHaveProperty('error');
  });
});

describe('subnet', () => {
  it('192.168.1.10/24', () => {
    const r = subnet(ip('192.168.1.10'), 24);
    expect(toDotted(r.network)).toBe('192.168.1.0');
    expect(toDotted(r.broadcast)).toBe('192.168.1.255');
    expect(toDotted(r.wildcard)).toBe('0.0.0.255');
    expect(toDotted(r.first)).toBe('192.168.1.1');
    expect(toDotted(r.last)).toBe('192.168.1.254');
    expect(r.usable).toBe(254);
    expect(r.total).toBe(256);
  });
  it('172.16.5.4/12', () => {
    const r = subnet(ip('172.16.5.4'), 12);
    expect(toDotted(r.network)).toBe('172.16.0.0');
    expect(toDotted(r.broadcast)).toBe('172.31.255.255');
    expect(r.usable).toBe(1048574);
  });
  it('10.20.30.40/20', () => {
    const r = subnet(ip('10.20.30.40'), 20);
    expect(toDotted(r.network)).toBe('10.20.16.0');
    expect(toDotted(r.broadcast)).toBe('10.20.31.255');
    expect(r.usable).toBe(4094);
  });
  it('/31 and /32 (RFC 3021)', () => {
    const a = subnet(ip('10.0.0.1'), 31);
    expect(a.usable).toBe(2);
    expect(toDotted(a.first)).toBe('10.0.0.0');
    expect(toDotted(a.last)).toBe('10.0.0.1');
    const b = subnet(ip('10.0.0.1'), 32);
    expect(b.usable).toBe(1);
    expect(toDotted(b.first)).toBe('10.0.0.1');
  });
  it('/0', () => {
    const r = subnet(ip('1.2.3.4'), 0);
    expect(r.total).toBe(2 ** 32);
    expect(toDotted(r.broadcast)).toBe('255.255.255.255');
  });
  it('class and type', () => {
    expect(ipClass(ip('10.0.0.0'))).toBe('A');
    expect(ipClass(ip('172.16.0.1'))).toBe('B');
    expect(ipClass(ip('192.168.0.1'))).toBe('C');
    expect(ipClass(ip('224.0.0.1'))).toMatch(/^D/);
    expect(ipType(ip('10.0.0.0'))).toMatch(/Private/);
    expect(ipType(ip('172.31.255.255'))).toMatch(/Private/);
    expect(ipType(ip('172.32.0.0'))).toBe('Public');
    expect(ipType(ip('127.0.0.1'))).toBe('Loopback');
    expect(ipType(ip('100.64.1.1'))).toMatch(/CGNAT/);
    expect(ipType(ip('8.8.8.8'))).toBe('Public');
  });
});

describe('rangeToCidrs', () => {
  const r = (a: string, b: string) => rangeToCidrs(ip(a), ip(b)).map(fmtCidr);
  it('aligned block', () => expect(r('192.168.0.0', '192.168.0.255')).toEqual(['192.168.0.0/24']));
  it('unaligned range', () =>
    expect(r('10.0.0.1', '10.0.0.10')).toEqual(['10.0.0.1/32', '10.0.0.2/31', '10.0.0.4/30', '10.0.0.8/31', '10.0.0.10/32']));
  it('whole space', () => expect(r('0.0.0.0', '255.255.255.255')).toEqual(['0.0.0.0/0']));
  it('single address', () => expect(r('8.8.8.8', '8.8.8.8')).toEqual(['8.8.8.8/32']));
  it('top of space', () => expect(r('255.255.255.254', '255.255.255.255')).toEqual(['255.255.255.254/31']));
  it('across octets', () => expect(r('192.168.0.128', '192.168.2.63')).toEqual(['192.168.0.128/25', '192.168.1.0/24', '192.168.2.0/26']));
});
