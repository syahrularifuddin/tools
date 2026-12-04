// IPv6 addresses as 128-bit BigInts. Text form follows RFC 4291 (parsing) and RFC 5952 (canonical output).
import { parseIp, toDotted } from '../subnet-calculator/logic';

const ALL = (1n << 128n) - 1n;

export function parseIpv6(input: string): bigint | null {
  let t = input.trim().toLowerCase();
  if (!t || /[^0-9a-f:.]/.test(t)) return null;
  let tail: number[] = [];
  const v4 = t.match(/^(.*:)(\d+\.\d+\.\d+\.\d+)$/);
  if (v4) {
    const n = parseIp(v4[2]);
    if (n === null) return null;
    tail = [n >>> 16, n & 0xffff];
    t = v4[1].endsWith('::') ? v4[1] : v4[1].slice(0, -1);
  }
  const halves = t.split('::');
  if (halves.length > 2) return null;
  const read = (h: string) => (h === '' ? [] : h.split(':'));
  const head = read(halves[0]);
  const back = halves.length === 2 ? read(halves[1]) : [];
  if (![...head, ...back].every((g) => /^[0-9a-f]{1,4}$/.test(g))) return null;
  const known = head.length + back.length + tail.length;
  if (halves.length === 1 ? known !== 8 : known > 7) return null;
  const groups = [...head.map((g) => parseInt(g, 16)), ...Array(8 - known).fill(0), ...back.map((g) => parseInt(g, 16)), ...tail];
  return groups.reduce((acc: bigint, g: number) => (acc << 16n) | BigInt(g), 0n);
}

export const groupsOf = (n: bigint): number[] => Array.from({ length: 8 }, (_, i) => Number((n >> BigInt(112 - 16 * i)) & 0xffffn));

export const isV4Mapped = (n: bigint): boolean => n >> 32n === 0xffffn;

/** RFC 5952 text: lowercase, no leading zeros, longest (first on a tie) run of ≥ 2 zero groups as "::". */
export function compress(n: bigint, mixed = true): string {
  if (mixed && isV4Mapped(n)) return `::ffff:${toDotted(Number(n & 0xffffffffn))}`;
  const g = groupsOf(n);
  let best = -1, bestLen = 0;
  for (let i = 0; i < 8; ) {
    if (g[i] !== 0) { i++; continue; }
    let j = i;
    while (j < 8 && g[j] === 0) j++;
    if (j - i > bestLen) { best = i; bestLen = j - i; }
    i = j;
  }
  const hex = g.map((x) => x.toString(16));
  if (bestLen < 2) return hex.join(':');
  return `${hex.slice(0, best).join(':')}::${hex.slice(best + bestLen).join(':')}`;
}

export const expand = (n: bigint): string => groupsOf(n).map((x) => x.toString(16).padStart(4, '0')).join(':');

export const maskOf6 = (prefix: number): bigint => ALL ^ ((1n << BigInt(128 - prefix)) - 1n);

export function parseIpv6Cidr(input: string): { ip: bigint; prefix: number } | { error: string } {
  const t = input.trim();
  if (!t) return { error: 'Enter an IPv6 address, e.g. 2001:db8::1/64.' };
  const [addr, p, extra] = t.split('/');
  if (extra !== undefined) return { error: 'Use one "/" before the prefix length.' };
  const ip = parseIpv6(addr);
  if (ip === null) return { error: `"${addr.trim()}" is not a valid IPv6 address.` };
  if (p === undefined) return { ip, prefix: 128 };
  if (!/^\s*\d{1,3}\s*$/.test(p) || +p > 128) return { error: 'The prefix length must be 0–128.' };
  return { ip, prefix: +p };
}

// Special-purpose blocks (IANA IPv6 registry), most specific first.
const TYPES: [string, number, string][] = [
  ['::', 128, 'Unspecified'],
  ['::1', 128, 'Loopback'],
  ['::ffff:0:0', 96, 'IPv4-mapped'],
  ['64:ff9b::', 96, 'IPv4/IPv6 translation (NAT64)'],
  ['100::', 64, 'Discard-only'],
  ['2001:db8::', 32, 'Documentation'],
  ['2001::', 32, 'Teredo tunnelling'],
  ['2002::', 16, '6to4'],
  ['fc00::', 7, 'Unique local (private)'],
  ['fe80::', 10, 'Link-local'],
  ['ff00::', 8, 'Multicast'],
  ['2000::', 3, 'Global unicast'],
];

export function ipv6Type(n: bigint): string {
  for (const [net, p, name] of TYPES) if ((n & maskOf6(p)) === parseIpv6(net)) return name;
  return 'Reserved';
}

export function ipv6Network(ip: bigint, prefix: number) {
  const network = ip & maskOf6(prefix);
  const size = 1n << BigInt(128 - prefix);
  return { network, last: network + size - 1n, size };
}

/** Reverse-DNS name: the 32 nibbles, least significant first, under ip6.arpa. */
export const ptrName = (n: bigint): string => [...n.toString(16).padStart(32, '0')].reverse().join('.') + '.ip6.arpa';
