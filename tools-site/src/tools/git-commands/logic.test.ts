import { describe, expect, it } from 'vitest';
import items from './data';
import { groups } from './logic';
import { searchRef } from '../http-status/ref';

describe('git commands data', () => {
  it('every entry is a git command in a known group', () => {
    const known = new Set(groups.map((g) => g.value));
    for (const i of items) {
      expect(known.has(i.group)).toBe(true);
      for (const line of (i.code ?? '').split('\n')) expect(line).toMatch(/^git /);
    }
    expect(items.length).toBeGreaterThan(70);
  });
  it('flags destructive recipes', () => {
    expect(items.find((i) => i.code === 'git reset --hard HEAD~1')?.tag).toBe('Can lose work');
    expect(items.find((i) => i.code?.startsWith('git revert <commit>'))?.tag).toBeUndefined();
  });
});

describe('search', () => {
  it('finds undo recipes by plain words', () => {
    const r = searchRef(items, 'undo last commit keep');
    expect(r[0].code).toBe('git reset --soft HEAD~1');
  });
  it('finds by command text', () => {
    expect(searchRef(items, 'reflog').length).toBeGreaterThan(1);
    expect(searchRef(items, 'stash pop')[0].code).toBe('git stash pop');
  });
});
