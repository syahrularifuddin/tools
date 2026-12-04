import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'extract-numbers',
  name: 'Extract Numbers',
  description: 'Pull every number out of text: integers, decimals, negatives and thousands.',
  category: 'text',
  keywords: ['numbers', 'digits', 'extract numbers', 'figures'],
  aliases: ['ambil angka'],
  icon: 'binary',
  related: ['extract-text', 'extract-urls', 'extract-emails', 'extract-hashtags'],
  engine: 'extract-text',
  props: { kind: 'numbers' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Each kind is matched with a pattern and listed in the order found. "Remove duplicates" keeps the first copy (emails, hashtags and mentions ignore case; phone numbers compare only their digits). "Sort" orders the list alphabetically, or numerically for numbers.</p>
<ul><li><strong>URLs</strong>: start with <code>http://</code>, <code>https://</code> or <code>www.</code>; a trailing full stop, comma or unmatched bracket is left out.</li>
<li><strong>Emails</strong>: name@domain with a dotted domain, Unicode letters allowed.</li>
<li><strong>Hashtags</strong>: <code>#</code> followed by letters, digits or underscores, with at least one letter.</li>
<li><strong>Mentions</strong>: <code>@handle</code> not part of an email address.</li>
<li><strong>Numbers</strong>: whole numbers, decimals, signs, thousands commas and exponents, as written.</li>
<li><strong>Phone numbers</strong>: 7 to 15 digits with optional <code>+</code>, spaces, dashes, dots or brackets; dates are skipped. This is a heuristic, so check the list.</li></ul>`;

export const e2e: ToolExtras['e2e'] = { fill: { Text: 'Paid 1,250.75 for 3 items' }, expect: ['2 numbers', '1,250.75'] };
