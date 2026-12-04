// Checksum helpers for the page. The hash code is in hashers.ts (used by the worker); it is re-exported
// here for other tools, and has no import-time side effects, so pages that don't use it don't ship it.
export { Sha1, Sha256, Sha512, createHasher } from './hashers';

export type Algo = 'MD5' | 'SHA-1' | 'SHA-256' | 'SHA-384' | 'SHA-512';
export const ALGOS: Algo[] = ['MD5', 'SHA-1', 'SHA-256', 'SHA-384', 'SHA-512'];
/** Hex length of each digest, used to guess the algorithm of a pasted checksum. */
export const HEX_LENGTH: Record<Algo, number> = { MD5: 32, 'SHA-1': 40, 'SHA-256': 64, 'SHA-384': 96, 'SHA-512': 128 };

/** Accepts "abc123…", "SHA256 (file) = abc…", "abc…  file.iso"; returns lowercase hex or ''. */
export function normalizeChecksum(text: string): string {
  const m = text.toLowerCase().match(/\b[0-9a-f]{32,128}\b/);
  return m ? m[0] : '';
}

export function algoForLength(hexLength: number): Algo | null {
  return ALGOS.find((a) => HEX_LENGTH[a] === hexLength) ?? null;
}

/**
 * Compare a normalised expected checksum with the file's hex digest. Returns the other algorithm
 * when the expected value has that algorithm's length, so the page asks to switch instead of saying "no match".
 */
export function compareChecksum(expected: string, hex: string, algo: Algo): 'match' | 'differs' | Algo | null {
  if (!expected) return null;
  if (expected === hex) return 'match';
  const other = algoForLength(expected.length);
  return other && other !== algo ? other : 'differs';
}

/** "273 B", "4.20 MB": decimal units like lib/files fmtBytes, without pulling that shared chunk into the page. */
export function fmtSize(n: number): string {
  if (!Number.isFinite(n) || n < 0) return '—';
  if (n < 1000) return `${n} B`;
  const units = ['kB', 'MB', 'GB', 'TB'];
  let v = n, i = -1;
  do { v /= 1000; i++; } while (v >= 1000 && i < units.length - 1);
  return `${v.toFixed(v < 10 ? 2 : v < 100 ? 1 : 0)} ${units[i]}`;
}
