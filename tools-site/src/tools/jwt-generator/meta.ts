import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'jwt-generator',
  name: 'JWT Generator',
  description: 'Sign JSON Web Tokens with HS, RS, PS, ES or EdDSA, using your key or one generated here.',
  category: 'security',
  keywords: ['jwt', 'json web token', 'sign', 'create', 'hs256', 'rs256', 'es256', 'eddsa', 'token', 'encode'],
  aliases: ['jwt encoder', 'jwt builder', 'buat jwt', 'jwt signer'],
  icon: 'key-square',
  related: ['jwt-decoder', 'key-pair-generator', 'secret-generator'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The header <code>{"alg":…,"typ":"JWT"}</code> and your payload (compacted JSON) are Base64url-encoded and joined with a dot; that text is signed and the Base64url signature is appended: <code>header.payload.signature</code>.</p>
<p>Signing uses your browser's Web Crypto API: HS256/384/512 with a shared secret, RS256/384/512 (RSA PKCS#1 v1.5), PS256/384/512 (RSA-PSS), ES256/384/512 (ECDSA P-256, P-384, P-521, raw <code>r‖s</code> signatures as RFC 7518 requires) and EdDSA (Ed25519, RFC 8037). Private keys are PKCS#8 PEM or JWK; "Generate key pair" makes a fresh one (RSA 2048-bit) and shows the public key that verifies the token.</p>
<p>A random secret is as long as the hash (32 bytes for HS256), the minimum RFC 7518 asks for. The payload is not encrypted: anyone with the token can read it. Secrets and keys stay in this tab and are never put in links or saved.</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { Secret: 'halo-demo-secret', Payload: '{"sub":"user-42"}' },
  expect: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ1c2VyLTQyIn0.NbZSpnWZAG74FU39egoOjS53PIIL2F8AwC6f0g6if00',
};
