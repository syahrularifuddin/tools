// Branch names from a task title, and the rules of `git check-ref-format --branch`.

export interface BranchInput { prefix: string; issue: string; title: string; sep: '-' | '_'; max: number; lower: boolean }

/** Words of a title: accents stripped, anything but letters/digits dropped. */
export function words(title: string): string[] {
  return title.normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/['’]/g, '')
    .split(/[^A-Za-z0-9]+/).filter(Boolean);
}

/** Issue keys keep their case and hyphen (PROJ-123); "#45" becomes "45". */
export function cleanIssue(issue: string): string {
  return issue.trim().replace(/^#/, '').replace(/[^A-Za-z0-9-]+/g, '-').replace(/^-+|-+$/g, '');
}

/** Join words, cutting at a word boundary so the whole name fits `max` characters. */
export function branchName(i: BranchInput): string {
  const prefix = i.prefix.trim().replace(/^\/+|\/+$/g, '');
  const issue = cleanIssue(i.issue);
  let name = (prefix ? `${prefix}/` : '') + (i.lower ? issue.toLowerCase() : issue);
  const max = Math.max(8, Math.floor(i.max) || 0);
  for (const raw of words(i.title)) {
    const w = i.lower ? raw.toLowerCase() : raw;
    const next = !name || name.endsWith('/') ? name + w : name + i.sep + w;
    if (next.length > max) {
      // Nothing but the prefix yet: cut the first word rather than leave the name empty.
      if (!name || name.endsWith('/')) name = next.slice(0, max);
      break;
    }
    name = next;
  }
  return name.replace(/[-_./]+$/, '');
}

/** Problems with a branch name per git-check-ref-format(1); empty when valid. */
export function checkBranch(name: string): string[] {
  const p: string[] = [];
  if (!name) return ['The name is empty.'];
  if (name === '@') p.push('A branch cannot be just "@".');
  if (name.startsWith('-')) p.push('It cannot start with a hyphen.');
  if (/\s/.test(name)) p.push('Spaces are not allowed.');
  if (/[\x00-\x1f\x7f]/.test(name)) p.push('Control characters are not allowed.');
  const bad = [...new Set(name.match(/[~^:?*[\\]/g) ?? [])];
  if (bad.length) p.push(`These characters are not allowed: ${bad.join(' ')}`);
  if (name.includes('..')) p.push('Two dots in a row ("..") are not allowed.');
  if (name.includes('@{')) p.push('The sequence "@{" is not allowed.');
  if (name.startsWith('/') || name.endsWith('/') || name.includes('//')) p.push('Slashes cannot start or end the name or appear twice in a row.');
  if (name.endsWith('.')) p.push('It cannot end with a dot.');
  if (name.split('/').some((c) => c.startsWith('.'))) p.push('No part between slashes may start with a dot.');
  if (name.split('/').some((c) => c.endsWith('.lock'))) p.push('No part between slashes may end with ".lock".');
  if (name === 'HEAD') p.push('"HEAD" is reserved.');
  return p;
}
