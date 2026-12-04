// Text comparison on top of the `diff` library's Myers implementation (diffArrays).
// We tokenise ourselves so lines, words and characters share one code path and one comparator.

export type Gran = 'lines' | 'words' | 'chars';
export interface Opts { gran: Gran; ignoreCase: boolean; ignoreWs: boolean }
export interface Op { t: 'eq' | 'del' | 'add'; a: string[]; b: string[] }
export interface Result { ops: Op[]; added: number; removed: number; same: boolean }

type Change = { count?: number; added?: boolean; removed?: boolean };
export type DiffArrays = (a: string[], b: string[], o: { comparator: (x: string, y: string) => boolean; timeout: number }) => Change[] | undefined;

export const MAX_CHARS = 300_000;

const WORD = /\s+|[\p{L}\p{M}\p{N}_]+|[^\s\p{L}\p{M}\p{N}_]/gu;
const isWs = (t: string) => /^\s+$/.test(t);

export function tokenize(s: string, gran: Gran): string[] {
  const text = s.replace(/\r\n?/g, '\n');
  if (gran === 'lines') return text === '' ? [] : text.split('\n');
  if (gran === 'words') return text.match(WORD) ?? [];
  return Array.from(new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(text), (x) => x.segment);
}

export function comparator(o: Opts): (x: string, y: string) => boolean {
  const c = (t: string) => (o.ignoreCase ? t.toLowerCase() : t);
  if (o.gran === 'lines') {
    const k = (t: string) => c(o.ignoreWs ? t.replace(/\s+/g, ' ').trim() : t);
    return (x, y) => k(x) === k(y);
  }
  return (x, y) => (o.ignoreWs && isWs(x) && isWs(y)) || c(x) === c(y);
}

export function validate(a: string, b: string): string | null {
  if (a.length > MAX_CHARS || b.length > MAX_CHARS) return `Each text can be up to ${MAX_CHARS.toLocaleString('en-US')} characters.`;
  return null;
}

/** Diff two texts. Returns null when the texts are too different to finish within `timeout` ms. */
export function compareTexts(diffArrays: DiffArrays, oldText: string, newText: string, o: Opts, timeout = 1500): Result | null {
  const A = tokenize(oldText, o.gran);
  const B = tokenize(newText, o.gran);
  const changes = diffArrays(A, B, { comparator: comparator(o), timeout });
  if (!changes) return null;
  const ops: Op[] = [];
  let i = 0, j = 0, added = 0, removed = 0;
  // Tokens come from the original arrays by index: equal-by-comparator tokens keep each side's own text.
  const units = (ts: string[]) => (o.gran === 'words' ? ts.filter((t) => !isWs(t)).length : ts.length);
  for (const ch of changes) {
    const n = ch.count ?? 0;
    if (ch.added) { const b = B.slice(j, j + n); j += n; added += units(b); ops.push({ t: 'add', a: [], b }); }
    else if (ch.removed) { const a = A.slice(i, i + n); i += n; removed += units(a); ops.push({ t: 'del', a, b: [] }); }
    else { ops.push({ t: 'eq', a: A.slice(i, i + n), b: B.slice(j, j + n) }); i += n; j += n; }
  }
  return { ops, added, removed, same: !ops.some((op) => op.t !== 'eq') };
}

export interface Cell { n: number; text: string; t: 'eq' | 'del' | 'add' }
export interface Row { l: Cell | null; r: Cell | null }

/** Side-by-side rows for a line diff: a removed block is paired with the added block right after it. */
export function lineRows(ops: Op[]): Row[] {
  const rows: Row[] = [];
  let ln = 1, rn = 1;
  for (let k = 0; k < ops.length; k++) {
    const op = ops[k];
    if (op.t === 'eq') {
      op.a.forEach((t, x) => rows.push({ l: { n: ln++, text: t, t: 'eq' }, r: { n: rn++, text: op.b[x], t: 'eq' } }));
    } else if (op.t === 'del') {
      const next = ops[k + 1]?.t === 'add' ? ops[++k].b : [];
      for (let x = 0; x < Math.max(op.a.length, next.length); x++) {
        rows.push({
          l: x < op.a.length ? { n: ln++, text: op.a[x], t: 'del' } : null,
          r: x < next.length ? { n: rn++, text: next[x], t: 'add' } : null,
        });
      }
    } else {
      op.b.forEach((t) => rows.push({ l: null, r: { n: rn++, text: t, t: 'add' } }));
    }
  }
  return rows;
}

/** Inline line list: unchanged lines once, removed then added lines, each with its own number. */
export function lineList(ops: Op[]): { sign: ' ' | '-' | '+'; n: number; text: string }[] {
  const out: { sign: ' ' | '-' | '+'; n: number; text: string }[] = [];
  let ln = 1, rn = 1;
  for (const op of ops) {
    if (op.t === 'eq') for (const t of op.b) { out.push({ sign: ' ', n: rn++, text: t }); ln++; }
    else if (op.t === 'del') for (const t of op.a) out.push({ sign: '-', n: ln++, text: t });
    else for (const t of op.b) out.push({ sign: '+', n: rn++, text: t });
  }
  return out;
}

/** Plain-text diff ("- old" / "+ new" lines, or [-x-]{+y+} for words and characters), for copying. */
export function diffText(ops: Op[], gran: Gran): string {
  if (gran === 'lines') return lineList(ops).map((l) => `${l.sign} ${l.text}`).join('\n');
  return ops.map((op) => (op.t === 'eq' ? op.b.join('') : op.t === 'del' ? `[-${op.a.join('')}-]` : `{+${op.b.join('')}+}`)).join('');
}

const UNIT: Record<Gran, string> = { lines: 'line', words: 'word', chars: 'character' };
/** "3 words added". `shown` is the count formatted for display (defaults to the plain number). */
export const countText = (n: number, gran: Gran, verb: string, shown = String(n)) => `${shown} ${UNIT[gran]}${n === 1 ? '' : 's'} ${verb}`;
