import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'rsa-key-generator',
  name: 'RSA Key Generator',
  description: 'RSA 2048, 3072 or 4096-bit key pairs as PEM, JWK or OpenSSH, made in your browser.',
  category: 'security',
  keywords: ['rsa', 'key', '2048', '4096', 'pem', 'private key', 'public key', 'pkcs8', 'openssl'],
  aliases: ['rsa keypair', 'kunci rsa', 'generate rsa key'],
  icon: 'key',
  engine: 'key-pair-generator',
  props: { types: 'rsa' },
  related: ['key-pair-generator', 'ssh-key-generator', 'jwt-generator'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The key pair comes from Web Crypto's RSA key generation with the public exponent 65537. 2048 bits is the current minimum; NIST advises 3072 bits for keys used beyond 2030. Larger keys take longer to make (4096 bits can take a few seconds).</p>
<p>PEM output is PKCS#8 for the private key and SPKI for the public key, the formats <code>openssl pkey</code> reads. JWK and OpenSSH (<code>id_rsa</code>) are also available. Keys exist only in this tab and are never saved or sent.</p>`;

export const e2e: ToolExtras['e2e'] = { expect: ['-----BEGIN PRIVATE KEY-----', '-----BEGIN PUBLIC KEY-----'] };
