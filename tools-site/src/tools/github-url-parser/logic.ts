// Parse GitHub addresses and build related addresses as text. Nothing is requested.

export const HOST = 'github.com';
export const RAW_HOST = 'raw.githubusercontent.com';

export type Kind = 'repo' | 'folder' | 'file' | 'raw' | 'blame' | 'commit' | 'pull' | 'issue' | 'release' | 'other';

export interface Gh {
  owner: string;
  repo: string;
  kind: Kind;
  /** Branch, tag or commit SHA ('' if the address has none). */
  ref: string;
  path: string;
  /** Pull request or issue number. */
  number: string;
}

const NAME = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/;
const REPO = /^[A-Za-z0-9._-]{1,100}$/;

function make(owner: string, repo: string, rest: Partial<Gh> = {}): Gh | { error: string } {
  repo = repo.replace(/\.git$/, '');
  if (!NAME.test(owner)) return { error: `“${owner}” is not a valid GitHub user or organisation name.` };
  if (!REPO.test(repo) || repo === '.' || repo === '..') return { error: `“${repo}” is not a valid repository name.` };
  return { owner, repo, kind: 'repo', ref: '', path: '', number: '', ...rest };
}

export function parseGithub(input: string): Gh | { error: string } {
  const t = input.trim();
  if (!t) return { error: 'Enter a GitHub link, an SSH clone address or owner/repo.' };

  const ssh = /^(?:ssh:\/\/)?git@github\.com[:/]([^/\s]+)\/([^/\s]+?)\/?$/i.exec(t);
  if (ssh) return make(ssh[1], ssh[2]);
  const short = /^([A-Za-z0-9-]+)\/([A-Za-z0-9._-]+)$/.exec(t);
  if (short) return make(short[1], short[2]);

  const m = /^(?:(?:https?|git):\/\/)?(?:www\.)?([^/?#\s]+)(\/[^?#\s]*)?/i.exec(t);
  const host = m?.[1].toLowerCase() ?? '';
  const segs = (m?.[2] ?? '').split('/').filter(Boolean);
  if (host === RAW_HOST) {
    // raw.githubusercontent.com/owner/repo/<ref>/path, also …/refs/heads/<ref>/path
    const [owner = '', repo = '', ...rest] = segs;
    if (rest[0] === 'refs' && (rest[1] === 'heads' || rest[1] === 'tags')) rest.splice(0, 2);
    const [ref = '', ...path] = rest;
    return make(owner, repo, { kind: 'raw', ref, path: path.join('/') });
  }
  if (host !== HOST) return { error: 'This is not a github.com address.' };
  if (segs.length < 2) return { error: 'The link needs both an owner and a repository: github.com/owner/repo.' };

  const [owner, repo, section, a = '', ...rest] = segs;
  switch (section) {
    case undefined: return make(owner, repo);
    case 'tree': return make(owner, repo, { kind: 'folder', ref: a, path: rest.join('/') });
    case 'blob': return make(owner, repo, { kind: 'file', ref: a, path: rest.join('/') });
    case 'raw': return make(owner, repo, { kind: 'raw', ref: a, path: rest.join('/') });
    case 'blame': return make(owner, repo, { kind: 'blame', ref: a, path: rest.join('/') });
    case 'commits': return make(owner, repo, { kind: rest.length ? 'file' : 'folder', ref: a, path: rest.join('/') });
    case 'commit': return make(owner, repo, { kind: 'commit', ref: a });
    case 'pull': return make(owner, repo, { kind: 'pull', number: a });
    case 'issues': return make(owner, repo, a ? { kind: 'issue', number: a } : { kind: 'other' });
    case 'releases': return make(owner, repo, a === 'tag' && rest[0] ? { kind: 'release', ref: rest[0] } : { kind: 'other' });
    default: return make(owner, repo, { kind: 'other' });
  }
}

export const kindLabel: Record<Kind, string> = {
  repo: 'Repository', folder: 'Folder', file: 'File', raw: 'Raw file', blame: 'Blame view',
  commit: 'Commit', pull: 'Pull request', issue: 'Issue', release: 'Release',
  other: 'Repository page',
};

export interface Link { label: string; url: string }

/** Related addresses and commands, as text. */
export function links(g: Gh): Link[] {
  const base = `https://${HOST}/${g.owner}/${g.repo}`;
  const out: Link[] = [
    { label: 'Repository', url: base },
    { label: 'HTTPS clone', url: `${base}.git` },
    { label: 'SSH clone', url: `git@${HOST}:${g.owner}/${g.repo}.git` },
    { label: 'GitHub CLI', url: `gh repo clone ${g.owner}/${g.repo}` },
  ];
  const file = g.path && (g.kind === 'file' || g.kind === 'raw' || g.kind === 'blame');
  if (g.kind === 'release') {
    out.push({ label: 'Release page', url: `${base}/releases/tag/${g.ref}` });
    out.push({ label: 'ZIP of this tag', url: `${base}/archive/refs/tags/${g.ref}.zip` });
  } else if (g.kind === 'pull') {
    out.push({ label: 'Pull request', url: `${base}/pull/${g.number}` });
    out.push({ label: 'Diff', url: `${base}/pull/${g.number}.diff` });
    out.push({ label: 'Patch', url: `${base}/pull/${g.number}.patch` });
    out.push({ label: 'Check out locally', url: `gh pr checkout ${g.number}` });
  } else if (g.kind === 'issue') {
    out.push({ label: 'Issue', url: `${base}/issues/${g.number}` });
  } else if (g.kind === 'commit') {
    out.push({ label: 'Commit', url: `${base}/commit/${g.ref}` });
    out.push({ label: 'Patch', url: `${base}/commit/${g.ref}.patch` });
    out.push({ label: 'Browse files at this commit', url: `${base}/tree/${g.ref}` });
    out.push({ label: 'ZIP at this commit', url: `${base}/archive/${g.ref}.zip` });
  } else if (g.ref) {
    const p = g.path ? `/${g.path}` : '';
    if (file) {
      out.push({ label: 'File', url: `${base}/blob/${g.ref}${p}` });
      out.push({ label: 'Raw file', url: `https://${RAW_HOST}/${g.owner}/${g.repo}/${g.ref}${p}` });
      out.push({ label: 'Blame', url: `${base}/blame/${g.ref}${p}` });
    } else {
      out.push({ label: 'Folder', url: `${base}/tree/${g.ref}${p}` });
    }
    out.push({ label: 'History', url: `${base}/commits/${g.ref}${p}` });
    out.push({ label: `ZIP of ${g.ref}`, url: `${base}/archive/${g.ref}.zip` });
  } else {
    out.push({ label: 'ZIP of the default branch', url: `${base}/archive/HEAD.zip` });
  }
  return out;
}
