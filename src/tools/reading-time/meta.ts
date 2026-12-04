import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'reading-time',
  name: 'Reading Time Calculator',
  description: 'Estimate how long a text takes to read silently or to say out loud.',
  category: 'text',
  keywords: ['reading time', 'read time', 'speaking time', 'speech length', 'minutes'],
  aliases: ['waktu baca', 'speech timer'],
  icon: 'clock',
  related: ['text-analyzer', 'word-counter', 'character-counter', 'sentence-counter'],
  engine: 'text-analyzer',
  props: { focus: 'reading' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Reading time = <code>words ÷ reading speed</code>. The default 238 words per minute is the average silent reading speed for adults reading English non-fiction; speaking time uses 150 words per minute, a comfortable presentation pace. Change either speed to match your audience.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Text: 'one two three four five six seven eight nine ten', 'Reading speed': '60' }, expect: 'At 60 words per minute · 10 words' };
