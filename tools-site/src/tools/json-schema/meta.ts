import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'json-schema',
  name: 'JSON Schema Generator',
  description: 'Infer a JSON Schema (draft 2020-12) from example JSON, with types, required fields and formats.',
  category: 'data',
  keywords: ['json', 'schema', 'infer', 'generate', 'draft 2020-12', 'validation', 'types'],
  aliases: ['json schema from json', 'generate json schema'],
  icon: 'file-json',
  related: ['json-to-typescript', 'json-validator', 'json-studio'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Every value in your sample is visited. Objects become <code>properties</code>; the items of every array are merged into one <code>items</code> schema, so a list of example records reveals which fields are optional. A field is <code>required</code> when it appears in every object at that place. Mixed values give a list of types, such as <code>["string", "null"]</code>; whole numbers are <code>integer</code> unless a decimal appears too.</p>
<p>Strings get a <code>format</code> only when every example matches the same one (date, date-time, time, email, uri, uuid, ipv4). Review the result: a schema inferred from examples can only describe what the examples show.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { 'JSON sample': '[{"sku":"K-7","qty":2},{"sku":"K-8"}]' }, expect: ['"required": [', '"qty": {', '"type": "integer"'] };
