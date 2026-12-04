import { describe, expect, it } from 'vitest';
import {
  addRotation, deletePlan, duplicatePlan, identityPlan, inkRatio, interleavePlan, mergePlan, move, orderPlan,
  partName, pickPlan, plural, reversePlan, rotatePlan, shiftSelected, splitGroups, stem,
} from './logic';

const pages = (plan: { doc?: number; page: number | null }[]) => plan.map((p) => (p.page === null ? 0 : p.page + 1));

describe('plans', () => {
  it('identity, pick, delete, reverse', () => {
    expect(pages(identityPlan(3))).toEqual([1, 2, 3]);
    expect(identityPlan(0)).toEqual([]);
    expect(pages(pickPlan([3, 1]))).toEqual([3, 1]);
    expect(pages(deletePlan(5, [2, 4]))).toEqual([1, 3, 5]);
    expect(deletePlan(2, [1, 2])).toEqual([]);
    expect(pages(reversePlan(4))).toEqual([4, 3, 2, 1]);
  });

  it('rotation adds and wraps', () => {
    expect(addRotation(270, 90)).toBe(0);
    expect(addRotation(90, -180)).toBe(270);
    expect(addRotation(0, 450)).toBe(90);
    expect(rotatePlan(3, [2], -90).map((p) => p.rotate ?? 0)).toEqual([0, 270, 0]);
  });

  it('duplicate after each page or at the end', () => {
    expect(pages(duplicatePlan(3, [1, 3], 1, 'after'))).toEqual([1, 1, 2, 3, 3]);
    expect(pages(duplicatePlan(3, [2], 2, 'end'))).toEqual([1, 2, 3, 2, 2]);
    expect(pages(duplicatePlan(2, [1], 0, 'after'))).toEqual([1, 2]);
  });

  it('order with and without the rest', () => {
    expect(pages(orderPlan(4, [3, 1], true))).toEqual([3, 1, 2, 4]);
    expect(pages(orderPlan(4, [3, 1], false))).toEqual([3, 1]);
  });

  it('merge and interleave', () => {
    expect(mergePlan([2, 1]).map((p) => [p.doc, p.page])).toEqual([[0, 0], [0, 1], [1, 0]]);
    // fronts 1..3, backs scanned as a flipped stack: back page 3 is the back of front 1
    expect(interleavePlan(3, 3, true).map((p) => `${p.doc}:${(p.page ?? 0) + 1}`)).toEqual(['0:1', '1:3', '0:2', '1:2', '0:3', '1:1']);
    expect(interleavePlan(3, 1, false).map((p) => `${p.doc}:${(p.page ?? 0) + 1}`)).toEqual(['0:1', '1:1', '0:2', '0:3']);
    expect(interleavePlan(0, 0, true)).toEqual([]);
  });
});

describe('splitGroups', () => {
  it('each page and every N', () => {
    expect(splitGroups(3, 'each', 0, '').groups).toEqual([[1], [2], [3]]);
    expect(splitGroups(5, 'every', 2, '').groups).toEqual([[1, 2], [3, 4], [5]]);
    expect(splitGroups(2, 'every', 5, '').groups).toEqual([[1, 2]]);
    expect(splitGroups(5, 'every', 0, '').error).toMatch(/whole number/);
    expect(splitGroups(5, 'every', 1.5, '').error).toMatch(/whole number/);
  });

  it('ranges, open ends and errors', () => {
    expect(splitGroups(6, 'ranges', 0, '1-2, 3, 4-').groups).toEqual([[1, 2], [3], [4, 5, 6]]);
    expect(splitGroups(6, 'ranges', 0, ' ,, ').error).toMatch(/at least one/);
    expect(splitGroups(3, 'ranges', 0, '2-9').error).toMatch(/Page 9 does not exist/);
    expect(splitGroups(0, 'each', 0, '').error).toMatch(/no pages/);
  });
});

describe('helpers', () => {
  it('part names', () => {
    expect(partName('a', [4], 0, 12)).toBe('a-page-04.pdf');
    expect(partName('a', [4, 5, 6], 1, 9)).toBe('a-pages-4-6.pdf');
    expect(partName('a', [1, 3], 1, 9)).toBe('a-part-2.pdf');
  });

  it('move clamps and copies', () => {
    const l = ['a', 'b', 'c'];
    expect(move(l, 0, 2)).toEqual(['b', 'c', 'a']);
    expect(move(l, 2, -5)).toEqual(['c', 'a', 'b']);
    expect(move(l, 9, 0)).toEqual(l);
    expect(l).toEqual(['a', 'b', 'c']);
  });

  it('shift selected items as a block', () => {
    const sel = (x: string) => x === x.toUpperCase();
    expect(shiftSelected(['a', 'B', 'C', 'd'], sel, -1)).toEqual(['B', 'C', 'a', 'd']);
    expect(shiftSelected(['a', 'B', 'C', 'd'], sel, 1)).toEqual(['a', 'd', 'B', 'C']);
    expect(shiftSelected(['A', 'b', 'C'], sel, -1)).toEqual(['A', 'C', 'b']);
    expect(shiftSelected(['a', 'B'], sel, 1)).toEqual(['a', 'B']);
    expect(shiftSelected([], sel, 1)).toEqual([]);
  });

  it('ink ratio', () => {
    const white = new Uint8ClampedArray(400).fill(255);
    expect(inkRatio(white)).toBe(0);
    const some = white.slice();
    some.set([0, 0, 0, 255], 0);
    expect(inkRatio(some)).toBe(0.01);
    const transparent = new Uint8ClampedArray(8); // two transparent black pixels
    expect(inkRatio(transparent)).toBe(0);
    expect(inkRatio([])).toBe(0);
  });

  it('stem and plural', () => {
    expect(stem('Report.final.PDF')).toBe('Report.final');
    expect(stem('.pdf')).toBe('document');
    expect(plural(1, 'page')).toBe('1 page');
    expect(plural(1200, 'page')).toBe('1,200 pages');
  });
});
