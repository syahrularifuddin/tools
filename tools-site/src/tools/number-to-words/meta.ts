import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'number-to-words',
  name: 'Number to Words',
  description: 'Write any number out in English or Indonesian (terbilang), including decimals, negatives and ordinals.',
  category: 'math',
  keywords: ['number to words', 'spell number', 'words', 'ordinal', 'english', 'indonesian'],
  aliases: ['terbilang', 'angka ke huruf', 'number speller'],
  icon: 'whole-word',
  related: ['amount-in-words', 'roman-numerals', 'number-base-converter'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The number is handled as a string of digits, so even 36-digit values are exact. Digits are split into groups of three from the right, each group is written out, and the scale word for its position is added.</p>
<ul>
<li><strong>English</strong> uses the short scale (thousand, million, billion, trillion, …, decillion) and American style without "and": <code>1234</code> is "one thousand two hundred thirty-four". Decimals are read digit by digit after "point". Ordinals change the last word: twenty-one → twenty-first, twenty → twentieth.</li>
<li><strong>Indonesian</strong> follows terbilang rules: <code>se-</code> for one in 10, 11, 100 and 1000 (sepuluh, sebelas, seratus, seribu), but "satu juta", "satu miliar", "satu triliun". Decimals follow "koma".</li>
</ul>`;

export const e2e: ToolExtras['e2e'] = { fill: { Number: '2026' }, expect: 'two thousand twenty-six' };
