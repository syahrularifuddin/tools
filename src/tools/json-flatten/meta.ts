import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'json-flatten',
  name: 'JSON Flatten',
  description: 'Turn nested JSON into one level of dot-path keys like user.address.city, and back.',
  category: 'data',
  keywords: ['json', 'flatten', 'dot notation', 'paths', 'nested', 'keys'],
  aliases: ['flatten json', 'json to dot notation'],
  icon: 'layers',
  related: ['json-unflatten', 'json-path', 'json-studio'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Every leaf value gets a key that spells out its path: object keys are joined with dots and array positions are written <code>[0]</code> (or <code>.0</code> if you prefer). Keys that aren't plain names, such as <code>"a.b"</code> or <code>"first name"</code>, are written in brackets and quotes (<code>["a.b"]</code>) so they can be turned back without guessing. Empty objects and arrays are kept as <code>{}</code> and <code>[]</code>.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { 'Nested JSON': '{"shop":{"items":[{"sku":"K-7"}]}}' }, expect: '"shop.items[0].sku": "K-7"' };
