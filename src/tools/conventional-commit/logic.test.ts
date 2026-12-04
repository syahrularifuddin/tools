import { describe, expect, it } from 'vitest';
import { buildCommit, gitCommand, parseIssues, shQuote, type CommitInput } from './logic';

const base: CommitInput = { type: 'feat', scope: 'auth', description: 'add password reset link', body: '', breaking: false, breakingNote: '', issues: '', issueVerb: 'Closes' };

describe('buildCommit', () => {
  it('builds the spec examples', () => {
    expect(buildCommit(base).message).toBe('feat(auth): add password reset link');
    expect(buildCommit({ ...base, scope: '' }).header).toBe('feat: add password reset link');
    const b = buildCommit({ ...base, type: 'refactor', scope: 'api', description: 'drop v1 routes', breaking: true, breakingNote: 'the /v1 endpoints are gone' });
    expect(b.message).toBe('refactor(api)!: drop v1 routes\n\nBREAKING CHANGE: the /v1 endpoints are gone');
    expect(b.bump).toBe('major');
  });
  it('puts body before footers, one footer per issue', () => {
    const c = buildCommit({ ...base, body: 'Sends an email with a one-time link.\r\n', issues: '12, #34 PROJ-7' });
    expect(c.message).toBe('feat(auth): add password reset link\n\nSends an email with a one-time link.\n\nCloses #12\nCloses #34\nCloses PROJ-7');
  });
  it('maps types to version bumps', () => {
    expect(buildCommit(base).bump).toBe('minor');
    expect(buildCommit({ ...base, type: 'fix' }).bump).toBe('patch');
    expect(buildCommit({ ...base, type: 'docs' }).bump).toBe('');
  });
  it('reports problems and style warnings', () => {
    expect(buildCommit({ ...base, description: '  ' }).problems).toContain('Add a short description of the change.');
    expect(buildCommit({ ...base, scope: 'a:b' }).problems.length).toBe(1);
    expect(buildCommit({ ...base, type: 'Feat' }).problems.length).toBe(1);
    const w = buildCommit({ ...base, description: 'Added a thing.' }).warnings;
    expect(w.length).toBe(3);
    expect(buildCommit({ ...base, description: 'x'.repeat(70) }).warnings[0]).toMatch(/82 characters/);
    expect(buildCommit(base).warnings).toEqual([]);
  });
});

describe('shell helpers', () => {
  it('quotes single quotes safely', () => {
    expect(shQuote("it's")).toBe("'it'\\''s'");
    expect(shQuote('$HOME `x` "y"')).toBe("'$HOME `x` \"y\"'");
  });
  it('one -m per paragraph', () => {
    expect(gitCommand('fix: a\n\nbody line 1\nline 2')).toBe("git commit -m 'fix: a' -m 'body line 1\nline 2'");
  });
  it('parses issue lists', () => {
    expect(parseIssues(' 1;2 ,, ABC-3 ')).toEqual(['#1', '#2', 'ABC-3']);
    expect(parseIssues('')).toEqual([]);
  });
});
