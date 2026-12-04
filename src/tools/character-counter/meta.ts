import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'character-counter',
  name: 'Character Counter',
  description: 'Count characters with and without spaces, plus the size in UTF-8 bytes.',
  category: 'text',
  keywords: ['character count', 'letters', 'count characters', 'char count', 'bytes'],
  aliases: ['hitung karakter', 'letter counter'],
  icon: 'type',
  related: ['text-analyzer', 'word-counter', 'reading-time', 'sentence-counter'],
  engine: 'text-analyzer',
  props: { focus: 'chars' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Characters are counted as you see them (grapheme clusters, via <code>Intl.Segmenter</code>): <code>é</code> is one character even when typed as e plus an accent, and an emoji with a skin tone is one character. "Without spaces" leaves out spaces, tabs and line breaks. Bytes are the size of the text in UTF-8, which is what most databases and SMS gateways count.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Text: 'Café 👍🏽' }, expect: '5 without spaces · 14 bytes in UTF-8' };
