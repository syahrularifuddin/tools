import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'repeated-phrase-finder',
  name: 'Repeated Phrase Finder',
  description: 'Find phrases of 2 to 6 words that appear more than once in your text.',
  category: 'text',
  keywords: ['repeated phrases', 'n-grams', 'phrase frequency', 'repetition', 'cliches'],
  aliases: ['frasa berulang', 'ngram counter'],
  icon: 'repeat',
  related: ['duplicate-word-finder', 'text-analyzer', 'word-counter'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The text is split into words, ignoring case, and every run of 2 to 6 consecutive words (an n-gram) is counted. Phrases never cross punctuation, so the end of one sentence and the start of the next don't form a phrase.</p>
<p>"Hide phrases inside longer ones" drops a phrase when a phrase one word longer contains it and appears exactly as often, so <code>at the end of the day</code> is listed once instead of with all its pieces. Phrases made only of common words (<code>of the</code>) can be skipped too. Up to 200 phrases are listed, most frequent first.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Text: 'big red ball. big red ball again. big red ball' }, expect: 'big red ball' };
