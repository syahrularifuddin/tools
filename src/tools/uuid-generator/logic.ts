// UUID v4 (random) and v7 (Unix-time ordered) per RFC 9562, plus a parser for any UUID.
import { randomBytes, toHex } from '../secret-generator/logic';

const hyphenate = (h: string) => `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;

export function uuidV4(rand: Uint8Array = randomBytes(16)): string {
  const b = rand.slice(0, 16);
  b[6] = (b[6] & 0x0f) | 0x40; // version 4
  b[8] = (b[8] & 0x3f) | 0x80; // variant 10
  return hyphenate(toHex(b));
}

const M62 = (1n << 62n) - 1n;
const M74 = (1n << 74n) - 1n;
const big = (b: Uint8Array) => BigInt(`0x${toHex(b) || '0'}`);

/** One v7 UUID from a millisecond timestamp and 74 random bits (rand_a 12 + rand_b 62). */
export function uuidV7(ms: number, r: bigint): string {
  const u = (BigInt(ms) << 80n) | (7n << 76n) | ((r >> 62n) << 64n) | (2n << 62n) | (r & M62);
  return hyphenate(u.toString(16).padStart(32, '0'));
}

/**
 * v7 UUIDs that sort in creation order even within one millisecond (RFC 9562 §6.2, method 2):
 * the next ID in the same millisecond adds a random 1..2^32 to the previous 74 random bits.
 */
export function uuidV7Batch(count: number, now = Date.now(), rand = randomBytes): string[] {
  const out: string[] = [];
  let ms = now, r = big(rand(10)) & M74;
  r >>= 1n; // start in the lower half so increments rarely overflow
  for (let i = 0; i < count; i++) {
    if (i) {
      r += 1n + (big(rand(4)));
      if (r > M74) { ms++; r = (big(rand(10)) & M74) >> 1n; }
    }
    out.push(uuidV7(ms, r));
  }
  return out;
}

export function formatUuid(u: string, upper: boolean, hyphens: boolean): string {
  const s = hyphens ? u : u.replace(/-/g, '');
  return upper ? s.toUpperCase() : s;
}

export interface Parsed {
  hex: string; canonical: string; version: number; variant: string; kind: string; time?: Date;
}

const KINDS: Record<number, string> = {
  1: 'time-based (Gregorian, MAC address)', 2: 'DCE security', 3: 'name-based, MD5', 4: 'random',
  5: 'name-based, SHA-1', 6: 'time-based, reordered for sorting', 7: 'Unix time, sortable', 8: 'custom',
};
const GREGORIAN_OFFSET_MS = 12_219_292_800_000; // 1582-10-15 to 1970-01-01

/** Accepts hyphens or not, braces, "urn:uuid:" and any case. Returns null if it isn't a UUID. */
export function parseUuid(input: string): Parsed | null {
  const t = input.trim().toLowerCase().replace(/^urn:uuid:/, '').replace(/^\{(.*)\}$/, '$1');
  if (!/^[0-9a-f]{8}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{12}$/.test(t)) return null;
  if (t.includes('-') && t.length !== 36) return null;
  const hex = t.replace(/-/g, '');
  const canonical = hyphenate(hex);
  if (/^0{32}$/.test(hex)) return { hex, canonical, version: 0, variant: '—', kind: 'Nil UUID' };
  if (/^f{32}$/.test(hex)) return { hex, canonical, version: 15, variant: '—', kind: 'Max UUID' };
  const version = parseInt(hex[12], 16);
  const v = parseInt(hex[16], 16);
  const variant = v < 8 ? 'NCS (old)' : v < 12 ? 'RFC 9562' : v < 14 ? 'Microsoft (old)' : 'reserved';
  const p: Parsed = { hex, canonical, version, variant, kind: variant === 'RFC 9562' ? KINDS[version] ?? 'unknown version' : 'not an RFC 9562 UUID' };
  if (variant === 'RFC 9562') {
    if (version === 7) p.time = new Date(parseInt(hex.slice(0, 12), 16));
    if (version === 1 || version === 6) {
      const ticks = version === 1 ? BigInt(`0x${hex.slice(13, 16)}${hex.slice(8, 12)}${hex.slice(0, 8)}`) : BigInt(`0x${hex.slice(0, 12)}${hex.slice(13, 16)}`);
      p.time = new Date(Number(ticks / 10_000n) - GREGORIAN_OFFSET_MS); // 100 ns ticks → ms
    }
  }
  return p;
}

export function validateCount(n: number): string | null {
  return Number.isInteger(n) && n >= 1 && n <= 1000 ? null : 'How many must be a whole number from 1 to 1000.';
}
