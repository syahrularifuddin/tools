// IPv4 maths on unsigned 32-bit integers (always `>>> 0` after bit operations).
// Shared by cidr-splitter, ip-range-to-cidr and ip-converter.

export interface Cidr { ip: number; prefix: number }

/** Strict dotted quad: four decimal octets 0–255, no leading zeros (they would read as octal elsewhere). */
export function parseIp(s: string): number | null {
  const parts = s.trim().split('.');
  if (parts.length !== 4) return null;
  let n = 0;
  for (const p of parts) {
    if (!/^(0|[1-9]\d{0,2})$/.test(p) || +p > 255) return null;
    n = n * 256 + +p;
  }
  return n;
}

export const toDotted = (n: number): string => [24, 16, 8, 0].map((b) => (n >>> b) & 255).join('.');

export const maskOf = (prefix: number): number => (prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0);

/** Prefix length of a contiguous mask, or null if the mask has holes. */
export function prefixOfMask(mask: number): number | null {
  for (let p = 0; p <= 32; p++) if (maskOf(p) === mask) return p;
  return null;
}

export const toBinary = (n: number): string =>
  [24, 16, 8, 0].map((b) => ((n >>> b) & 255).toString(2).padStart(8, '0')).join('.');

/**
 * "192.168.1.10/24", "192.168.1.10/255.255.255.0", "192.168.1.10 255.255.255.0" or a bare IP (/32).
 */
export function parseCidr(input: string, bareDefault = 32): Cidr | { error: string } {
  const t = input.trim();
  if (!t) return { error: 'Enter an IPv4 address, e.g. 192.168.1.10/24.' };
  const m = t.match(/^([^\s/]+)(?:(?:\s*\/\s*|\s+)(\S+))?$/);
  if (!m) return { error: 'Use the form 192.168.1.10/24.' };
  const ip = parseIp(m[1]);
  if (ip === null) return { error: `"${m[1]}" is not a valid IPv4 address (four numbers 0–255).` };
  if (m[2] === undefined) return { ip, prefix: bareDefault };
  if (/^\d{1,2}$/.test(m[2])) {
    const prefix = +m[2];
    if (prefix > 32) return { error: 'The prefix length must be 0–32.' };
    return { ip, prefix };
  }
  const mask = parseIp(m[2]);
  if (mask === null) return { error: 'After the address, give a prefix (/24) or a mask (255.255.255.0).' };
  const prefix = prefixOfMask(mask);
  if (prefix === null) return { error: `${m[2]} is not a valid subnet mask (its 1-bits must be contiguous).` };
  return { ip, prefix };
}

export function ipClass(ip: number): string {
  const a = ip >>> 24;
  return a < 128 ? 'A' : a < 192 ? 'B' : a < 224 ? 'C' : a < 240 ? 'D (multicast)' : 'E (reserved)';
}

// Special-purpose ranges (RFC 6890 and friends), most specific first.
const SPECIAL: [string, number, string][] = [
  ['255.255.255.255', 32, 'Limited broadcast'],
  ['0.0.0.0', 8, '"This network" (RFC 1122)'],
  ['10.0.0.0', 8, 'Private (RFC 1918)'],
  ['100.64.0.0', 10, 'Shared address space / CGNAT (RFC 6598)'],
  ['127.0.0.0', 8, 'Loopback'],
  ['169.254.0.0', 16, 'Link-local (RFC 3927)'],
  ['172.16.0.0', 12, 'Private (RFC 1918)'],
  ['192.0.0.0', 24, 'IETF protocol assignments'],
  ['192.0.2.0', 24, 'Documentation (TEST-NET-1)'],
  ['192.88.99.0', 24, '6to4 relay anycast (deprecated)'],
  ['192.168.0.0', 16, 'Private (RFC 1918)'],
  ['198.18.0.0', 15, 'Benchmarking (RFC 2544)'],
  ['198.51.100.0', 24, 'Documentation (TEST-NET-2)'],
  ['203.0.113.0', 24, 'Documentation (TEST-NET-3)'],
  ['224.0.0.0', 4, 'Multicast'],
  ['240.0.0.0', 4, 'Reserved'],
];

export function ipType(ip: number): string {
  for (const [net, p, name] of SPECIAL) if (((ip & maskOf(p)) >>> 0) === parseIp(net)) return name;
  return 'Public';
}

export interface Subnet {
  ip: number; prefix: number; mask: number; wildcard: number; network: number; broadcast: number;
  first: number; last: number; total: number; usable: number;
}

export function subnet(ip: number, prefix: number): Subnet {
  const mask = maskOf(prefix);
  const wildcard = ~mask >>> 0;
  const network = (ip & mask) >>> 0;
  const broadcast = (network | wildcard) >>> 0;
  const total = 2 ** (32 - prefix);
  // RFC 3021: a /31 has two usable addresses (point-to-point); a /32 is a single host.
  const usable = prefix >= 31 ? total : total - 2;
  const first = prefix >= 31 ? network : network + 1;
  const last = prefix >= 31 ? broadcast : broadcast - 1;
  return { ip, prefix, mask, wildcard, network, broadcast, first, last, total, usable };
}

/** Smallest list of CIDR blocks covering start..end inclusive. */
export function rangeToCidrs(start: number, end: number): Cidr[] {
  const out: Cidr[] = [];
  let cur = start;
  while (cur <= end) {
    // Largest block aligned at `cur` (lowest set bit), shrunk until it fits before `end`.
    let size = cur === 0 ? 2 ** 32 : (cur & -cur) >>> 0;
    while (cur + size - 1 > end) size /= 2;
    out.push({ ip: cur, prefix: 32 - Math.log2(size) });
    cur += size;
  }
  return out;
}

export const fmtCidr = (c: Cidr): string => `${toDotted(c.ip)}/${c.prefix}`;
