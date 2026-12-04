import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'git-commands',
  name: 'Git Commands Cheat Sheet',
  description: 'Find the Git command for a task, including safe recipes to undo commits, merges and resets.',
  category: 'developer',
  keywords: ['git', 'commands', 'cheat sheet', 'undo', 'reset', 'revert', 'rebase', 'stash'],
  aliases: ['git cheatsheet', 'perintah git', 'git undo'],
  icon: 'git-merge',
  related: ['gitignore-generator', 'conventional-commit', 'git-branch-name'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Describe the task in plain words; every word must appear in the task, the command or the note. Placeholders look like <code>&lt;branch&gt;</code>: replace them, brackets included.</p>
<p>Entries marked <strong>Rewrites history</strong> change commits that others may already have. Only use them on commits you have not pushed, or coordinate and push with <code>--force-with-lease</code>. Entries marked <strong>Can lose work</strong> discard changes; <code>git reflog</code> can usually bring back commits, but never uncommitted edits.</p>
<p>Commands use the modern <code>git switch</code> and <code>git restore</code> (Git 2.23+) instead of the older all-purpose <code>git checkout</code>.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { 'What do you want to do?': 'undo last commit keep' }, expect: 'git reset --soft HEAD~1' };
