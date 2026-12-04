import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'path-case',
  name: 'path/case Converter',
  description: 'Turn words or identifiers into path/case, joined with slashes like a folder path.',
  category: 'text',
  keywords: ['path case', 'slash case', 'folder path'],
  aliases: ['slash case'],
  icon: 'slash',
  related: ['case-converter', 'camel-case', 'pascal-case', 'snake-case'],
  engine: 'case-converter',
  props: { focus: 'path' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Words are lower-cased and joined with forward slashes: <code>src components</code> → <code>src/components</code>.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Text: 'src components button' }, expect: 'src/components/button' };
