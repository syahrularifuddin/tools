import { describe, expect, it } from 'vitest';
import { hashGroups, sizeGroups, wastedBytes } from './logic';

describe('sizeGroups', () => {
  it('keeps only sizes seen more than once, biggest first', () => {
    expect(sizeGroups([10, 20, 10, 30, 20, 20, 5])).toEqual([[1, 4, 5], [0, 2]]);
    expect(sizeGroups([1, 2, 3])).toEqual([]);
    expect(sizeGroups([])).toEqual([]);
    expect(sizeGroups([0, 0])).toEqual([[0, 1]]);
  });
});

describe('hashGroups', () => {
  it('splits same-size files by content', () => {
    const sizes = [10, 20, 10, 30, 20, 20];
    const hashes = [undefined, 'b', undefined, undefined, 'c', 'b'];
    expect(hashGroups(sizeGroups(sizes), hashes)).toEqual([[1, 5]]);
    expect(hashGroups([[0, 1, 2]], ['x', 'x', 'x'])).toEqual([[0, 1, 2]]);
    expect(hashGroups([[0, 1]], ['x', 'y'])).toEqual([]);
  });

  it('only hashes files whose sizes match (others never need a hash)', () => {
    const sizes = [5, 6, 7, 6];
    const need = sizeGroups(sizes).flat();
    expect(need).toEqual([1, 3]);
  });
});

describe('wastedBytes', () => {
  it('counts every copy but one', () => {
    expect(wastedBytes([[1, 5], [0, 2, 3]], [100, 20, 100, 100, 0, 20])).toBe(20 + 200);
    expect(wastedBytes([], [])).toBe(0);
  });
});
