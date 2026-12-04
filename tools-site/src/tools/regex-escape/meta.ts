import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'regex-escape',
  name: 'Regex Escape',
  description: 'Escape text so a regular expression matches it literally, as a pattern, a /…/ literal or a string.',
  category: 'developer',
  keywords: ['regex', 'escape', 'regexp', 'literal', 'special characters', 'quote'],
  aliases: ['escape regex', 'regex quote'],
  icon: 'text-search',
  related: ['regex-tester', 'regex-library', 'json-escape'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Each regex syntax character <code>^ $ \\ . * + ? ( ) [ ] { } |</code> gets a backslash in front, and line breaks become <code>\\n</code> / <code>\\r</code>. Nothing else is escaped: unnecessary escapes like <code>\\-</code> are errors with the <code>u</code> and <code>v</code> flags, so this output works with every flag.</p>
<p>The literal form also escapes <code>/</code>, which ends a <code>/…/</code> literal in JavaScript. The string form doubles every backslash, as needed inside quotes.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { 'Text to escape': 'a.b*c' }, expect: 'a\\.b\\*c' };
