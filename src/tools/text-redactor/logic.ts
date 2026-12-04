// Find personal data in text and replace it. Detectors run in priority order; a later match that
// overlaps an earlier one is skipped (so an email inside a URL is redacted once, as a URL or email).

export type Kind = 'email' | 'url' | 'card' | 'iban' | 'ip' | 'phone' | 'custom';
export type Style = 'redacted' | 'block' | 'label';
export const KINDS: Kind[] = ['email', 'url', 'card', 'iban', 'ip', 'phone', 'custom'];
export const LABEL: Record<Kind, string> = { email: 'EMAIL', url: 'URL', card: 'CARD', iban: 'IBAN', ip: 'IP', phone: 'PHONE', custom: 'CUSTOM' };

export interface Match { kind: Kind; start: number; end: number; text: string }

const digits = (s: string) => s.replace(/\D/g, '');

/** Luhn checksum (payment card numbers). */
export function luhn(num: string): boolean {
  const d = digits(num);
  if (!d) return false;
  let sum = 0;
  for (let i = 0; i < d.length; i++) {
    let n = Number(d[d.length - 1 - i]);
    if (i % 2) { n *= 2; if (n > 9) n -= 9; }
    sum += n;
  }
  return sum % 10 === 0;
}

/** IBAN mod-97 check (ISO 13616). */
export function ibanValid(s: string): boolean {
  const v = s.replace(/\s/g, '').toUpperCase();
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(v)) return false;
  const moved = v.slice(4) + v.slice(0, 4);
  let rem = 0;
  for (const ch of moved) {
    const n = ch >= 'A' ? String(ch.charCodeAt(0) - 55) : ch;
    for (const c of n) rem = (rem * 10 + Number(c)) % 97;
  }
  return rem === 1;
}

function ipv6(s: string): boolean {
  const parts = s.split('::');
  if (parts.length > 2) return false;
  const groups = parts.flatMap((p) => (p ? p.split(':') : []));
  if (!groups.every((g) => /^[0-9a-f]{1,4}$/i.test(g))) return false;
  return parts.length === 2 ? groups.length <= 7 : groups.length === 8;
}

const B = '(?<![\\p{L}\\p{N}_])'; // start boundary that also works for non-Latin text
const E = '(?![\\p{L}\\p{N}_])';
const RX: Record<Exclude<Kind, 'custom'>, RegExp> = {
  // Start only where the local part starts: an unanchored start retries every position of a long run (O(n²)).
  email: new RegExp(`(?<![\\p{L}\\p{N}._%+-])[\\p{L}\\p{N}._%+-]+@[\\p{L}\\p{N}-]+(?:\\.[\\p{L}\\p{N}-]+)*\\.\\p{L}{2,}${E}`, 'gu'),
  url: /\b(?:https?:\/\/|www\.)[^\s<>"']+[^\s<>"'.,;:!?)\]}]/giu,
  card: new RegExp(`(?<![\\p{L}\\p{N}_+])\\d(?:[ -]?\\d){12,18}${E}`, 'gu'),
  iban: new RegExp(`${B}[A-Z]{2}\\d{2}(?: ?[A-Z0-9]{4}){2,7}(?: ?[A-Z0-9]{1,3})?${E}`, 'gu'),
  ip: new RegExp(`${B}(?:(?:25[0-5]|2[0-4]\\d|1\\d\\d|[1-9]?\\d)\\.){3}(?:25[0-5]|2[0-4]\\d|1\\d\\d|[1-9]?\\d)(?![\\p{L}\\p{N}_]|\\.\\d)|${B}[0-9a-f:]*::?[0-9a-f:]+${E}`, 'giu'),
  phone: new RegExp(`(?<![\\p{L}\\p{N}_+])\\+?\\(?\\d[\\d \\t().-]{6,}\\d${E}`, 'gu'),
};

const CHECK: Partial<Record<Kind, (s: string) => boolean>> = {
  card: (s) => luhn(s),
  iban: (s) => ibanValid(s),
  ip: (s) => (s.includes(':') ? ipv6(s) : !/^\d+\.\d+\.\d+\.\d+\.\d/.test(s)),
  phone: (s) => {
    const n = digits(s).length;
    if (n < 8 || n > 15) return false;
    if (/^\d{4}-\d{2}-\d{2}|^\d{1,2}[./-]\d{1,2}[./-]\d{2,4}$/.test(s)) return false; // dates (with or without a time)
    return !/^\d{1,3}(?:\.\d{1,3}){3}$/.test(s); // IP-like, but not a valid address
  },
};

const escapeRx = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Comma- or newline-separated words and phrases. */
export const parseCustom = (s: string) => [...new Set(s.split(/[,\n]/).map((w) => w.trim()).filter(Boolean))];

export function findMatches(text: string, enabled: Kind[], custom: string[] = []): Match[] {
  let taken: Match[] = [];
  for (const kind of KINDS) {
    if (!enabled.includes(kind)) continue;
    let rx: RegExp;
    if (kind === 'custom') {
      if (!custom.length) continue;
      const alts = [...custom].sort((x, y) => y.length - x.length).map(escapeRx).join('|');
      rx = new RegExp(`${B}(?:${alts})${E}`, 'giu');
    } else rx = new RegExp(RX[kind].source, RX[kind].flags);
    const ok = CHECK[kind] ?? (() => true);
    for (const m of text.matchAll(rx)) {
      let t = m[0];
      // An IBAN pattern can swallow a following capitalised 4-letter word: drop trailing groups until it checks out.
      if (kind === 'iban') while (!ok(t) && / \S+$/.test(t)) t = t.replace(/ \S+$/, '');
      const start = m.index, end = start + t.length;
      if (!ok(t)) continue;
      // Partial overlap with an earlier (higher-priority) match: skip. Fully containing earlier matches
      // (a URL with an email inside): this match replaces them, so the whole thing is redacted.
      const inside = (x: Match) => start <= x.start && x.end <= end && end - start > x.end - x.start;
      if (taken.some((x) => x.start < end && start < x.end && !inside(x))) continue;
      taken = taken.filter((x) => x.end <= start || x.start >= end);
      taken.push({ kind, start, end, text: t });
    }
  }
  return taken.sort((a, b) => a.start - b.start);
}

const graphemes = (s: string) => [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(s)].length;

export function replacement(m: Match, style: Style): string {
  if (style === 'block') return '█'.repeat(graphemes(m.text));
  if (style === 'label') return `[${LABEL[m.kind]}]`;
  return '[REDACTED]';
}

export function redact(text: string, matches: Match[], style: Style): string {
  let out = '', i = 0;
  for (const m of matches) { out += text.slice(i, m.start) + replacement(m, style); i = m.end; }
  return out + text.slice(i);
}

export function counts(matches: Match[]): Record<Kind, number> {
  const c = Object.fromEntries(KINDS.map((k) => [k, 0])) as Record<Kind, number>;
  for (const m of matches) c[m.kind]++;
  return c;
}
