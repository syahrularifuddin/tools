import { describe, expect, it } from 'vitest';
import { branchName, checkBranch, cleanIssue, words, type BranchInput } from './logic';

const base: BranchInput = { prefix: 'feature', issue: 'PROJ-123', title: 'Add dark mode toggle', sep: '-', max: 60, lower: true };

describe('branchName', () => {
  it('builds prefix/issue-words', () => {
    expect(branchName(base)).toBe('feature/proj-123-add-dark-mode-toggle');
    expect(branchName({ ...base, lower: false })).toBe('feature/PROJ-123-Add-dark-mode-toggle');
    expect(branchName({ ...base, sep: '_' })).toBe('feature/proj-123_add_dark_mode_toggle');
  });
  it('works without prefix or issue', () => {
    expect(branchName({ ...base, prefix: '', issue: '' })).toBe('add-dark-mode-toggle');
    expect(branchName({ ...base, prefix: '/fix/', issue: '#45' })).toBe('fix/45-add-dark-mode-toggle');
  });
  it('strips accents, quotes and punctuation', () => {
    expect(branchName({ ...base, issue: '', title: "Fix café menu: don't crash (iOS 17)!" })).toBe('feature/fix-cafe-menu-dont-crash-ios-17');
  });
  it('cuts at word boundaries within max', () => {
    const n = branchName({ ...base, max: 30 });
    expect(n).toBe('feature/proj-123-add-dark-mode');
    expect(n.length).toBeLessThanOrEqual(30);
    expect(branchName({ ...base, issue: '', title: 'Supercalifragilisticexpialidocious', max: 16 })).toBe('feature/supercal');
  });
  it('handles empty titles', () => {
    expect(branchName({ ...base, title: '  !!! ' })).toBe('feature/proj-123');
    expect(branchName({ ...base, prefix: '', issue: '', title: '' })).toBe('');
  });
  it('every generated name passes the git rules', () => {
    for (const title of ['..weird..', 'a.lock', '@{x}', 'ends with dot.', '~^:?*[\\']) {
      const n = branchName({ ...base, title });
      expect(checkBranch(n)).toEqual([]);
    }
  });
});

describe('checkBranch (git check-ref-format)', () => {
  it('accepts normal names', () => {
    for (const n of ['main', 'feature/x-1', 'release/1.2.0', 'user/alice/wip']) expect(checkBranch(n)).toEqual([]);
  });
  it('rejects each rule', () => {
    const bad = ['', '@', '-x', 'a b', 'a~1', 'a..b', 'a@{1}', '/a', 'a/', 'a//b', 'a.', 'a/.b', 'a.lock', 'x/y.lock/z', 'HEAD', 'a\\b', 'a\tb'];
    for (const n of bad) expect(checkBranch(n).length, n).toBeGreaterThan(0);
  });
  it('lists the bad characters once', () => {
    expect(checkBranch('a?b?c*')).toEqual(['These characters are not allowed: ? *']);
  });
});

describe('helpers', () => {
  it('words and issues', () => {
    expect(words('Ünïcode  & more')).toEqual(['Unicode', 'more']);
    expect(cleanIssue(' #12 ')).toBe('12');
    expect(cleanIssue('ABC 9')).toBe('ABC-9');
  });
});
