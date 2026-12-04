import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'line-numbers',
  name: 'Add or Remove Line Numbers',
  description: 'Number every line (1. 2. 3.) or strip existing numbers from a pasted list.',
  category: 'text',
  keywords: ['line numbers', 'number lines', 'numbered list'],
  aliases: ['nomor baris'],
  icon: 'list-ordered',
  related: ['text-cleaner', 'remove-duplicate-lines', 'sort-lines', 'reverse-lines'],
  engine: 'text-cleaner',
  props: { preset: 'numbers' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Add puts <code>1. </code>, <code>2. </code>… in front of each line, padded so the text lines up. Remove strips a number at the start of a line when it is followed by a dot, bracket, colon, pipe, tab or space, as in <code>1. </code>, <code>2) </code>, <code>3: </code> or <code>4 | </code>.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Text: 'alpha\nbeta' }, expect: '1. alpha 2. beta' };
