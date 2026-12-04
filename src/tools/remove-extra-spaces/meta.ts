import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'remove-extra-spaces',
  name: 'Remove Extra Spaces',
  description: 'Collapse runs of spaces and tabs to a single space and trim each line.',
  category: 'text',
  keywords: ['extra spaces', 'double spaces', 'collapse whitespace'],
  aliases: ['hapus spasi ganda'],
  icon: 'space',
  related: ['text-cleaner', 'remove-duplicate-lines', 'sort-lines', 'reverse-lines'],
  engine: 'text-cleaner',
  props: { preset: 'spaces' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Every run of spaces, tabs and non-breaking spaces inside a line becomes one space, and spaces at the ends of lines are removed. Line breaks are kept.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Text: 'too   many    spaces' }, expect: '5 characters removed' };
