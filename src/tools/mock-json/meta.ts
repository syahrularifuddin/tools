import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'mock-json',
  name: 'Mock JSON Generator',
  description: 'Generate a JSON array of fake records from a field list, seeded so it is repeatable.',
  category: 'developer',
  keywords: ['mock', 'json', 'fake', 'dummy', 'api', 'fixtures', 'test data'],
  aliases: ['json dummy', 'fake json', 'dummy json'],
  icon: 'braces',
  related: ['mock-data-generator', 'mock-csv', 'json-to-csv'],
  engine: 'mock-data-generator',
  props: { format: 'json' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Each field becomes a key in every object. Numbers and true/false values are real JSON numbers and booleans; everything else is a string. Names, places and companies come from our own Indonesian and English word lists, emails use the reserved <code>example.com</code> domains.</p>
<p>The seed is hashed into a deterministic generator, so the same seed and fields always give the same JSON; that makes it handy for test fixtures.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Rows: '3', Seed: 'halo' }, expect: ['"name": "Citra Halim"', '"orders": 17'] };
