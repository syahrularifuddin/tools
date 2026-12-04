import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'base64',
  name: 'Base64 Encoder',
  description: 'Encode text or any file as Base64 or a data URL, with a URL-safe option.',
  category: 'developer',
  keywords: ['base64', 'encode', 'data url', 'data uri', 'btoa', 'file to base64', 'image to base64'],
  aliases: ['base64 encode', 'enkode base64'],
  icon: 'file-code',
  engine: 'encoder',
  props: { codec: 'base64' },
  related: ['base64-decode', 'base32-encoder', 'url-encoder', 'hex-encoder'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Text is first turned into UTF-8 bytes. Every 3 bytes (24 bits) become 4 characters from the alphabet <code>A–Z a–z 0–9 + /</code>; a short last group is padded with <code>=</code> (RFC 4648).</p>
<p>The URL-safe variant uses <code>-</code> and <code>_</code> and drops the padding. A file is read in this tab and encoded the same way; the data URL adds its type in front, for example <code>data:image/png;base64,…</code>.</p>`;

export const e2e: ToolExtras['e2e'] = { upload: { File: 'sample.txt' }, expect: ['VGhlIHF1aWNr', 'data:text/plain;base64,VGhl'] };
