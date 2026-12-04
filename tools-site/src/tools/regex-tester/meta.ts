import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'regex-tester',
  name: 'Regex Tester',
  description: 'Test JavaScript regular expressions live: highlighted matches, groups, replace, split and a token-by-token explanation.',
  category: 'developer',
  keywords: ['regex', 'regexp', 'regular expression', 'pattern', 'match', 'replace', 'capture group', 'javascript'],
  aliases: ['regex101', 'uji regex', 'regex checker'],
  icon: 'regex',
  related: ['regex-library', 'regex-escape', 'regex-match-extractor', 'regex-splitter'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The pattern is compiled with your browser's own <code>RegExp</code>, so it behaves exactly like JavaScript: <code>new RegExp(pattern, flags)</code>. Matching runs in a background worker; if it takes longer than 1.5 seconds (usually catastrophic backtracking from nested quantifiers such as <code>(a+)+</code>), the worker is stopped and you get a message instead of a frozen tab.</p>
<ul>
<li><strong>Matches</strong> lists every match with its position and capture groups (named groups show their name). Without the <code>g</code> flag only the first match is found.</li>
<li><strong>Replace</strong> uses <code>String.replace</code>: <code>$1</code>, <code>$&lt;name&gt;</code> and <code>$&amp;</code> insert groups and the whole match.</li>
<li><strong>Split</strong> uses <code>String.split</code>, which also returns captured groups as parts.</li>
</ul>
<p>The explanation is a simple tokenizer that names each piece of the pattern; it is a reading aid, not a full parser.</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { Pattern: '\\d{3}', 'Test text': 'Codes 123, 456 and 7890' },
  expect: ['3 matches', '789'],
};
