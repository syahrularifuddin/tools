import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'extract-emails',
  name: 'Extract Emails',
  description: 'Find every email address in a block of text and list them without duplicates.',
  category: 'text',
  keywords: ['emails', 'email addresses', 'email extractor'],
  aliases: ['ambil email', 'email finder'],
  icon: 'mail',
  related: ['extract-text', 'extract-urls', 'extract-hashtags', 'extract-mentions'],
  engine: 'extract-text',
  props: { kind: 'emails' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Each kind is matched with a pattern and listed in the order found. "Remove duplicates" keeps the first copy (emails, hashtags and mentions ignore case; phone numbers compare only their digits). "Sort" orders the list alphabetically, or numerically for numbers.</p>
<ul><li><strong>URLs</strong>: start with <code>http://</code>, <code>https://</code> or <code>www.</code>; a trailing full stop, comma or unmatched bracket is left out.</li>
<li><strong>Emails</strong>: name@domain with a dotted domain, Unicode letters allowed.</li>
<li><strong>Hashtags</strong>: <code>#</code> followed by letters, digits or underscores, with at least one letter.</li>
<li><strong>Mentions</strong>: <code>@handle</code> not part of an email address.</li>
<li><strong>Numbers</strong>: whole numbers, decimals, signs, thousands commas and exponents, as written.</li>
<li><strong>Phone numbers</strong>: 7 to 15 digits with optional <code>+</code>, spaces, dashes, dots or brackets; dates are skipped. This is a heuristic, so check the list.</li></ul>`;

export const e2e: ToolExtras['e2e'] = { fill: { Text: 'Mail ana@ex.com, BUDI@ex.com and ana@ex.com' }, expect: ['2 emails', 'BUDI@ex.com'] };
