// JavaScript regular expressions: run a pattern over text and explain its tokens.
// Pure functions; runRegex is called from worker.ts so a runaway pattern can be terminated.

export const MAX_MATCHES = 1000;
export const MAX_HIGHLIGHT = 100_000;
export const FLAG_LIST = ['g', 'i', 'm', 's', 'u', 'v', 'y'] as const;

export interface Group { name: string; value: string | null; index: number | null }
export interface Match { index: number; end: number; text: string; groups: Group[] }
export interface Segment { text: string; hit: number | null }
export interface RegexReq { pattern: string; flags: string; text: string; replacement: string; group: string; unique: boolean; dropEmpty: boolean }
export interface RegexRes {
  matches: Match[]; capped: boolean; total: number;
  segments: Segment[]; replaced: string; parts: string[]; extracted: string[];
  /** Label of each capture group in order: its name, or its number. */
  groupLabels: string[];
}

/** Keep only known flags, once each, and never u with v. */
export function cleanFlags(flags: string): string {
  let out = '';
  for (const f of FLAG_LIST) if (flags.includes(f) && !(f === 'v' && out.includes('u'))) out += f;
  return out;
}

/** Compile, returning a short message instead of throwing. */
export function compile(pattern: string, flags: string): RegExp | string {
  try { return new RegExp(pattern, cleanFlags(flags) + 'd'); }
  catch (e) { return (e instanceof Error ? e.message : String(e)).replace(/^Invalid regular expression: /, ''); }
}

/** Number of capture groups and their names, without running the pattern. */
function groupInfo(re: RegExp): { count: number; names: string[] } {
  // An alternation with the empty pattern always matches, so exec reports every group.
  const m = new RegExp(`${re.source}|`, re.flags.replace(/[gy]/g, '')).exec('');
  return { count: m ? m.length - 1 : 0, names: Object.keys(m?.groups ?? {}) };
}

export function runRegex(req: RegexReq): RegexRes {
  const re = compile(req.pattern, req.flags);
  if (typeof re === 'string') throw new Error(re);
  const { count, names } = groupInfo(re);
  const nameAt: string[] = [];
  if (names.length) {
    // Map group numbers to names by matching a probe: named groups keep source order.
    let n = 0;
    const src = re.source;
    for (let i = 0; i < src.length; i++) {
      if (src[i] === '\\') { i++; continue; }
      if (src[i] === '[') { while (i < src.length && src[i] !== ']') { if (src[i] === '\\') i++; i++; } continue; }
      if (src[i] === '(' && (src[i + 1] !== '?' || (src[i + 2] === '<' && src[i + 3] !== '=' && src[i + 3] !== '!'))) {
        n++;
        const name = src[i + 1] === '?' ? /^\(\?<([^>]+)>/.exec(src.slice(i))?.[1] : undefined;
        if (name) nameAt[n] = name;
      }
    }
  }

  const matches: Match[] = [];
  let total = 0;
  re.lastIndex = 0;
  for (;;) {
    const m = re.exec(req.text);
    if (!m) break;
    total++;
    if (matches.length < MAX_MATCHES) {
      const groups: Group[] = [];
      for (let g = 1; g < m.length; g++) groups.push({ name: nameAt[g] ?? String(g), value: m[g] ?? null, index: m.indices?.[g]?.[0] ?? null });
      matches.push({ index: m.index, end: m.index + m[0].length, text: m[0], groups });
    }
    if (!re.global) break;
    // Zero-length match: step past it (by a whole code point in u/v mode) so the loop ends.
    if (m[0] === '') re.lastIndex = m.index + ((re.unicode || re.unicodeSets) && (req.text.codePointAt(m.index) ?? 0) > 0xffff ? 2 : 1);
    if (total >= MAX_MATCHES * 50) break;
  }

  // Highlight segments over the first MAX_HIGHLIGHT characters.
  const segments: Segment[] = [];
  const limit = Math.min(req.text.length, MAX_HIGHLIGHT);
  let pos = 0;
  matches.forEach((m, i) => {
    if (m.index >= limit || m.end === m.index) return;
    if (m.index > pos) segments.push({ text: req.text.slice(pos, m.index), hit: null });
    segments.push({ text: req.text.slice(m.index, Math.min(m.end, limit)), hit: i });
    pos = Math.min(m.end, limit);
  });
  if (pos < limit) segments.push({ text: req.text.slice(pos, limit), hit: null });

  re.lastIndex = 0;
  const replaced = req.text.replace(re, req.replacement);
  re.lastIndex = 0;
  let parts = req.text.split(re).map((p) => p ?? '');
  if (req.dropEmpty) parts = parts.filter((p) => p.trim() !== '');

  const pickGroup = (m: Match) => {
    if (!req.group || req.group === '0') return m.text;
    // Duplicate named groups (one per alternative): take the one that matched.
    return m.groups.find((g, k) => (g.name === req.group && g.value !== null) || String(k + 1) === req.group)?.value ?? null;
  };
  let extracted = matches.map(pickGroup).filter((v): v is string => v !== null);
  if (req.unique) extracted = [...new Set(extracted)];

  return { matches, capped: total > matches.length, total, segments, replaced, parts, extracted, groupLabels: Array.from({ length: count }, (_, k) => nameAt[k + 1] ?? String(k + 1)) };
}
