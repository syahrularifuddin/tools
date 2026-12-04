import { describe, expect, it } from 'vitest';
import { solve, exactRoots, squareFree } from './logic';

describe('quadratic', () => {
  it('two real roots', () => {
    const s = solve(1, -3, 2);
    expect(s).toMatchObject({ kind: 'quadratic', disc: 1, roots: [{ re: 2, im: 0 }, { re: 1, im: 0 }], vertex: [1.5, -0.25], exact: ['2', '1'] });
  });
  it('double root', () => {
    expect(solve(1, -4, 4)).toMatchObject({ disc: 0, roots: [{ re: 2, im: 0 }], exact: ['2'] });
  });
  it('complex roots', () => {
    expect(solve(1, 2, 5)).toMatchObject({ disc: -16, roots: [{ re: -1, im: 2 }, { re: -1, im: -2 }], exact: ['−1 ± 2i'] });
  });
  it('surds', () => {
    expect(exactRoots(1, 1, -1)).toEqual(['(−1 ± √5)/2']);
    expect(exactRoots(1, 0, -2)).toEqual(['±√2']);
    expect(exactRoots(1, -2, -2)).toEqual(['1 ± √3']);
    expect(exactRoots(2, 0, 1)).toEqual(['±√2i/2']);
    expect(exactRoots(1, 0, 1)).toEqual(['±i']);
    expect(exactRoots(2, -3, 1)).toEqual(['1', '1/2']);
    expect(exactRoots(-1, 3, -2)).toEqual(['2', '1']);
  });
  it('decimal coefficients are scaled to integers', () => {
    expect(exactRoots(0.5, -1.5, 1)).toEqual(['2', '1']);
  });
  it('stable for tiny roots (no cancellation)', () => {
    const s = solve(1, -1e8, 1);
    if (s.kind !== 'quadratic') throw new Error();
    expect(s.roots[1].re).toBeCloseTo(1e-8, 20);
  });
  it('linear and degenerate', () => {
    expect(solve(0, 2, -4)).toEqual({ kind: 'linear', root: 2 });
    expect(solve(0, 2, 0)).toEqual({ kind: 'linear', root: 0 });
    expect(solve(0, 0, 3)).toEqual({ kind: 'none' });
    expect(solve(0, 0, 0)).toEqual({ kind: 'all' });
    expect(solve(NaN, 1, 1).kind).toBe('error');
    expect(solve(1e200, 1e200, 1e200).kind).toBe('error');
  });
  it('big coefficients skip exact forms', () => {
    expect(exactRoots(1e7, 1, 1)).toBeNull();
  });
  it('square-free split', () => {
    expect(squareFree(72)).toEqual([6, 2]);
    expect(squareFree(17)).toEqual([1, 17]);
  });
});
