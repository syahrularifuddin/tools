import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'text-analyzer',
  name: 'Text Analyzer',
  description: 'Count words, characters, sentences and paragraphs, with reading time, top words and readability.',
  category: 'text',
  keywords: ['analyze text', 'word count', 'character count', 'readability', 'flesch', 'statistics'],
  aliases: ['text statistics', 'hitung kata', 'analyse text'],
  icon: 'text-search',
  related: ['word-counter', 'character-counter', 'reading-time'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Words, characters and sentences are counted with the browser's Unicode text segmenter (<code>Intl.Segmenter</code>), so an accented letter or an emoji counts as one character and Chinese, Japanese or Thai text without spaces still splits into words. Bytes are the size of the text in UTF-8.</p>
<p>Paragraphs are blocks separated by a blank line; lines count only lines with text. Reading time is words ÷ reading speed (238 words per minute is the average for adults reading English silently); speaking time uses 150 words per minute.</p>
<p>Flesch reading ease = <code>206.835 − 1.015 × (words ÷ sentences) − 84.6 × (syllables ÷ words)</code>, with syllables estimated from vowel groups. It is shown only for English text; higher scores are easier, and 60–70 is plain English.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Text: 'The cat sat on the mat. The dog ran.' }, expect: '36 characters · 2 sentences' };
