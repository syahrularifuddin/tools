import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'line-counter',
  name: 'Line Counter',
  description: 'Count the lines of text in a list, log or file, ignoring empty lines.',
  category: 'text',
  keywords: ['line count', 'count lines', 'rows'],
  aliases: ['hitung baris'],
  icon: 'rows-3',
  related: ['text-analyzer', 'word-counter', 'character-counter', 'reading-time'],
  engine: 'text-analyzer',
  props: { focus: 'lines' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The text is split at line breaks and only lines that contain something other than spaces are counted. To remove or count blank lines separately, use Remove Empty Lines.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Text: 'a\nb\n\nc' }, expect: 'Not counting empty lines · 3 words' };
