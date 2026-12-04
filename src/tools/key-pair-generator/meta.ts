import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'key-pair-generator',
  name: 'Key Pair Generator',
  description: 'Ed25519, ECDSA and RSA key pairs as PEM, JWK or OpenSSH, generated in your browser.',
  category: 'security',
  keywords: ['key pair', 'public key', 'private key', 'ed25519', 'ecdsa', 'rsa', 'pem', 'jwk', 'pkcs8', 'spki'],
  aliases: ['keypair generator', 'pasangan kunci', 'public private key'],
  icon: 'key',
  related: ['ssh-key-generator', 'rsa-key-generator', 'jwt-generator'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Keys are made by your browser's Web Crypto API (<code>crypto.subtle.generateKey</code>), with the operating system's secure random source. Nothing is computed on a server.</p>
<p><strong>PEM</strong> gives the private key as PKCS#8 (<code>BEGIN PRIVATE KEY</code>) and the public key as SPKI (<code>BEGIN PUBLIC KEY</code>), which OpenSSL, Node, Java and most libraries read. <strong>JWK</strong> is the JSON form (RFC 7517) used by JWT libraries. <strong>OpenSSH</strong> writes the <code>openssh-key-v1</code> private key and the one-line public key that <code>ssh</code> and <code>authorized_keys</code> use.</p>
<p>RSA keys use the exponent 65537. Ed25519 and ECDSA P-256 are about as strong as RSA 3072 with much smaller keys. Private keys are shown unencrypted; store them somewhere safe. Keys exist only in this tab and are never saved or put in links.</p>`;

export const e2e: ToolExtras['e2e'] = { expect: ['-----BEGIN PRIVATE KEY-----', '-----BEGIN PUBLIC KEY-----'] };
