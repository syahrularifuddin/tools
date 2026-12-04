import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'unicode-converter',
  name: 'Unicode Escape Converter',
  description: 'Convert text to \\u escapes and back, as used in JavaScript, JSON and Java.',
  category: 'developer',
  keywords: ['unicode', 'escape', '\\u', 'utf-16', 'javascript', 'java', 'surrogate'],
  aliases: ['unicode escape', 'unescape unicode'],
  icon: 'braces',
  engine: 'encoder',
  props: { codec: 'unicode' },
  related: ['code-point-converter', 'json-escape', 'unicode-inspector'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Each UTF-16 code unit is written as <code>\\uXXXX</code>. Characters above U+FFFF (most emoji) need two units, a surrogate pair: 👋 is <code>\\ud83d\\udc4b</code>.</p>
<p>Decoding also understands <code>\\u{1F44B}</code>, <code>\\xNN</code>, <code>\\UXXXXXXXX</code> and <code>\\n</code>, <code>\\t</code>, <code>\\\\</code>.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Input: 'é👋' }, expect: '\\u00e9\\ud83d\\udc4b' };
