import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'lowercase',
  name: 'Lowercase Converter',
  description: 'Change text to all lowercase letters, keeping punctuation and line breaks.',
  category: 'text',
  keywords: ['lowercase', 'lower case', 'small letters'],
  aliases: ['huruf kecil', 'to lower'],
  icon: 'case-lower',
  related: ['case-converter', 'camel-case', 'pascal-case', 'snake-case'],
  engine: 'case-converter',
  props: { focus: 'lower' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Every letter is changed to its lower-case form with Unicode rules; spaces, punctuation and line breaks stay as they are.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Text: 'Quiet Please, THANK YOU' }, expect: 'quiet please, thank you' };
