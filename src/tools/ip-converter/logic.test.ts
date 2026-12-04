import { describe, expect, it } from 'vitest';
import { detect, formats } from './logic';

const n = (s: string) => {
  const d = detect(s);
  if ('error' in d) throw new Error(`${s}: ${d.error}`);
  return d.n;
};

describe('ip-converter', () => {
  it('192.168.1.1 in every form', () => {
    const f = formats(3232235777);
    expect(f.dotted).toBe('192.168.1.1');
    expect(f.decimal).toBe('3232235777');
    expect(f.hex).toBe('0xC0A80101');
    expect(f.dottedHex).toBe('C0.A8.01.01');
    expect(f.binary).toBe('11000000.10101000.00000001.00000001');
    expect(f.octal).toBe('030052000401');
    expect(f.mapped).toBe('::ffff:192.168.1.1');
    expect(f.mappedHex).toBe('::ffff:c0a8:101');
    expect(f.ptr).toBe('1.1.168.192.in-addr.arpa');
  });
  it('detects every input form', () => {
    for (const s of ['192.168.1.1', '3232235777', '0xC0A80101', '0xc0a80101', '0b11000000101010000000000100000001',
      '11000000.10101000.00000001.00000001', '::ffff:c0a8:101', '::ffff:192.168.1.1', '0:0:0:0:0:ffff:c0a8:0101'])
      expect(n(s), s).toBe(3232235777);
  });
  it('edges', () => {
    expect(n('0')).toBe(0);
    expect(n('4294967295')).toBe(4294967295);
    expect(formats(0).hex).toBe('0x00000000');
    expect(formats(0).octal).toBe('00');
    expect(formats(0).mapped).toBe('::ffff:0.0.0.0');
  });
  it('rejects junk', () => {
    for (const s of ['', '4294967296', '999.1.1.1', '0x1FFFFFFFF', '2001:db8::1', 'hello', '1.2.3', '::ffff:zz'])
      expect(detect(s), s).toHaveProperty('error');
  });
});
