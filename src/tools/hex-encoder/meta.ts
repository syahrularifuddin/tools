import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'hex-encoder',
  name: 'Text to Hex',
  description: 'Convert text to hexadecimal UTF-8 bytes, with or without spaces.',
  category: 'developer',
  keywords: ['hex', 'hexadecimal', 'text to hex', 'bytes', 'utf-8'],
  aliases: ['string to hex'],
  icon: 'hash',
  engine: 'encoder',
  props: { codec: 'hex' },
  related: ['hex-decoder', 'binary-converter', 'number-base-converter'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The text is encoded as UTF-8 and each byte is written as two hexadecimal digits: <code>H</code> = 72 = <code>48</code>, <code>é</code> = <code>c3 a9</code>, an emoji takes four bytes.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Input: 'Hi!' }, expect: '48 69 21' };
