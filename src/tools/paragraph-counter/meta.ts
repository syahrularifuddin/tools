import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'paragraph-counter',
  name: 'Paragraph Counter',
  description: 'Count paragraphs separated by blank lines, with line and word totals.',
  category: 'text',
  keywords: ['paragraph count', 'paragraphs', 'blocks'],
  aliases: ['hitung paragraf'],
  icon: 'pilcrow',
  related: ['text-analyzer', 'word-counter', 'character-counter', 'reading-time'],
  engine: 'text-analyzer',
  props: { focus: 'paragraphs' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>A paragraph is a block of text separated from the next by at least one blank line (a line that is empty or holds only spaces). Single line breaks inside a block do not start a new paragraph.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Text: 'First para.\n\nSecond para.\n\nThird.' }, expect: 'Separated by blank lines · 3 lines · 5 words' };
