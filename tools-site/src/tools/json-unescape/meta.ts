import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'json-unescape',
  name: 'JSON Unescape',
  description: 'Turn an escaped JSON string back into plain text, with or without surrounding quotes.',
  category: 'developer',
  keywords: ['json', 'unescape', 'string', 'parse', 'newline'],
  aliases: ['json parse string'],
  icon: 'braces',
  engine: 'encoder',
  props: { codec: 'json', dir: 'decode' },
  related: ['json-escape', 'unicode-converter', 'html-decode'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The text is read as the inside of a JSON string with <code>JSON.parse</code>, so <code>\\n</code>, <code>\\"</code>, <code>\\\\</code> and <code>\\u00e9</code> become the characters they stand for. Surrounding quotes are optional. A stray <code>"</code> or an unknown escape is reported.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Input: 'Caf\\u00e9' }, expect: 'Café' };
