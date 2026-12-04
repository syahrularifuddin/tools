import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'smart-quotes',
  name: 'Smart Quotes to Straight',
  description: 'Replace curly quotes, long dashes and ellipses with plain ASCII characters.',
  category: 'text',
  keywords: ['smart quotes', 'curly quotes', 'straight quotes', 'ascii'],
  aliases: ['typographic quotes'],
  icon: 'quote',
  related: ['text-cleaner', 'remove-duplicate-lines', 'sort-lines', 'reverse-lines'],
  engine: 'text-cleaner',
  props: { preset: 'smart' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Curly single quotes and apostrophes become <code>'</code>, curly and angle double quotes become <code>"</code>, en dashes and minus signs become <code>-</code>, em dashes become <code>--</code>, the ellipsis character becomes <code>...</code> and non-breaking spaces become normal spaces. Useful before pasting into code, CSV files or plain-text systems.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Text: '“Hi” — it’s…' }, expect: '"Hi" -- it\'s...' };
