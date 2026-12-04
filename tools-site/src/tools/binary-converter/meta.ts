import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'binary-converter',
  name: 'Binary Converter',
  description: 'Convert text to 8-bit binary bytes and binary back to text.',
  category: 'developer',
  keywords: ['binary', 'text to binary', 'binary to text', 'bits', 'bytes', '01'],
  aliases: ['biner', 'binary translator'],
  icon: 'binary',
  engine: 'encoder',
  props: { codec: 'binary' },
  related: ['hex-encoder', 'octal-converter', 'ascii-converter', 'number-base-converter'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Text is encoded as UTF-8 and each byte is written as 8 bits, so <code>H</code> (72) is <code>01001000</code>. Decoding accepts bytes separated by spaces (shorter groups are fine) or one long run whose length is a multiple of 8.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Input: 'Hi' }, expect: '01001000 01101001' };
