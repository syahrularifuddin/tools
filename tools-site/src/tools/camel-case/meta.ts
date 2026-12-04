import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'camel-case',
  name: 'camelCase Converter',
  description: 'Turn words or identifiers into camelCase, as used for JavaScript variables.',
  category: 'text',
  keywords: ['camelcase', 'camel', 'variable name', 'javascript'],
  aliases: ['camelcase converter', 'lower camel case'],
  icon: 'case-lower',
  related: ['case-converter', 'pascal-case', 'snake-case', 'kebab-case'],
  engine: 'case-converter',
  props: { focus: 'camel' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The first word is lower case and every following word starts with a capital, with nothing between them: <code>background color</code> → <code>backgroundColor</code>.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Text: 'background color value' }, expect: 'backgroundColorValue' };
