import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'json-minifier',
  name: 'JSON Minifier',
  description: 'Remove all whitespace from JSON to make it as small as possible, with a validity check.',
  category: 'data',
  keywords: ['json', 'minify', 'compress', 'compact', 'whitespace'],
  aliases: ['json compressor', 'kecilkan json'],
  icon: 'minimize-2',
  engine: 'json-studio',
  props: { view: 'minify' },
  related: ['json-formatter', 'css-minifier', 'html-minifier'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The JSON is parsed and written back without spaces or line breaks between tokens. Text inside strings is untouched, key order is kept and long numbers keep their digits, so the result means exactly the same thing.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { JSON: '{ "b" : 1,\n  "a" : [ true , null ] }' }, expect: '{"b":1,"a":[true,null]}' };
