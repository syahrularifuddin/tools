import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'git-branch-name',
  name: 'Git Branch Name Generator',
  description: 'Turn a task title and issue key into a clean, valid Git branch name, and check existing names.',
  category: 'developer',
  keywords: ['git', 'branch', 'name', 'slug', 'feature branch', 'jira'],
  aliases: ['branch name generator', 'nama branch'],
  icon: 'git-branch',
  related: ['conventional-commit', 'git-commands', 'gitignore-generator'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The name is <code>prefix/issue-words-of-the-title</code>. Accents are stripped (é → e), apostrophes dropped and every other symbol becomes a separator. Words are added until the next one would pass the maximum length, so names are never cut mid-word unless the first word alone is too long.</p>
<p>The checker applies the rules of <code>git check-ref-format --branch</code>: no spaces, control characters or any of <code>~ ^ : ? * [ \\</code>; no <code>..</code> or <code>@{</code>; no leading hyphen; no part starting with a dot or ending in <code>.lock</code>; no leading, trailing or double slash; no trailing dot.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { 'Task or issue title': 'Fix café login bug', 'Check an existing name': 'my branch..' }, expect: ['feature/proj-123-fix-cafe-login-bug', 'Spaces are not allowed.'] };
