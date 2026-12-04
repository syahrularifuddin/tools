import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'trim-whitespace',
  name: 'Trim Whitespace',
  description: 'Remove spaces and tabs from the start and end of every line.',
  category: 'text',
  keywords: ['trim', 'whitespace', 'leading spaces', 'trailing spaces'],
  aliases: ['strip whitespace'],
  icon: 'scissors',
  related: ['text-cleaner', 'remove-duplicate-lines', 'sort-lines', 'reverse-lines'],
  engine: 'text-cleaner',
  props: { preset: 'trim' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Spaces, tabs and other Unicode whitespace at the beginning and end of each line are removed. Spaces between words are kept; use "Remove extra spaces" for those.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Text: '   padded   \n  text' }, expect: '8 characters removed' };
