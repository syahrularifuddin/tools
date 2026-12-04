import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'title-case',
  name: 'Title Case Converter',
  description: 'Capitalise headlines and titles, keeping short words like "of" and "the" lower case.',
  category: 'text',
  keywords: ['title case', 'headline', 'capitalize', 'capitalise'],
  aliases: ['headline case', 'judul'],
  icon: 'heading',
  related: ['case-converter', 'camel-case', 'pascal-case', 'snake-case'],
  engine: 'case-converter',
  props: { focus: 'title' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Every word gets a capital first letter except short articles, conjunctions and prepositions (a, an, the, and, but, or, of, to, in, on, at, by, for…) in the middle of a line. The first and last words, and the word after a colon, are always capitalised. Words like NASA or iPhone keep their case unless the whole text is in capitals.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Text: 'the art of war and peace' }, expect: 'The Art of War and Peace' };
