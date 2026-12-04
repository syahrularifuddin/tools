import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'conventional-commit',
  name: 'Conventional Commit Builder',
  description: 'Write commit messages in the Conventional Commits format, with checks and the matching git command.',
  category: 'developer',
  keywords: ['conventional commits', 'commit message', 'git', 'changelog', 'semantic release', 'commitlint'],
  aliases: ['commit message generator', 'pesan commit'],
  icon: 'git-commit-horizontal',
  related: ['git-branch-name', 'semver-calculator', 'git-commands'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>A Conventional Commits 1.0.0 message is <code>type(scope)!: description</code>, an optional body after a blank line, then optional footers such as <code>BREAKING CHANGE: …</code> or <code>Closes #12</code>.</p>
<p>Release tools read the type: <code>feat</code> means a minor version, <code>fix</code> and <code>perf</code> a patch, and a <code>!</code> or a <code>BREAKING CHANGE</code> footer a major version. Other types do not trigger a release on their own.</p>
<p>The suggestions follow common commitlint defaults: first line within 72 characters, lowercase imperative description, no full stop. The git command uses one <code>-m</code> per paragraph, quoted for POSIX shells (bash, zsh).</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { 'Scope (optional)': 'ui', Description: 'add dark mode toggle' }, expect: ['feat(ui): add dark mode toggle', "git commit -m 'feat(ui): add dark mode toggle'"] };
