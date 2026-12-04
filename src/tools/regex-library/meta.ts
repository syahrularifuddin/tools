import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'regex-library',
  name: 'Regex Library',
  description: 'Ready-made regular expressions for emails, URLs, IPs, dates, UUIDs, phone numbers and more, each with tests.',
  category: 'developer',
  keywords: ['regex', 'patterns', 'cheat sheet', 'email regex', 'url regex', 'ip regex', 'date regex', 'validation'],
  aliases: ['kumpulan regex', 'regex examples', 'common regex'],
  icon: 'book-open',
  related: ['regex-tester', 'regex-escape', 'regex-match-extractor'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Each pattern is written for JavaScript's <code>RegExp</code> and comes with values it must match and values it must reject; the automated tests of this site check every one. "Test a value" runs all visible patterns against your text in this page.</p>
<p>Two kinds of pattern: validators are anchored with <code>^…$</code> and check a whole value; "finds inside text" patterns locate pieces in longer text and use the <code>g</code> flag. "Open in tester" loads the pattern and its examples into the Regex Tester.</p>
<p>Format checks are not proof: an email can be well formed and still not exist, and a date pattern does not know month lengths.</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { Search: 'ipv4', 'Test a value': '192.168.1.1' },
  expect: ['IPv4 address', 'your value matches 1'],
};
