import { parseIp, toDotted, toBinary } from '../subnet-calculator/logic';
import { parseIpv6, compress, isV4Mapped } from '../ipv6-calculator/logic';

export type Detected = { n: number; format: string } | { error: string };

/** Read an IPv4 address in any common notation. */
export function detect(input: string): Detected {
  const t = input.trim().replace(/\s+/g, '');
  if (!t) return { error: 'Enter an IPv4 address in any form, e.g. 192.168.1.1 or 3232235777.' };
  if (t.includes(':')) {
    const v6 = parseIpv6(t);
    if (v6 === null) return { error: 'That is not a valid IPv6 address.' };
    if (!isV4Mapped(v6)) return { error: 'Only IPv4-mapped IPv6 addresses (::ffff:…) convert to IPv4.' };
    return { n: Number(v6 & 0xffffffffn), format: 'IPv4-mapped IPv6' };
  }
  if (/^0x[0-9a-f]{1,8}$/i.test(t)) return { n: parseInt(t.slice(2), 16), format: 'Hexadecimal' };
  if (/^0b[01]{1,32}$/i.test(t)) return { n: parseInt(t.slice(2), 2), format: 'Binary' };
  if (/^[01]{8}(\.[01]{8}){3}$/.test(t)) return { n: parseInt(t.replace(/\./g, ''), 2), format: 'Dotted binary' };
  if (/^\d+$/.test(t)) {
    const n = Number(t);
    return n <= 0xffffffff ? { n, format: 'Decimal integer' } : { error: 'A decimal IPv4 address is at most 4294967295.' };
  }
  const n = parseIp(t);
  return n === null ? { error: 'Not a recognised IPv4 form. Try 192.168.1.1, 3232235777, 0xC0A80101 or ::ffff:c0a8:101.' } : { n, format: 'Dotted decimal' };
}

export function formats(n: number) {
  const hex = n.toString(16).toUpperCase().padStart(8, '0');
  const big = BigInt(n) | 0xffff00000000n;
  return {
    dotted: toDotted(n),
    decimal: String(n),
    hex: `0x${hex}`,
    dottedHex: [24, 16, 8, 0].map((b) => ((n >>> b) & 255).toString(16).toUpperCase().padStart(2, '0')).join('.'),
    binary: toBinary(n),
    octal: `0${n.toString(8)}`,
    mapped: compress(big),
    mappedHex: compress(big, false),
    ptr: `${toDotted(n).split('.').reverse().join('.')}.in-addr.arpa`,
  };
}
