import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'gitignore-generator',
  name: '.gitignore Generator',
  description: 'Combine .gitignore templates for 45+ languages, frameworks, editors and systems, with duplicates removed.',
  category: 'developer',
  keywords: ['gitignore', 'git', 'ignore', 'template', 'node_modules'],
  aliases: ['gitignore', 'git ignore file'],
  icon: 'file-x-2',
  related: ['git-commands', 'conventional-commit', 'git-branch-name'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Pick the stacks your project uses. Each template is a short list of build output, dependency folders, caches and local files that should not be committed; they were written for this site, not copied from a collection.</p>
<p>Sections appear in the order you pick them. With duplicate removal on, a pattern that an earlier section already lists is left out of later ones (for example <code>dist/</code> from both Node.js and Vite).</p>
<p>Pattern rules: <code>dir/</code> matches a folder anywhere, a leading <code>/</code> anchors to the repository root, <code>*</code> matches within a name, <code>**</code> across folders, and <code>!</code> re-includes something an earlier line ignored. Files Git already tracks stay tracked; untrack them with <code>git rm --cached &lt;file&gt;</code>.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { 'Extra patterns': '*.halo-notes' }, expect: ['node_modules/', '.DS_Store', '# Custom', '*.halo-notes'] };
