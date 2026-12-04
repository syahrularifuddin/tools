import { describe, expect, it } from 'vitest';
import { asOp, compactRanges, outputsFor, type OpInput } from './logic';

const base: OpInput = { pages: '', angle: 90, copies: 1, where: 'after', rest: true, which: 'odd', mode: 'each', every: 2, ranges: '' };
const run = (op: Parameters<typeof outputsFor>[0], total: number, patch: Partial<OpInput> = {}) => outputsFor(op, total, 'doc', { ...base, ...patch });
const pages = (op: Parameters<typeof outputsFor>[0], total: number, patch: Partial<OpInput> = {}) =>
  run(op, total, patch).outputs?.map((o) => o.plan.map((p) => (p.page ?? -1) + 1));

describe('outputsFor', () => {
  it('extract and delete need pages', () => {
    expect(pages('extract', 5, { pages: '4-2' })).toEqual([[4, 3, 2]]);
    expect(run('extract', 5).error).toMatch(/Enter the pages/);
    expect(pages('delete', 5, { pages: '2, 4' })).toEqual([[1, 3, 5]]);
    expect(run('delete', 3, { pages: 'all' }).error).toMatch(/no pages/);
    expect(run('delete', 3, { pages: '7' }).error).toMatch(/Page 7 does not exist/);
    expect(run('delete-blank', 3, { pages: '2' }).outputs?.[0].name).toBe('doc-cleaned.pdf');
  });

  it('reorder keeps the rest unless told not to', () => {
    expect(pages('reorder', 4, { pages: '4, 2' })).toEqual([[4, 2, 1, 3]]);
    expect(pages('reorder', 4, { pages: '4, 2', rest: false })).toEqual([[4, 2]]);
    expect(run('reorder', 4).error).toMatch(/new order/);
  });

  it('rotate and duplicate default to every page', () => {
    expect(run('rotate', 2, { angle: 180 }).outputs?.[0].plan.map((p) => p.rotate)).toEqual([180, 180]);
    expect(pages('duplicate', 2, { copies: 2 })).toEqual([[1, 1, 1, 2, 2, 2]]);
    expect(run('duplicate', 2, { copies: 0 }).error).toMatch(/whole number/);
    expect(run('duplicate', 2, { copies: 2.5 }).error).toMatch(/whole number/);
    expect(run('duplicate', 500, { copies: 20 }).error).toMatch(/limit is 2,000/);
  });

  it('reverse, odd and even', () => {
    expect(pages('reverse', 3)).toEqual([[3, 2, 1]]);
    expect(pages('odd-even', 5)).toEqual([[1, 3, 5]]);
    expect(pages('odd-even', 5, { which: 'even' })).toEqual([[2, 4]]);
    expect(run('odd-even', 1, { which: 'even' }).error).toMatch(/no even pages/);
    expect(run('odd-even', 4, { which: 'even' }).outputs?.[0].name).toBe('doc-even-pages.pdf');
  });

  it('split names each part', () => {
    const r = run('split', 3);
    expect(r.outputs?.map((o) => o.name)).toEqual(['doc-page-1.pdf', 'doc-page-2.pdf', 'doc-page-3.pdf']);
    expect(run('split', 12, { mode: 'every', every: 5 }).outputs?.map((o) => o.name)).toEqual(['doc-pages-01-05.pdf', 'doc-pages-06-10.pdf', 'doc-pages-11-12.pdf']);
    expect(pages('split', 6, { mode: 'ranges', ranges: '1-2, 5-' })).toEqual([[1, 2], [5, 6]]);
    const names = run('split', 6, { mode: 'ranges', ranges: '1-2, 1-2, 1-2' }).outputs?.map((o) => o.name) ?? [];
    expect(new Set(names).size).toBe(3);
    expect(names[1]).toMatch(/-2\.pdf$/);
    expect(run('split', 6, { mode: 'ranges', ranges: '' }).error).toMatch(/at least one range/);
  });

  it('unknown op falls back to extract', () => {
    expect(asOp('nope')).toBe('extract');
    expect(asOp('split')).toBe('split');
  });
});

describe('compactRanges', () => {
  it('joins runs', () => {
    expect(compactRanges([9, 2, 4, 5, 6, 6])).toBe('2, 4-6, 9');
    expect(compactRanges([])).toBe('');
    expect(compactRanges([1])).toBe('1');
    expect(compactRanges([0, -1, 1.5, 3])).toBe('3');
  });
});
