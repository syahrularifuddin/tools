import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'remove-duplicate-lines',
  name: 'Remove Duplicate Lines',
  description: 'Delete repeated lines from a list and keep the first copy of each, in order.',
  category: 'text',
  keywords: ['duplicate', 'dedupe', 'unique lines', 'deduplicate'],
  aliases: ['hapus baris duplikat', 'unique list'],
  icon: 'copy-minus',
  related: ['text-cleaner', 'sort-lines', 'reverse-lines', 'remove-empty-lines'],
  engine: 'text-cleaner',
  props: { preset: 'dedupe' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Each line is compared with the lines before it; a line that has appeared already is removed, so the first copy stays where it was. Blank lines are not treated as duplicates. Turn on "Ignore case" to treat <code>Apple</code> and <code>apple</code> as the same, and "Trim each line" to ignore spaces at the ends.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Text: 'red\nblue\nred\ngreen\nblue' }, expect: ['5 lines in, 3 lines out', 'red blue green'] };
