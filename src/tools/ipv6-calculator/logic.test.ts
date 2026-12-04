import { describe, expect, it } from 'vitest';
import { parseIpv6, compress, expand, parseIpv6Cidr, ipv6Type, ipv6Network, ptrName } from './logic';

const c = (s: string) => compress(parseIpv6(s) as bigint);

describe('parseIpv6', () => {
  it('parses full, compressed and mixed forms', () => {
    expect(parseIpv6('::')).toBe(0n);
    expect(parseIpv6('::1')).toBe(1n);
    expect(parseIpv6('1::')).toBe(1n << 112n);
    expect(parseIpv6('2001:db8::1')).toBe(parseIpv6('2001:0db8:0000:0000:0000:0000:0000:0001'));
    expect(parseIpv6('::ffff:192.0.2.1')).toBe(0xffffc0000201n);
    expect(parseIpv6('::192.0.2.1')).toBe(0xc0000201n);
    expect(parseIpv6('1:2:3:4:5:6:1.2.3.4')).not.toBeNull();
    expect(parseIpv6('1:2:3:4:5:6:7::')).not.toBeNull();
    expect(parseIpv6('FFFF::')).toBe(0xffffn << 112n);
  });
  it('rejects junk', () => {
    for (const s of ['', ':', ':::', '1::2::3', '12345::', '1:2:3:4:5:6:7', '1:2:3:4:5:6:7:8:9', 'g::1', '1:2:3:4:5:6:7:8::',
      '::ffff:999.0.0.1', ':1::', '1:2:3:4:5:6:7:8:', '::1 junk', '1.2.3.4', '1:2:3:4:5:6:7:1.2.3.4'])
      expect(parseIpv6(s), s).toBeNull();
  });
});

describe('compress (RFC 5952)', () => {
  it('section 4 cases', () => {
    expect(c('2001:0db8:0000:0000:0000:0000:0000:0001')).toBe('2001:db8::1');
    expect(c('2001:db8:0:0:1:0:0:1')).toBe('2001:db8::1:0:0:1'); // first of two equal runs
    expect(c('2001:db8:0:1:1:1:1:1')).toBe('2001:db8:0:1:1:1:1:1'); // a single 0 is not shortened
    expect(c('2001:db8:0:0:0:1:0:0')).toBe('2001:db8::1:0:0'); // longest run wins
    expect(c('2001:db8:0:1:0:0:0:1')).toBe('2001:db8:0:1::1');
    expect(c('2001:DB8::ABCD')).toBe('2001:db8::abcd'); // lowercase
    expect(c('0:0:0:0:0:0:0:0')).toBe('::');
    expect(c('0:0:0:0:0:0:0:1')).toBe('::1');
    expect(c('1:0:0:0:0:0:0:0')).toBe('1::');
    expect(c('::ffff:c000:201')).toBe('::ffff:192.0.2.1');
    expect(compress(parseIpv6('::ffff:192.168.1.1') as bigint, false)).toBe('::ffff:c0a8:101');
  });
  it('expands', () => {
    expect(expand(parseIpv6('2001:db8::1') as bigint)).toBe('2001:0db8:0000:0000:0000:0000:0000:0001');
    expect(expand(0n)).toBe('0000:0000:0000:0000:0000:0000:0000:0000');
  });
});

describe('prefix, type and ptr', () => {
  it('parses CIDR', () => {
    expect(parseIpv6Cidr('2001:db8::1/64')).toEqual({ ip: parseIpv6('2001:db8::1'), prefix: 64 });
    expect(parseIpv6Cidr('::1')).toEqual({ ip: 1n, prefix: 128 });
    for (const s of ['', '::1/129', '::1/', '::1/a', '::1/64/1', 'zz/64']) expect(parseIpv6Cidr(s), s).toHaveProperty('error');
  });
  it('network range', () => {
    const r = ipv6Network(parseIpv6('2001:db8:85a3::8a2e:370:7334') as bigint, 64);
    expect(compress(r.network)).toBe('2001:db8:85a3::');
    expect(compress(r.last)).toBe('2001:db8:85a3:0:ffff:ffff:ffff:ffff');
    expect(r.size).toBe(18446744073709551616n);
    expect(ipv6Network(5n, 0).size).toBe(1n << 128n);
  });
  it('types', () => {
    expect(ipv6Type(parseIpv6('::1') as bigint)).toBe('Loopback');
    expect(ipv6Type(0n)).toBe('Unspecified');
    expect(ipv6Type(parseIpv6('fe80::1') as bigint)).toBe('Link-local');
    expect(ipv6Type(parseIpv6('fd12:3456::1') as bigint)).toMatch(/Unique local/);
    expect(ipv6Type(parseIpv6('ff02::1') as bigint)).toBe('Multicast');
    expect(ipv6Type(parseIpv6('2001:db8::1') as bigint)).toBe('Documentation');
    expect(ipv6Type(parseIpv6('2606:4700::1') as bigint)).toBe('Global unicast');
    expect(ipv6Type(parseIpv6('::ffff:1.2.3.4') as bigint)).toBe('IPv4-mapped');
  });
  it('ptr', () => {
    expect(ptrName(parseIpv6('2001:db8::567:89ab') as bigint)).toBe('b.a.9.8.7.6.5.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.8.b.d.0.1.0.0.2.ip6.arpa');
  });
});
