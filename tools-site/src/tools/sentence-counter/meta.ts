import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'sentence-counter',
  name: 'Sentence Counter',
  description: 'Count sentences and the average number of words in each.',
  category: 'text',
  keywords: ['sentence count', 'sentences', 'sentence length'],
  aliases: ['hitung kalimat'],
  icon: 'text-cursor',
  related: ['text-analyzer', 'word-counter', 'character-counter', 'reading-time'],
  engine: 'text-analyzer',
  props: { focus: 'sentences' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Sentences are found with the Unicode sentence segmenter (<code>Intl.Segmenter</code>), which ends a sentence at a full stop, question or exclamation mark followed by a space or line break, and handles quotes after the punctuation. Abbreviations like "Dr." may still split a sentence. Average length = words ÷ sentences.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Text: 'Hi there. How are you? Fine!' }, expect: '2 words per sentence on average' };
