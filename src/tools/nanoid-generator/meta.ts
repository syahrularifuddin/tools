import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'nanoid-generator',
  name: 'Nano ID Generator',
  description: 'Short, URL-safe random IDs in the Nano ID style, with a custom alphabet and size.',
  category: 'security',
  keywords: ['nanoid', 'nano id', 'id', 'unique', 'url-safe', 'short id', 'identifier'],
  aliases: ['short id generator', 'unique id'],
  icon: 'fingerprint',
  engine: 'random-string',
  props: { mode: 'nanoid' },
  related: ['uuid-generator', 'random-string', 'secret-generator'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>A Nano ID is 21 characters from a 64-character URL-safe alphabet (<code>A–Z a–z 0–9 _ -</code>), so each ID carries <code>21 × 6 = 126</code> random bits, a little more than a UUID v4 (122 bits). Characters are drawn with <code>crypto.getRandomValues</code> and rejection sampling, so a custom alphabet of any size stays unbiased.</p>
<p>The repeat estimate uses the birthday bound <code>√(2 · N · ln(1 / (1 − p)))</code> with <code>N = 64^21</code>: about 1.3 × 10¹⁸ IDs before a 1% chance of any duplicate.</p>
<p>IDs are generated here with our own code; they follow the Nano ID format and need no library.</p>`;

export const e2e: ToolExtras['e2e'] = { expect: ['5 IDs · 21 characters each', '126 bits'] };
