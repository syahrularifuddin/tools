import { describe, expect, it } from 'vitest';
import { combine, contextWindow, diffBytes } from './logic';

const b = (...x: number[]) => new Uint8Array(x);

describe('diffBytes', () => {
  it('finds the first difference and counts them', () => {
    expect(diffBytes(b(1, 2, 3, 4), b(1, 9, 3, 8))).toEqual({ first: 1, count: 2 });
    expect(diffBytes(b(1, 2), b(1, 2))).toEqual({ first: -1, count: 0 });
    expect(diffBytes(b(1, 2, 3), b(1, 2))).toEqual({ first: -1, count: 0 });
    expect(diffBytes(b(), b())).toEqual({ first: -1, count: 0 });
  });
});

describe('combine', () => {
  it('identical files', () => {
    expect(combine([{ offset: 0, diff: { first: -1, count: 0 } }], 10, 10)).toEqual({ identical: true, first: null, differing: 0, extra: 0 });
  });
  it('first difference in a later chunk keeps its absolute offset', () => {
    const r = combine([{ offset: 0, diff: { first: -1, count: 0 } }, { offset: 1048576, diff: { first: 5, count: 3 } }, { offset: 2097152, diff: { first: 0, count: 1 } }], 3e6, 3e6);
    expect(r).toEqual({ identical: false, first: 1048581, differing: 4, extra: 0 });
  });
  it('prefix: differs where the shorter file ends', () => {
    expect(combine([{ offset: 0, diff: { first: -1, count: 0 } }], 100, 120)).toEqual({ identical: false, first: 100, differing: 0, extra: 20 });
    expect(combine([], 0, 5)).toEqual({ identical: false, first: 0, differing: 0, extra: 5 });
    expect(combine([], 0, 0).identical).toBe(true);
  });
});

describe('contextWindow', () => {
  it('aligns to rows and clamps', () => {
    expect(contextWindow(0, 100)).toEqual([0, 48]);
    expect(contextWindow(37, 1000)).toEqual([16, 64]);
    expect(contextWindow(37, 40)).toEqual([16, 40]);
  });
});
