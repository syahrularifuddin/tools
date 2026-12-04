import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'json-sort-keys',
  name: 'JSON Sort Keys',
  description: 'Sort the keys of every JSON object alphabetically, at all levels, then format or minify.',
  category: 'data',
  keywords: ['json', 'sort', 'keys', 'alphabetical', 'order', 'normalize'],
  aliases: ['urutkan json', 'json key sorter'],
  icon: 'arrow-down-a-z',
  engine: 'json-studio',
  props: { view: 'format', sort: true },
  related: ['json-formatter', 'json-diff'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Every object's keys are sorted by Unicode code point (so uppercase letters come before lowercase, and the order is the same on every device). Arrays keep their order, because their order is part of the data. Sorted output is handy before comparing two JSON files.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { JSON: '{"b":1,"a":2}' }, expect: '"a": 2,' };
