// Conventional Commits 1.0.0 message builder and checks.
export const types = [
  { value: 'feat', label: 'feat: a new feature', bump: 'minor' },
  { value: 'fix', label: 'fix: a bug fix', bump: 'patch' },
  { value: 'docs', label: 'docs: documentation only', bump: '' },
  { value: 'style', label: 'style: formatting, no code change', bump: '' },
  { value: 'refactor', label: 'refactor: neither fixes nor adds', bump: '' },
  { value: 'perf', label: 'perf: performance', bump: 'patch' },
  { value: 'test', label: 'test: adding or fixing tests', bump: '' },
  { value: 'build', label: 'build: build system or dependencies', bump: '' },
  { value: 'ci', label: 'ci: CI configuration', bump: '' },
  { value: 'chore', label: 'chore: maintenance', bump: '' },
  { value: 'revert', label: 'revert: undo an earlier commit', bump: '' },
] as const;

export interface CommitInput {
  type: string; scope: string; description: string; body: string;
  breaking: boolean; breakingNote: string; issues: string; issueVerb: string;
}

export interface Commit { header: string; message: string; bump: 'major' | 'minor' | 'patch' | ''; problems: string[]; warnings: string[] }

/** "#12, 34 PROJ-7" → ["#12", "#34", "PROJ-7"] */
export function parseIssues(s: string): string[] {
  return s.split(/[\s,;]+/).filter(Boolean).map((x) => (/^\d+$/.test(x) ? `#${x}` : x));
}

export function buildCommit(i: CommitInput): Commit {
  const type = i.type.trim();
  const scope = i.scope.trim();
  const desc = i.description.trim().replace(/\s+/g, ' ');
  const header = `${type}${scope ? `(${scope})` : ''}${i.breaking ? '!' : ''}: ${desc}`;
  const footers: string[] = [];
  if (i.breaking && i.breakingNote.trim()) footers.push(`BREAKING CHANGE: ${i.breakingNote.trim()}`);
  for (const ref of parseIssues(i.issues)) footers.push(`${i.issueVerb || 'Refs'} ${ref}`);
  const body = i.body.replace(/\r\n/g, '\n').trim();
  const message = [header, body, footers.join('\n')].filter(Boolean).join('\n\n');

  const problems: string[] = [];
  const warnings: string[] = [];
  if (!/^[a-z]+$/.test(type)) problems.push('The type must be a single lowercase word such as feat or fix.');
  if (!desc) problems.push('Add a short description of the change.');
  if (scope && !/^[\w$.\-/ ]+$/.test(scope)) problems.push('The scope may not contain brackets, colons or other punctuation.');
  else if (/\s/.test(scope)) warnings.push('Scopes are usually one word, such as auth or api.');
  if (header.length > 72) warnings.push(`The first line is ${header.length} characters; keep it within 72 so it is not cut off.`);
  if (/[.!?…]$/.test(desc)) warnings.push('Leave out the full stop at the end of the description.');
  if (/^[A-Z][a-z]/.test(desc)) warnings.push('Most commit linters expect the description to start in lowercase.');
  if (/^(added|adds|fixed|fixes|updated|updates|removed|removes|changed|changes)\b/i.test(desc)) warnings.push('Use the imperative mood: "add", "fix", "update", not "added" or "fixes".');

  const bump = i.breaking ? 'major' : (types.find((t) => t.value === type)?.bump ?? '');
  return { header, message, bump, problems, warnings };
}

/** POSIX shell single-quoting: wraps in '…' and turns each ' into '\''. */
export function shQuote(s: string): string {
  return `'${s.replace(/'/g, `'\\''`)}'`;
}

/** git commit with one -m per paragraph (Git joins them with blank lines). */
export function gitCommand(message: string): string {
  return ['git commit', ...message.split('\n\n').map((p) => `-m ${shQuote(p)}`)].join(' ');
}
