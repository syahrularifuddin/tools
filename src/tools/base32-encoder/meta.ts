import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'base32-encoder',
  name: 'Base32 Encoder',
  description: 'Encode and decode Base32 (RFC 4648), as used in TOTP secrets and file systems.',
  category: 'developer',
  keywords: ['base32', 'rfc 4648', 'totp', 'encode', 'decode'],
  aliases: ['base32 decode'],
  icon: 'file-code',
  engine: 'encoder',
  props: { codec: 'base32' },
  related: ['base64', 'base64-decode', 'hex-encoder'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>UTF-8 bytes are read 5 bits at a time and each group becomes one of <code>A–Z 2–7</code>; output is padded with <code>=</code> to a multiple of 8 characters (RFC 4648 §6). <code>foobar</code> encodes to <code>MZXW6YTBOI======</code>.</p>
<p>Decoding ignores case, spaces and padding.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Input: 'foobar' }, expect: 'MZXW6YTBOI======' };
