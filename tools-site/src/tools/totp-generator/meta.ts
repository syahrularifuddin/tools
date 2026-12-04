import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'totp-generator',
  name: 'TOTP Generator',
  description: 'Two-factor codes from a Base32 secret, with a countdown, otpauth:// link and QR code for authenticator apps.',
  category: 'security',
  keywords: ['totp', '2fa', 'otp', 'one-time password', 'authenticator', 'mfa', 'base32', 'otpauth', 'google authenticator'],
  aliases: ['2fa code generator', 'kode otp', 'authenticator code'],
  icon: 'timer-reset',
  related: ['secret-generator', 'password-generator', 'qr-code-generator'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>TOTP (RFC 6238) counts 30-second steps since 1970-01-01 UTC: <code>T = floor(unix time / 30)</code>. HOTP (RFC 4226) then computes <code>HMAC-SHA1(secret, T)</code>, takes 4 bytes at an offset given by the last nibble, drops the top bit and keeps the last 6 digits. The HMAC runs in your browser's Web Crypto API; the code matches the RFC 6238 test vectors.</p>
<p>The secret is Base32 (RFC 4648: letters A–Z and digits 2–7). "New random secret" makes 160 random bits, the size RFC 4226 recommends. The QR code holds an <code>otpauth://totp/Issuer:account?secret=…</code> link that authenticator apps read; it is drawn here, not fetched.</p>
<p>Your clock matters: if codes are rejected, compare this page's time with the server's using "Unix time". The secret is kept in this tab only and is never saved or put in links. Anyone who sees the secret or the QR code can make your codes.</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { 'Secret (Base32)': 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ', Digits: '8', 'Unix time': '59' },
  expect: ['94287082', 'otpauth://totp/Halo%20Tools:ana%40example.com?secret=GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ'],
};
