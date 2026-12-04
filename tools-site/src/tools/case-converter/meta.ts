import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'case-converter',
  name: 'Case Converter',
  description: 'Convert text to camelCase, snake_case, kebab-case, Title Case and more, all at once.',
  category: 'text',
  keywords: ['case', 'convert', 'camelcase', 'snake case', 'kebab case', 'title case', 'uppercase', 'lowercase'],
  aliases: ['text case changer', 'ubah huruf besar kecil'],
  icon: 'case-sensitive',
  related: ['slug-generator', 'text-cleaner', 'word-counter'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Programmer cases (camel, Pascal, snake, kebab, constant, dot, path) first split the text into words: at spaces and punctuation, where a lower-case letter meets a capital (<code>userName</code> → user, Name) and at the end of an acronym (<code>XMLHttp</code> → XML, Http). Apostrophes are dropped, so <code>don't</code> stays one word. The words are then joined with the case's separator. Each line is converted separately.</p>
<p>Title case capitalises every word except short articles, conjunctions and prepositions (a, an, the, and, of, to, in…) in the middle of a line. Sentence case lowercases everything and capitalises the first letter of each sentence and the word "I". Both keep words like NASA or iPhone as typed, unless the whole text is in capitals.</p>
<p>Letters with accents and non-Latin scripts are kept and change case using Unicode rules (ß becomes SS in upper case).</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Text: 'user first name' }, expect: ['userFirstName', 'USER_FIRST_NAME', 'user-first-name'] };
