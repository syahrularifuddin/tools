import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'jwt-inspect',
  name: 'JWT Inspector',
  description: 'Read a JWT\'s header and claims with human-readable dates and expiry status. Decode only.',
  category: 'security',
  keywords: ['jwt', 'inspect', 'decode', 'claims', 'expiry', 'exp', 'token', 'bearer'],
  aliases: ['jwt viewer', 'jwt reader', 'decode jwt'],
  icon: 'scan-text',
  engine: 'jwt-decoder',
  props: { verify: false },
  related: ['jwt-decoder', 'jwt-generator'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The token's header and payload are Base64url-decoded and shown as JSON. Time claims (<code>exp</code>, <code>nbf</code>, <code>iat</code>, <code>auth_time</code>) are seconds since 1970-01-01 UTC and appear as dates in your time zone, with how long ago or from now.</p>
<p>This view only reads the token; it does not check the signature. To check it with a secret or public key, use the JWT Decoder. The token stays in this tab and is not saved.</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { JWT: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJlMmUtdGVzdCIsImlhdCI6MTU3NzgzNjgwMCwiZXhwIjoxNjAwMDAwMDAwfQ.B27kpraxARs_wvtSiALG7adE3Gs52NssfPOu_6fW46g' },
  expect: ['e2e-test', 'Expired', 'Sep 13, 2020'],
};
