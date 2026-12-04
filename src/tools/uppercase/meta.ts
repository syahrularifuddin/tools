import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'uppercase',
  name: 'Uppercase Converter',
  description: 'Change text to ALL CAPS, keeping punctuation and line breaks.',
  category: 'text',
  keywords: ['uppercase', 'upper case', 'caps', 'capital letters'],
  aliases: ['huruf besar', 'all caps', 'to upper'],
  icon: 'case-upper',
  related: ['case-converter', 'camel-case', 'pascal-case', 'snake-case'],
  engine: 'case-converter',
  props: { focus: 'upper' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Every letter is changed to its upper-case form with Unicode rules (ß becomes SS); spaces, punctuation and line breaks stay as they are.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Text: 'make it loud' }, expect: 'MAKE IT LOUD' };
