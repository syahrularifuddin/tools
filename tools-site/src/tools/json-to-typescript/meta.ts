import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'json-to-typescript',
  name: 'JSON to TypeScript',
  description: 'Generate TypeScript interfaces from example JSON, with optional fields found by merging samples.',
  category: 'developer',
  keywords: ['json', 'typescript', 'interface', 'types', 'ts', 'generate', 'type'],
  aliases: ['json to ts', 'json2ts', 'json to interface'],
  icon: 'file-code',
  related: ['json-schema', 'json-studio', 'json-formatter'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The example is walked once. Each object becomes an interface named after its key in PascalCase (<code>address</code> → <code>Address</code>); items of an array share one interface named in the singular (<code>orders</code> → <code>Order</code>). All items of an array are merged, so a field missing from some of them is marked optional with <code>?</code>, and a field that is sometimes <code>null</code> gets <code>| null</code>.</p>
<p>Empty arrays become <code>unknown[]</code> and empty objects <code>Record&lt;string, unknown&gt;</code>, because the example doesn't say more. Very long numbers are still <code>number</code> in the type; if your data has IDs beyond <code>2^53</code>, consider typing them as <code>string</code>.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { 'JSON sample': '{"shipment":{"weightKg":2.5},"items":[{"sku":"K-7"},{"sku":"K-8","gift":true}]}' }, expect: ['shipment: Shipment;', 'gift?: boolean;'] };
