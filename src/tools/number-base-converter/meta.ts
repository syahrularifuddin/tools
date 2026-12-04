import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'number-base-converter',
  name: 'Number Base Converter',
  description: 'Convert whole numbers of any size between binary, octal, decimal, hex and any base from 2 to 36.',
  category: 'converters',
  keywords: ['binary', 'hex', 'hexadecimal', 'octal', 'decimal', 'base', 'radix', 'base 36', 'bigint'],
  aliases: ['hex to decimal', 'decimal to binary', 'binary to hex', 'radix converter', 'konversi bilangan'],
  icon: 'binary',
  related: ['bytes-converter', 'roman-numerals', 'unit-converter'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The number you type is read digit by digit in its base (<code>value = value × base + digit</code>) using arbitrary-precision integers (JavaScript <code>BigInt</code>), so there is no 2<sup>53</sup> limit. It is then written out in every other base by repeated division. Digits above 9 are the letters A–Z (A = 10 … Z = 35), case-insensitive.</p>
<p>Spaces and underscores are ignored, a leading minus is kept, and the prefix that matches a field (<code>0x</code> hex, <code>0b</code> binary, <code>0o</code> octal) is allowed. Bit length is the number of binary digits of the magnitude. Negative numbers are shown with a minus sign, not two's complement. Fractions are out of scope. Input is capped at 10,000 digits.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { 'Decimal (base 10)': '18446744073709551617' }, expect: '65 bits' };
