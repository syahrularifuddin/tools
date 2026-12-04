import { describe, it, expect } from 'vitest';
import { parseGithub, links, type Gh } from './logic';

const ok = (s: string) => { const r = parseGithub(s); if ('error' in r) throw new Error(r.error); return r as Gh; };
const urls = (g: Gh) => Object.fromEntries(links(g).map((l) => [l.label, l.url]));

describe('parseGithub', () => {
  it('reads repository links in every common form', () => {
    for (const s of ['https://github.com/octo-org/hello-world', 'github.com/octo-org/hello-world/', 'http://www.github.com/octo-org/hello-world.git',
      'git@github.com:octo-org/hello-world.git', 'ssh://git@github.com/octo-org/hello-world.git', 'octo-org/hello-world',
      'https://github.com/octo-org/hello-world?tab=readme#top']) {
      expect(ok(s), s).toMatchObject({ owner: 'octo-org', repo: 'hello-world', kind: 'repo', ref: '', path: '' });
    }
  });
  it('reads files, folders and blame views', () => {
    expect(ok('https://github.com/o/r/blob/main/docs/README.md')).toMatchObject({ kind: 'file', ref: 'main', path: 'docs/README.md' });
    expect(ok('https://github.com/o/r/tree/v1.2.0/src')).toMatchObject({ kind: 'folder', ref: 'v1.2.0', path: 'src' });
    expect(ok('https://github.com/o/r/tree/dev')).toMatchObject({ kind: 'folder', ref: 'dev', path: '' });
    expect(ok('https://github.com/o/r/blame/abc123/a.ts#L10')).toMatchObject({ kind: 'blame', ref: 'abc123', path: 'a.ts' });
  });
  it('reads raw links, with and without refs/heads', () => {
    expect(ok('https://raw.githubusercontent.com/o/r/main/a/b.txt')).toMatchObject({ kind: 'raw', ref: 'main', path: 'a/b.txt' });
    expect(ok('https://raw.githubusercontent.com/o/r/refs/heads/main/a.txt')).toMatchObject({ ref: 'main', path: 'a.txt' });
  });
  it('reads commits, pull requests, issues and releases', () => {
    expect(ok('https://github.com/o/r/commit/0a1b2c3')).toMatchObject({ kind: 'commit', ref: '0a1b2c3' });
    expect(ok('https://github.com/o/r/pull/42/files')).toMatchObject({ kind: 'pull', number: '42' });
    expect(ok('https://github.com/o/r/issues/7')).toMatchObject({ kind: 'issue', number: '7' });
    expect(ok('https://github.com/o/r/releases/tag/v2.0.0')).toMatchObject({ kind: 'release', ref: 'v2.0.0' });
    expect(ok('https://github.com/o/r/actions')).toMatchObject({ kind: 'other' });
  });
  it('rejects other hosts, missing parts and bad names', () => {
    expect(parseGithub('')).toHaveProperty('error');
    expect(parseGithub('https://example.com/o/r')).toHaveProperty('error');
    expect(parseGithub('https://github.com/octo-org')).toHaveProperty('error');
    expect(parseGithub('https://github.com/-bad/r')).toHaveProperty('error');
    expect(parseGithub('https://github.com/o/..')).toHaveProperty('error');
    expect(parseGithub('😀/repo')).toHaveProperty('error');
  });
});

describe('links', () => {
  it('builds file links', () => {
    expect(urls(ok('github.com/o/r/blob/main/docs/README.md'))).toMatchObject({
      'HTTPS clone': 'https://github.com/o/r.git',
      'SSH clone': 'git@github.com:o/r.git',
      'Raw file': 'https://raw.githubusercontent.com/o/r/main/docs/README.md',
      Blame: 'https://github.com/o/r/blame/main/docs/README.md',
      'ZIP of main': 'https://github.com/o/r/archive/main.zip',
    });
  });
  it('builds folder, repo and pull links', () => {
    expect(urls(ok('github.com/o/r/tree/dev/src'))).toMatchObject({ Folder: 'https://github.com/o/r/tree/dev/src', 'ZIP of dev': 'https://github.com/o/r/archive/dev.zip' });
    expect(urls(ok('o/r'))['ZIP of the default branch']).toBe('https://github.com/o/r/archive/HEAD.zip');
    expect(urls(ok('github.com/o/r/pull/5')).Diff).toBe('https://github.com/o/r/pull/5.diff');
    expect(urls(ok('github.com/o/r/releases/tag/v1'))['ZIP of this tag']).toBe('https://github.com/o/r/archive/refs/tags/v1.zip');
  });
});
