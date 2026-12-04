// Page plans: the pure core of the B13 page tools (organiser, extract, delete, reorder, rotate,
// duplicate, reverse, odd/even, delete blank, split, merge, interleave). Import from here.
//
// A Plan describes the output document page by page:
//   PlanPage = { doc?, page, rotate?, size? }
//     doc     index into the list of source documents (default 0)
//     page    0-based page index in that source, or null for a blank page
//     rotate  clockwise degrees added to the page's own rotation: 0 | 90 | 180 | 270
//     size    blank pages only: [width, height] in points (default: the previous page's size, else A4)
//
// Plans (page numbers in arguments are 1-based, as typed by people; results are Plans):
//   identityPlan(total, doc?)               every page in order
//   pickPlan(pages, doc?)                   these pages, in this order (extract, odd/even)
//   deletePlan(total, pages)                every page except these
//   reversePlan(total)                      last page first
//   rotatePlan(total, pages, angle)         rotate these pages, keep the rest
//   duplicatePlan(total, pages, copies, where)  'after' each page or at the 'end'
//   orderPlan(total, order, rest)           listed pages first; with rest, then the others in order
//   mergePlan(counts)                       all pages of doc 0, then doc 1, ...
//   interleavePlan(front, back, reverseBack) front 1, back 1, front 2, ... (two documents)
//   splitGroups(total, mode, every, ranges) page groups for split: one output file each
// Helpers: move(list, from, to), shiftSelected(list, isSelected, by), addRotation(a, b), inkRatio(rgba), partName(base, group, i, n),
//   stem(fileName), plural(n, word).
//
// Applying a plan to real PDFs (pdf-lib, loaded on first use) lives in ./pages.ts:
//   loadPdf(bytes, password?) -> PDFDocument (decrypted when a password is given)
//   buildFromPlan(sources: PDFDocument[], plan) -> new PDFDocument (pages copied, metadata of source 0)
//   savePdf(doc) -> Uint8Array;  pdfBlob(bytes) -> Blob
// ./Output.svelte shows the result (pages before → after, names, sizes, download / ZIP).
import { parsePageRange } from '../pdf-viewer/logic';

export type Rotation = 0 | 90 | 180 | 270;
export interface PlanPage { doc?: number; page: number | null; rotate?: Rotation; size?: [number, number] }
export type Plan = PlanPage[];
/** A finished output file, as Output.svelte shows it. */
export interface OutPdf { name: string; blob: Blob; pages?: number }

export const A4: [number, number] = [595.28, 841.89];

const range = (n: number) => Array.from({ length: Math.max(0, n) }, (_, i) => i);

export const identityPlan = (total: number, doc = 0): Plan => range(total).map((page) => ({ doc, page }));

export const pickPlan = (pages: number[], doc = 0): Plan => pages.map((p) => ({ doc, page: p - 1 }));

export function deletePlan(total: number, pages: number[]): Plan {
  const del = new Set(pages);
  return identityPlan(total).filter((p) => !del.has((p.page as number) + 1));
}

export const reversePlan = (total: number): Plan => identityPlan(total).reverse();

/** Normalised sum of two rotations (any multiple of 90, negative allowed). */
export function addRotation(a: number, b: number): Rotation {
  return ((((Math.round((a + b) / 90) * 90) % 360) + 360) % 360) as Rotation;
}

export function rotatePlan(total: number, pages: number[], angle: number): Plan {
  const set = new Set(pages);
  return identityPlan(total).map((p) => (set.has((p.page as number) + 1) ? { ...p, rotate: addRotation(0, angle) } : p));
}

export function duplicatePlan(total: number, pages: number[], copies: number, where: 'after' | 'end'): Plan {
  const set = new Set(pages);
  const n = Math.max(0, Math.floor(copies));
  const out: Plan = [];
  const tail: Plan = [];
  for (const p of identityPlan(total)) {
    out.push(p);
    if (!set.has((p.page as number) + 1)) continue;
    for (let i = 0; i < n; i++) (where === 'after' ? out : tail).push({ ...p });
  }
  return out.concat(tail);
}

export function orderPlan(total: number, order: number[], rest: boolean): Plan {
  const plan = pickPlan(order);
  if (!rest) return plan;
  const used = new Set(order);
  return plan.concat(identityPlan(total).filter((p) => !used.has((p.page as number) + 1)));
}

