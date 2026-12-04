import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'json-escape',
  name: 'JSON Escape',
  description: 'Escape text so it can go inside a JSON string: quotes, backslashes and line breaks.',
  category: 'developer',
  keywords: ['json', 'escape', 'string', 'quotes', 'newline', 'stringify'],
  aliases: ['json stringify'],
  icon: 'braces',
  engine: 'encoder',
  props: { codec: 'json' },
  related: ['json-unescape', 'unicode-converter', 'html-entities'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The text is passed through <code>JSON.stringify</code> and the outer quotes are removed: <code>"</code> → <code>\\"</code>, <code>\\</code> → <code>\\\\</code>, line break → <code>\\n</code>, tab → <code>\\t</code>, other control characters → <code>\\u00XX</code>.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Input: 'say "hi"' }, expect: 'say \\"hi\\"' };
