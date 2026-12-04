import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'random-hex',
  name: 'Random Hex Generator',
  description: 'Random hexadecimal strings from secure random bytes, one or many at a time.',
  category: 'security',
  keywords: ['hex', 'hexadecimal', 'random', 'bytes', 'token', 'openssl rand -hex'],
  aliases: ['heksadesimal acak', 'random hex string'],
  icon: 'binary',
  engine: 'secret-generator',
  props: { format: 'hex' },
  related: ['secret-generator', 'random-base64', 'random-string'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Random bytes from <code>crypto.getRandomValues</code> are written as hex, two characters per byte (<code>00</code> to <code>ff</code>), like <code>openssl rand -hex 32</code>. 16 bytes give 32 characters and 128 bits of randomness.</p>
<p>Nothing is saved or put in shared links.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { 'Length in bytes': '8', 'How many': '3' }, expect: '3 secrets · 16 hex characters · 64 bits' };
