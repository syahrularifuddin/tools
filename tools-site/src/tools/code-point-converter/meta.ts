import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'code-point-converter',
  name: 'Code Point Converter',
  description: 'Convert text to Unicode code points (U+0041) and code points back to text.',
  category: 'developer',
  keywords: ['unicode', 'code point', 'u+', 'codepoint', 'character code'],
  aliases: ['unicode code point'],
  icon: 'type',
  engine: 'encoder',
  props: { codec: 'codepoint' },
  related: ['unicode-converter', 'unicode-inspector', 'ascii-converter'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Every character is written as <code>U+</code> and its code point in hex, at least four digits: <code>A</code> = U+0041, 👋 = U+1F44B. Decoding accepts <code>U+</code>, <code>0x</code> or bare hex values separated by spaces or commas.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Input: 'A👋' }, expect: 'U+0041 U+1F44B' };
