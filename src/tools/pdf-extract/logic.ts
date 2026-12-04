// The page-range tools (extract, delete, reorder, rotate, duplicate, reverse, odd/even, delete blank,
// split): one operation each, all turned into page plans from ../pdf-organizer/logic.
import { parsePageRange } from '../pdf-viewer/logic';
import {
  deletePlan, duplicatePlan, orderPlan, partName, pickPlan, reversePlan, rotatePlan, splitGroups,
  type Plan, type SplitMode,
} from '../pdf-organizer/logic';

export type Op = 'extract' | 'delete' | 'reorder' | 'rotate' | 'duplicate' | 'reverse' | 'odd-even' | 'delete-blank' | 'split';
export const OPS: Op[] = ['extract', 'delete', 'reorder', 'rotate', 'duplicate', 'reverse', 'odd-even', 'delete-blank', 'split'];
export const asOp = (v: string): Op => (OPS.includes(v as Op) ? (v as Op) : 'extract');

export interface OpInput {
  pages: string; angle: number; copies: number; where: 'after' | 'end'; rest: boolean;
  which: 'odd' | 'even'; mode: SplitMode; every: number; ranges: string;
}
export interface Output { name: string; plan: Plan }
/** `field` names the input the error is about (null: the operation as a whole). */
export type ErrField = 'pages' | 'copies' | 'every' | 'ranges' | null;
export type OpResult = { outputs: Output[]; error: null; field?: undefined } | { outputs: null; error: string; field: ErrField };

/** Output documents are capped so a typo in "copies" can't build a 10,000-page file. */
export const MAX_OUT_PAGES = 2000;
export const MAX_COPIES = 20;

const SUFFIX: Record<Exclude<Op, 'split' | 'odd-even'>, string> = {
  extract: 'extracted', delete: 'pages-deleted', reorder: 'reordered', rotate: 'rotated',
  duplicate: 'duplicated', reverse: 'reversed', 'delete-blank': 'cleaned',
};

const fail = (error: string, field: ErrField = null): OpResult => ({ outputs: null, error, field });

/** The output file(s) for an operation on a document of `total` pages named `base` (no extension). */
export function outputsFor(op: Op, total: number, base: string, i: OpInput): OpResult {
  if (op === 'split') {
    const g = splitGroups(total, i.mode, i.every, i.ranges);
    if (g.error !== null) return fail(g.error, i.mode === 'every' ? 'every' : 'ranges');
    const seen = new Map<string, number>();
    const unique = (name: string) => {
      const n = (seen.get(name) ?? 0) + 1;
      seen.set(name, n);
      return n === 1 ? name : name.replace(/\.pdf$/, `-${n}.pdf`);
    };
    return { outputs: g.groups.map((pages, k) => ({ name: unique(partName(base, pages, k, total)), plan: pickPlan(pages) })), error: null };
  }
  if (op === 'odd-even') {
    if (i.which === 'even' && total < 2) return fail('This PDF has no even pages.');
    return { outputs: [{ name: `${base}-${i.which}-pages.pdf`, plan: pickPlan(parsePageRange(i.which, total).pages ?? []) }], error: null };
  }
  const one = (plan: Plan): OpResult => {
    if (!plan.length) return fail('That would leave no pages. Keep at least one.');
    if (plan.length > MAX_OUT_PAGES) return fail(`That would make ${plan.length.toLocaleString('en-US')} pages; the limit is ${MAX_OUT_PAGES.toLocaleString('en-US')}.`);
    return { outputs: [{ name: `${base}-${SUFFIX[op]}.pdf`, plan }], error: null };
  };
  if (op === 'reverse') return one(reversePlan(total));
  const required = op === 'extract' || op === 'delete' || op === 'delete-blank' || op === 'reorder';
  if (required && !i.pages.trim()) {
    return fail(op === 'reorder' ? 'Enter the new order, e.g. 3, 1, 2.' : op === 'extract' ? 'Enter the pages to extract, e.g. 1-3, 5.' : 'Enter the pages to remove, e.g. 2, 4-5.', 'pages');
  }
  const r = parsePageRange(i.pages, total);
  if (r.error !== null) return fail(r.error, 'pages');
  switch (op) {
    case 'extract': return one(pickPlan(r.pages));
    case 'delete': case 'delete-blank': return one(deletePlan(total, r.pages));
    case 'reorder': return one(orderPlan(total, r.pages, i.rest));
    case 'rotate': return one(rotatePlan(total, r.pages, i.angle));
    case 'duplicate':
      if (!Number.isInteger(i.copies) || i.copies < 1 || i.copies > MAX_COPIES) return fail(`Copies must be a whole number from 1 to ${MAX_COPIES}.`, 'copies');
      return one(duplicatePlan(total, r.pages, i.copies, i.where));
  }
  return fail('Unknown operation.');
}

/** [2, 4, 5, 6, 9] -> "2, 4-6, 9" (input is sorted and de-duplicated first). */
export function compactRanges(pages: number[]): string {
  const p = [...new Set(pages)].filter((n) => Number.isInteger(n) && n > 0).sort((a, b) => a - b);
  const out: string[] = [];
  for (let i = 0; i < p.length; i++) {
    let j = i;
    while (j + 1 < p.length && p[j + 1] === p[j] + 1) j++;
    out.push(j > i ? `${p[i]}-${p[j]}` : String(p[i]));
    i = j;
  }
  return out.join(', ');
}

/** Blank-page sensitivity: the most ink (share of pixels) a page may have and still count as blank. */
export const BLANK_LIMITS = { strict: 0.00002, scan: 0.003 } as const;
