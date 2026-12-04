import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'json-formatter',
  name: 'JSON Formatter',
  description: 'Pretty-print JSON with 2 or 4 spaces or tabs, and see exactly where invalid JSON breaks.',
  category: 'data',
  keywords: ['json', 'format', 'beautify', 'pretty print', 'indent'],
  aliases: ['json beautifier', 'json pretty print', 'rapikan json'],
  icon: 'braces',
  engine: 'json-studio',
  props: { view: 'format' },
  related: ['json-validator', 'json-minifier', 'json-viewer', 'json-sort-keys'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The JSON is parsed strictly, then written back with one value per line and the indent you choose. Key order and the exact digits of very long numbers are kept. If the text isn't valid JSON you get the line, column and a short reason instead.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { JSON: '{"city":"Bandung","n":[1,2]}' }, expect: '"city": "Bandung",' };
