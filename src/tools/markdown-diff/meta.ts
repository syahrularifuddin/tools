import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'markdown-diff',
  name: 'Markdown Diff',
  description: 'Compare two Markdown files line by line and see exactly what was added or removed.',
  category: 'text',
  keywords: ['markdown diff', 'md compare', 'readme diff', 'changelog', 'docs changes'],
  aliases: ['compare markdown', 'md diff'],
  icon: 'file-diff',
  engine: 'diff-checker',
  props: { kind: 'markdown' },
  related: ['diff-checker', 'markdown-editor', 'markdown-formatter'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The Markdown source of both versions is compared line by line with the Myers algorithm, the same approach version control uses. A changed line shows as the old line removed and the new line added, side by side.</p>
<p>Run both files through the Markdown formatter first if they use different list markers or heading styles, so only real content changes remain.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { 'Original Markdown': '# Title\n\n- a', 'Changed Markdown': '# Title\n\n- a\n- b' }, expect: '1 line added' };
