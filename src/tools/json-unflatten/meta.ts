import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'json-unflatten',
  name: 'JSON Unflatten',
  description: 'Rebuild nested JSON from flat dot or bracket path keys such as a.b[0].c.',
  category: 'data',
  keywords: ['json', 'unflatten', 'dot notation', 'nested', 'expand', 'paths'],
  aliases: ['unflatten json', 'dot notation to json'],
  icon: 'layers',
  engine: 'json-flatten',
  props: { mode: 'unflatten' },
  related: ['json-flatten', 'json-studio'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Each key is split into segments at dots and brackets: <code>a.b[0]["c.d"]</code> means key <code>a</code>, key <code>b</code>, index 0, key <code>c.d</code>. Objects and arrays are created as needed; missing array positions become <code>null</code>. If two keys disagree (for example <code>a</code> is 1 and <code>a.b</code> is 2) you get an error naming the key instead of a silent overwrite.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { 'Flat JSON': '{"shop.items[0].sku":"K-7"}' }, expect: '"sku": "K-7"' };
