import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'sentence-case',
  name: 'Sentence Case Converter',
  description: 'Fix text typed in caps: lowercase it and capitalise the start of each sentence.',
  category: 'text',
  keywords: ['sentence case', 'capitalize sentences', 'fix caps lock'],
  aliases: ['caps lock fix'],
  icon: 'text-initial',
  related: ['case-converter', 'camel-case', 'pascal-case', 'snake-case'],
  engine: 'case-converter',
  props: { focus: 'sentence' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Text is lower-cased, then the first letter after the start, a full stop, question mark, exclamation mark or line break is capitalised, as is the word "I". Names and places are not recognised, so check them afterwards.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Text: 'THIS IS SHOUTING. PLEASE STOP.' }, expect: 'This is shouting. Please stop.' };
