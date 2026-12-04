import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'ipv6-calculator',
  name: 'IPv6 Calculator',
  description: 'Compress and expand IPv6 addresses, see the prefix range, address type and reverse DNS name.',
  category: 'developer',
  keywords: ['ipv6', 'compress', 'expand', 'prefix', 'subnet', 'rfc 5952', 'ip6.arpa', 'cidr'],
  aliases: ['ipv6 subnet calculator', 'ipv6 compressor', 'ipv6 expander'],
  icon: 'globe',
  related: ['subnet-calculator', 'ip-converter'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>An IPv6 address is 128 bits written as eight 16-bit hex groups. The <strong>compressed</strong> form follows RFC 5952: lowercase, leading zeros dropped, and the longest run of two or more zero groups replaced by <code>::</code> (the first one if two runs are equally long). A single zero group is never shortened. IPv4-mapped addresses are shown as <code>::ffff:a.b.c.d</code>.</p>
<p>For a prefix <code>/n</code>, the network is the address with the last <code>128 − n</code> bits cleared, and the block holds <code>2^(128 − n)</code> addresses. The type comes from the IANA special-purpose blocks (loopback, link-local <code>fe80::/10</code>, unique local <code>fc00::/7</code>, multicast <code>ff00::/8</code>, documentation <code>2001:db8::/32</code>, global unicast <code>2000::/3</code>…).</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { 'IPv6 address': '2001:0db8:0000:0000:0001:0000:0000:0001/48' },
  expect: ['2001:db8::1:0:0:1', '2001:db8::/48', 'Documentation'],
};
