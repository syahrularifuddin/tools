import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'sort-lines',
  name: 'Sort Lines',
  description: 'Sort lines alphabetically, naturally (2 before 10) or by length, ascending or reversed.',
  category: 'text',
  keywords: ['sort', 'alphabetical', 'order', 'natural sort'],
  aliases: ['urutkan baris', 'sort alphabetically'],
  icon: 'arrow-down-a-z',
  related: ['text-cleaner', 'remove-duplicate-lines', 'reverse-lines', 'remove-empty-lines'],
  engine: 'text-cleaner',
  props: { preset: 'sort' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>A–Z uses your language's collation, so accented letters sort next to their base letters. Natural sorting compares runs of digits as numbers (<code>file2</code> before <code>file10</code>). Length sorts by the number of characters, then alphabetically. "Reverse order" turns any of them into descending order; "Ignore case" makes upper and lower case equal.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Text: 'cherry\napple\nbanana' }, expect: 'apple banana cherry' };
