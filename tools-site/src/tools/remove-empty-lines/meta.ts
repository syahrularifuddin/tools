import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'remove-empty-lines',
  name: 'Remove Empty Lines',
  description: 'Delete blank lines, including lines that contain only spaces or tabs.',
  category: 'text',
  keywords: ['empty lines', 'blank lines', 'remove blank'],
  aliases: ['hapus baris kosong'],
  icon: 'list-x',
  related: ['text-cleaner', 'remove-duplicate-lines', 'sort-lines', 'reverse-lines'],
  engine: 'text-cleaner',
  props: { preset: 'empty' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Any line that is empty or contains only whitespace (spaces, tabs) is removed. The other lines keep their order and content.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Text: 'a\n\nb\n\n\nc' }, expect: '6 lines in, 3 lines out' };
