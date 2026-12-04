import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'word-counter',
  name: 'Word Counter',
  description: 'Count words as you type, with characters, sentences, reading time and top words.',
  category: 'text',
  keywords: ['word count', 'count words', 'essay', 'words'],
  aliases: ['hitung kata', 'jumlah kata', 'word count tool'],
  icon: 'letter-text',
  related: ['text-analyzer', 'character-counter', 'reading-time', 'sentence-counter'],
  engine: 'text-analyzer',
  props: { focus: 'words' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>A word is any run of letters or digits that the browser's Unicode word segmenter (<code>Intl.Segmenter</code>) marks as word-like, so <code>it's</code> is one word, punctuation is not a word and Chinese or Japanese text without spaces is still split into words. Numbers count as words.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Text: 'Hello world from Halo Tools' }, expect: '27 characters · 1 sentence' };
