import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'hex-decoder',
  name: 'Hex to Text',
  description: 'Convert hexadecimal bytes back to text. Accepts spaces, commas, colons and 0x prefixes.',
  category: 'developer',
  keywords: ['hex', 'hexadecimal', 'hex to text', 'decode', 'bytes'],
  aliases: ['hex to string', 'hex to ascii'],
  icon: 'file-digit',
  engine: 'encoder',
  props: { codec: 'hex', dir: 'decode' },
  related: ['hex-encoder', 'binary-converter', 'base64-decode'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Separators and <code>0x</code> / <code>\\x</code> prefixes are removed, then every two hex digits form one byte. The bytes are decoded as UTF-8; anything that is not valid UTF-8 is flagged and shown as �, and you can download the raw bytes.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Input: '48 61 6c 6f' }, expect: 'Halo' };
