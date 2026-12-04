import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'extract-phone-numbers',
  name: 'Extract Phone Numbers',
  description: 'Find phone numbers in text in local and international formats.',
  category: 'text',
  keywords: ['phone numbers', 'telephone', 'mobile numbers', 'contacts'],
  aliases: ['ambil nomor telepon', 'nomor hp'],
  icon: 'phone',
  related: ['extract-text', 'extract-urls', 'extract-emails', 'extract-hashtags'],
  engine: 'extract-text',
  props: { kind: 'phones' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Each kind is matched with a pattern and listed in the order found. "Remove duplicates" keeps the first copy (emails, hashtags and mentions ignore case; phone numbers compare only their digits). "Sort" orders the list alphabetically, or numerically for numbers.</p>
<ul><li><strong>URLs</strong>: start with <code>http://</code>, <code>https://</code> or <code>www.</code>; a trailing full stop, comma or unmatched bracket is left out.</li>
<li><strong>Emails</strong>: name@domain with a dotted domain, Unicode letters allowed.</li>
<li><strong>Hashtags</strong>: <code>#</code> followed by letters, digits or underscores, with at least one letter.</li>
<li><strong>Mentions</strong>: <code>@handle</code> not part of an email address.</li>
<li><strong>Numbers</strong>: whole numbers, decimals, signs, thousands commas and exponents, as written.</li>
<li><strong>Phone numbers</strong>: 7 to 15 digits with optional <code>+</code>, spaces, dashes, dots or brackets; dates are skipped. This is a heuristic, so check the list.</li></ul>`;

export const e2e: ToolExtras['e2e'] = { fill: { Text: 'Call +1 (555) 010-9999 or 0812 3456 7890' }, expect: ['2 phone numbers', '+1 (555) 010-9999'] };
