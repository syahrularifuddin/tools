import { describe, expect, it } from 'vitest';
import { solve } from './logic';

const N = NaN;

describe('proportion', () => {
  it('solves each position', () => {
    expect(solve({ a: 3, b: 4, c: 9, d: N })).toEqual({ kind: 'solved', key: 'd', value: 12 });
    expect(solve({ a: N, b: 4, c: 9, d: 12 })).toEqual({ kind: 'solved', key: 'a', value: 3 });
    expect(solve({ a: 3, b: N, c: 9, d: 12 })).toEqual({ kind: 'solved', key: 'b', value: 4 });
    expect(solve({ a: 3, b: 4, c: N, d: 12 })).toEqual({ kind: 'solved', key: 'c', value: 9 });
    expect(solve({ a: 2, b: 5, c: N, d: 40 })).toEqual({ kind: 'solved', key: 'c', value: 16 });
  });
  it('no float noise', () => {
    expect(solve({ a: 0.1, b: 0.3, c: 0.2, d: N })).toEqual({ kind: 'solved', key: 'd', value: 0.6 });
  });
  it('checks a complete proportion', () => {
    expect(solve({ a: 2, b: 4, c: 3, d: 6 })).toEqual({ kind: 'check', holds: true });
    expect(solve({ a: 2, b: 4, c: 3, d: 7 })).toEqual({ kind: 'check', holds: false });
  });
  it('errors', () => {
    expect(solve({ a: N, b: N, c: 1, d: 2 }).kind).toBe('error');
    expect(solve({ a: 1, b: 0, c: 1, d: N }).kind).toBe('error');
    expect(solve({ a: 0, b: 2, c: 1, d: N }).kind).toBe('error');
    expect(solve({ a: 1, b: N, c: 0, d: 2 }).kind).toBe('error');
    expect(solve({ a: 1, b: 1e300, c: 1e300, d: N }).kind).toBe('error');
  });
  it('zero numerator is fine', () => {
    expect(solve({ a: 0, b: 2, c: N, d: 5 })).toEqual({ kind: 'solved', key: 'c', value: 0 });
  });
  it('zero partner with zero numerator: any value works', () => {
    const r = solve({ a: 0, b: 5, c: 0, d: N });
    expect(r.kind === 'error' && r.error).toMatch(/any non-zero D/);
  });
  it('a zero denominator answer means no solution', () => {
    expect(solve({ a: 2, b: 5, c: 0, d: N }).kind).toBe('error');
    expect(solve({ a: 0, b: N, c: 3, d: 10 }).kind).toBe('error');
  });
  it('extreme magnitudes', () => {
    expect(solve({ a: 1e-170, b: 1e-170, c: 2e-170, d: 1e-170 })).toEqual({ kind: 'check', holds: false });
    expect(solve({ a: 1e170, b: 1e170, c: 1e170, d: 1e170 })).toEqual({ kind: 'check', holds: true });
    expect(solve({ a: 1e200, b: N, c: 1e300, d: 1e200 })).toEqual({ kind: 'solved', key: 'b', value: 1e100 });
    expect(solve({ a: 1e-200, b: N, c: 1, d: 1e-200 }).kind).toBe('error');
  });
  it('middle steps out of range', () => {
    expect(solve({ a: N, b: 1e-200, c: 1e200, d: 1e-200 })).toEqual({ kind: 'solved', key: 'a', value: 1e200 });
    expect(solve({ a: 1e200, b: 1e200, c: 1e-200, d: N })).toEqual({ kind: 'solved', key: 'd', value: 1e-200 });
    expect(solve({ a: N, b: 1e200, c: 1e-200, d: 1e200 })).toEqual({ kind: 'solved', key: 'a', value: 1e-200 });
    expect(solve({ a: 1e-200, b: 1e200, c: 3e-200, d: 1e200 })).toEqual({ kind: 'check', holds: false });
    expect(solve({ a: 1e200, b: 1e-200, c: 1e200, d: 1e-200 })).toEqual({ kind: 'check', holds: true });
  });
});
