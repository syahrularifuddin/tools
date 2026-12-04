import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'reverse-lines',
  name: 'Reverse Lines',
  description: 'Flip the order of lines so the last line comes first.',
  category: 'text',
  keywords: ['reverse', 'flip', 'invert order', 'upside down list'],
  aliases: ['balik urutan baris'],
  icon: 'arrow-up-down',
  related: ['text-cleaner', 'remove-duplicate-lines', 'sort-lines', 'remove-empty-lines'],
  engine: 'text-cleaner',
  props: { preset: 'reverse' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The lines are kept as they are and listed from last to first. Combine with sorting for descending order.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Text: 'one\ntwo\nthree' }, expect: 'three two one' };
