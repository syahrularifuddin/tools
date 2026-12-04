import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'uuid-generator',
  name: 'UUID Generator',
  description: 'Random v4 and time-ordered v7 UUIDs in bulk, plus a checker that decodes version and timestamp.',
  category: 'security',
  keywords: ['uuid', 'guid', 'v4', 'v7', 'unique id', 'identifier', 'rfc 9562', 'validate'],
  aliases: ['guid generator', 'uuid v7', 'uuid validator'],
  icon: 'fingerprint',
  related: ['nanoid-generator', 'random-string', 'secret-generator'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>UUIDs follow RFC 9562. A <strong>v4</strong> UUID is 122 random bits from <code>crypto.getRandomValues</code>, with the version digit set to 4 and the variant bits to <code>10</code> (so the 17th hex digit is 8, 9, a or b).</p>
<p>A <strong>v7</strong> UUID starts with the Unix time in milliseconds (48 bits), then the version 7, then 74 random bits. IDs made later sort later, which keeps database indexes compact. When several are made in the same millisecond, each one adds a random step to the previous random bits, so a batch still sorts in creation order.</p>
<p>The checker accepts upper or lower case, with or without hyphens, braces or <code>urn:uuid:</code>. It reads the version and variant, and for v1, v6 and v7 decodes when the UUID was made.</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { 'UUID to check': '017F22E2-79B0-7CC3-98C4-DC0C0C07398F' },
  expect: ['Version 7 (Unix time, sortable)', '2022-02-22T19:22:22.000Z', '5 UUIDs, version 4'],
};
