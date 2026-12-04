import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'kebab-case',
  name: 'kebab-case Converter',
  description: 'Turn words or identifiers into kebab-case for URLs, CSS classes and file names.',
  category: 'text',
  keywords: ['kebab case', 'hyphen', 'dash case', 'css class'],
  aliases: ['spinal case', 'lisp case', 'dash-case'],
  icon: 'minus',
  related: ['case-converter', 'camel-case', 'pascal-case', 'snake-case'],
  engine: 'case-converter',
  props: { focus: 'kebab' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Words are lower-cased and joined with hyphens: <code>Main Nav</code> → <code>main-nav</code>.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Text: 'Main Nav Link' }, expect: 'main-nav-link' };
