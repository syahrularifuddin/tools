import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'hash-generator',
  name: 'Hash Generator',
  description: 'MD5, SHA-1, SHA-256, SHA-384 and SHA-512 of any text, with optional HMAC, as hex or Base64.',
  category: 'security',
  keywords: ['hash', 'md5', 'sha1', 'sha256', 'sha512', 'sha384', 'hmac', 'digest', 'checksum'],
  aliases: ['sha256 generator', 'md5 generator', 'hmac generator', 'buat hash'],
  icon: 'hash',
  related: ['file-hash', 'secret-generator', 'jwt-generator'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The text is turned into UTF-8 bytes and hashed with every algorithm at once. SHA-1 and the SHA-2 family (SHA-256, SHA-384, SHA-512) come from your browser's Web Crypto API; MD5 is our own implementation of RFC 1321, because Web Crypto leaves it out.</p>
<p><strong>HMAC</strong> (RFC 2104) mixes a secret key into the hash: <code>H((K ⊕ opad) ‖ H((K ⊕ ipad) ‖ message))</code>. It proves a message came from someone who knows the key, which is how webhook signatures and HS256 JWTs work. The key is read as UTF-8 text.</p>
<p><strong>MD5 is insecure</strong> and SHA-1 is weak: people can make two different inputs with the same hash. Use them only to match old checksums. Do not store passwords with any of these fast hashes; use a slow password hash such as Argon2, scrypt or bcrypt.</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { Text: 'abc' },
  expect: ['ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad', '900150983cd24fb0d6963f7d28e17f72'],
};
