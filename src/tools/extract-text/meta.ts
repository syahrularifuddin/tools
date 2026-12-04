import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'extract-text',
  name: 'Text Extractor',
  description: 'Pull URLs, emails, hashtags, mentions, numbers or phone numbers out of any text.',
  category: 'text',
  keywords: ['extract', 'find', 'urls', 'emails', 'hashtags', 'numbers', 'phone numbers', 'scrape'],
  aliases: ['ekstrak teks', 'text extraction'],
  icon: 'text-select',
  related: ['extract-urls', 'extract-emails', 'extract-phone-numbers'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Each kind is matched with a pattern and listed in the order found. "Remove duplicates" keeps the first copy (emails, hashtags and mentions ignore case; phone numbers compare only their digits). "Sort" orders the list alphabetically, or numerically for numbers.</p>
<ul><li><strong>URLs</strong>: start with <code>http://</code>, <code>https://</code> or <code>www.</code>; a trailing full stop, comma or unmatched bracket is left out.</li>
<li><strong>Emails</strong>: name@domain with a dotted domain, Unicode letters allowed.</li>
<li><strong>Hashtags</strong>: <code>#</code> followed by letters, digits or underscores, with at least one letter.</li>
<li><strong>Mentions</strong>: <code>@handle</code> not part of an email address.</li>
<li><strong>Numbers</strong>: whole numbers, decimals, signs, thousands commas and exponents, as written.</li>
<li><strong>Phone numbers</strong>: 7 to 15 digits with optional <code>+</code>, spaces, dashes, dots or brackets; dates are skipped. This is a heuristic, so check the list.</li></ul>`;

export const e2e: ToolExtras['e2e'] = { fill: { Text: 'go to https://a.example/x and www.b.example now' }, expect: '2 URLs' };
