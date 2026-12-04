import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'random-base64',
  name: 'Random Base64 Generator',
  description: 'Random Base64 strings from secure random bytes, for keys, salts and tokens.',
  category: 'security',
  keywords: ['base64', 'random', 'bytes', 'salt', 'token', 'openssl rand -base64'],
  aliases: ['base64 acak', 'random base64 string'],
  icon: 'binary',
  engine: 'secret-generator',
  props: { format: 'base64' },
  related: ['secret-generator', 'random-hex', 'random-string'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Random bytes from <code>crypto.getRandomValues</code> are written as standard Base64 (RFC 4648), like <code>openssl rand -base64 32</code>: every 3 bytes become 4 characters, and <code>=</code> pads the end. 32 bytes give 44 characters and 256 bits of randomness.</p>
<p>Nothing is saved or put in shared links.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { 'Length in bytes': '32' }, expect: '44 Base64 characters · 256 bits' };
