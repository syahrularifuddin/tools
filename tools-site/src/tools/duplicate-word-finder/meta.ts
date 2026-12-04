import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'duplicate-word-finder',
  name: 'Duplicate Word Finder',
  description: 'Catch accidental doubles like "the the" and see which words you use too often.',
  category: 'text',
  keywords: ['duplicate words', 'repeated words', 'proofread', 'overused words', 'double words'],
  aliases: ['kata berulang', 'word repetition checker'],
  icon: 'search-check',
  related: ['repeated-phrase-finder', 'word-counter', 'text-analyzer'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>A double is the same word twice in a row with only spaces or a line break between them, ignoring case (<code>The the</code>). Words separated by punctuation (<code>that, that</code>) and repeated numbers are not flagged. The cleaned text removes the second copy of each double.</p>
<p>The overused list counts every word without regard to case. With "Skip common words" on, very common English and Indonesian words (the, and, of, yang, dan…) and words shorter than three letters are left out, so the words you actually repeat stand out.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Text: 'I saw the the cat and and the dog' }, expect: 'I saw the cat and the dog' };