export function mergePlan(counts: number[]): Plan {
  return counts.flatMap((n, doc) => identityPlan(n, doc));
}

/** Front/back scans: f1, b1, f2, b2… With reverseBack the back file runs last page first (a flipped stack). Leftovers go at the end. */
export function interleavePlan(front: number, back: number, reverseBack: boolean): Plan {
  const b = identityPlan(back, 1);
  if (reverseBack) b.reverse();
  const out: Plan = [];
  for (let i = 0; i < Math.max(front, back); i++) {
    if (i < front) out.push({ doc: 0, page: i });
    if (i < back) out.push(b[i]);
  }
  return out;
}

export type SplitMode = 'each' | 'every' | 'ranges';
export type SplitResult = { groups: number[][]; error: null } | { groups: null; error: string };

/** Page groups (1-based) for split: each page, every N pages, or comma-separated ranges ("1-3, 4, 5-"). */
export function splitGroups(total: number, mode: SplitMode, every: number, ranges: string): SplitResult {
  if (!Number.isInteger(total) || total < 1) return { groups: null, error: 'The document has no pages.' };
  if (mode === 'each') return { groups: range(total).map((i) => [i + 1]), error: null };
  if (mode === 'every') {
    if (!Number.isInteger(every) || every < 1) return { groups: null, error: 'Enter a whole number of pages, 1 or more.' };
    const groups: number[][] = [];
    for (let i = 1; i <= total; i += every) groups.push(range(Math.min(every, total - i + 1)).map((k) => i + k));
    return { groups, error: null };
  }
  const groups: number[][] = [];
  for (const part of ranges.split(/[,;]+/)) {
    if (!part.trim()) continue;
    const r = parsePageRange(part, total);
    if (r.error !== null) return { groups: null, error: r.error };
    groups.push(r.pages);
  }
  if (!groups.length) return { groups: null, error: 'Enter at least one range, e.g. 1-3, 4-6.' };
  return { groups, error: null };
}

/** "report" + [4,5,6] -> "report-pages-4-6.pdf"; one page -> "report-page-4.pdf"; scattered pages -> "report-part-2.pdf". Zero-padded to `total`. */
export function partName(base: string, group: number[], index: number, total: number): string {
  const w = String(Math.max(1, total)).length;
  const pad = (n: number) => String(n).padStart(w, '0');
  if (group.length === 1) return `${base}-page-${pad(group[0])}.pdf`;
  const contiguous = group.every((p, i) => i === 0 || p === group[i - 1] + 1);
  return contiguous ? `${base}-pages-${pad(group[0])}-${pad(group[group.length - 1])}.pdf` : `${base}-part-${index + 1}.pdf`;
}

/** Move one item; returns a new array. Out-of-range targets are clamped. */
export function move<T>(list: T[], from: number, to: number): T[] {
  if (from < 0 || from >= list.length) return list.slice();
  const out = list.slice();
  const [it] = out.splice(from, 1);
  out.splice(Math.max(0, Math.min(out.length, to)), 0, it);
  return out;
}

/** Move every selected item one place earlier (by -1) or later (by 1); a block stops at the edge. Returns a new array. */
export function shiftSelected<T>(list: T[], isSelected: (t: T) => boolean, by: -1 | 1): T[] {
  const out = list.slice();
  const order = by < 0 ? out.keys() : [...out.keys()].reverse();
  for (const i of order) {
    const j = i + by;
    if (j < 0 || j >= out.length || !isSelected(out[i]) || isSelected(out[j])) continue;
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Share of pixels with visible ink (any channel below `level`) in RGBA data; blank pages are close to 0. */
export function inkRatio(rgba: ArrayLike<number>, level = 235): number {
  const n = Math.floor(rgba.length / 4);
  if (!n) return 0;
  let ink = 0;
  for (let i = 0; i < n * 4; i += 4) {
    if (rgba[i + 3] > 16 && (rgba[i] < level || rgba[i + 1] < level || rgba[i + 2] < level)) ink++;
  }
  return ink / n;
}

/** "Report.final.PDF" -> "Report.final"; empty -> "document". */
export const stem = (name: string) => name.replace(/\.pdf$/i, '').trim() || 'document';

export const plural = (n: number, word: string) => `${n.toLocaleString('en-US')} ${word}${n === 1 ? '' : 's'}`;
