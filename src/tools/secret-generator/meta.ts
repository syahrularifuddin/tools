import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'secret-generator',
  name: 'Secret Key Generator',
  description: 'Random 256-bit secrets and API keys as hex, Base64 or Base64url.',
  category: 'security',
  keywords: ['secret', 'key', 'api key', 'token', 'random', 'bytes', 'hex', 'base64', 'jwt secret', '256-bit'],
  aliases: ['kunci rahasia', 'api key generator', 'random key'],
  icon: 'key-round',
  related: ['password-generator', 'random-hex', 'random-base64', 'jwt-generator'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The bytes come from your browser's cryptographic generator (<code>crypto.getRandomValues</code>), the same source the browser uses for TLS keys. Each byte is 8 bits, so 32 bytes give 256 bits: guessing such a key is not practical, whatever the attacker's hardware.</p>
<p>The bytes are then written as text: hex uses two characters per byte (<code>0-9 a-f</code>); Base64 uses four characters per three bytes with <code>+ /</code> and <code>=</code> padding; Base64url swaps in <code>- _</code> and drops the padding so the key is safe in URLs, file names and JWT secrets.</p>
<p>Secrets are generated in this tab only. They are not saved, and "Copy link with values" shares the settings, never the secrets.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { 'Length in bytes': '16' }, expect: '32 hex characters · 128 bits' };
