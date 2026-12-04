import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'base64-decode',
  name: 'Base64 Decoder',
  description: 'Decode Base64 or a data URL back to text, or download the decoded bytes as a file.',
  category: 'developer',
  keywords: ['base64', 'decode', 'data url', 'atob', 'base64 to file', 'base64 to image'],
  aliases: ['base64 decode', 'dekode base64'],
  icon: 'file-input',
  engine: 'encoder',
  props: { codec: 'base64', dir: 'decode' },
  related: ['base64', 'base32-encoder', 'url-decoder', 'hex-decoder'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Each Base64 character carries 6 bits; groups of 4 characters give back 3 bytes (RFC 4648). Both alphabets are accepted (<code>+ /</code> and URL-safe <code>- _</code>), as are line breaks, missing <code>=</code> padding and a <code>data:</code> prefix.</p>
<p>The bytes are shown as UTF-8 text. If they are a file (a PNG, a PDF…) the type is recognised from its first bytes and you can download it.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Input: 'SGFsbyBUb29scw==' }, expect: 'Halo Tools' };
