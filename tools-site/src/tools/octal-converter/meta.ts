import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'octal-converter',
  name: 'Octal Converter',
  description: 'Convert text to octal bytes and octal back to text.',
  category: 'developer',
  keywords: ['octal', 'base 8', 'text to octal', 'octal to text', 'bytes'],
  aliases: ['oktal'],
  icon: 'hash',
  engine: 'encoder',
  props: { codec: 'octal' },
  related: ['binary-converter', 'hex-encoder', 'number-base-converter'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Text is encoded as UTF-8 and every byte is written as three octal digits (0–377): <code>H</code> = 72 = <code>110</code>.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Input: 'Hi' }, expect: '110 151' };
