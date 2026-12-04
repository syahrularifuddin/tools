import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'jwt-decoder',
  name: 'JWT Decoder',
  description: 'Decode a JSON Web Token, read its claims and expiry, and verify the signature with a secret or public key.',
  category: 'security',
  keywords: ['jwt', 'json web token', 'decode', 'verify', 'signature', 'hs256', 'rs256', 'es256', 'claims', 'bearer'],
  aliases: ['jwt debugger', 'jwt verify', 'token decoder'],
  icon: 'shield-check',
  related: ['jwt-generator', 'jwt-inspect', 'key-pair-generator', 'secret-generator'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>A JWT is three Base64url parts joined by dots: a JSON header, a JSON payload (the claims) and a signature over <code>header.payload</code>. Decoding needs no key, so anyone holding a token can read it; only the signature shows who made it and that nothing was changed.</p>
<p>Times such as <code>exp</code>, <code>nbf</code> and <code>iat</code> are seconds since 1970-01-01 UTC and are shown in your time zone. A token counts as expired from the second in <code>exp</code> and as valid from the second in <code>nbf</code> (RFC 7519).</p>
<p>Signatures are checked with your browser's Web Crypto API: HS256/384/512 (HMAC with a shared secret, as UTF-8 text or Base64), RS256/384/512 (RSA PKCS#1 v1.5), PS256/384/512 (RSA-PSS), ES256/384/512 (ECDSA P-256, P-384, P-521) and EdDSA (Ed25519). Public keys can be a PEM <code>BEGIN PUBLIC KEY</code> block or a JWK.</p>
<p>Tokens, secrets and keys stay in this tab. They are not saved and never go into "Copy link with values".</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { JWT: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJlMmUtdGVzdCIsImlhdCI6MTU3NzgzNjgwMCwiZXhwIjoxNjAwMDAwMDAwfQ.B27kpraxARs_wvtSiALG7adE3Gs52NssfPOu_6fW46g' },
  expect: ['e2e-test', 'Expired', 'Signature verified'],
};
