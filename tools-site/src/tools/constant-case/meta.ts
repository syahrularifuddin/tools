import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'constant-case',
  name: 'CONSTANT_CASE Converter',
  description: 'Turn words or identifiers into CONSTANT_CASE for constants and environment variables.',
  category: 'text',
  keywords: ['constant case', 'screaming snake case', 'env variable', 'upper snake'],
  aliases: ['screaming snake case', 'macro case'],
  icon: 'letters',
  related: ['case-converter', 'camel-case', 'pascal-case', 'snake-case'],
  engine: 'case-converter',
  props: { focus: 'constant' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Words are upper-cased and joined with underscores: <code>api base url</code> → <code>API_BASE_URL</code>.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Text: 'api base url' }, expect: 'API_BASE_URL' };
