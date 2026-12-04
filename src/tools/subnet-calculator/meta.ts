import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'subnet-calculator',
  name: 'Subnet Calculator',
  description: 'Network, broadcast, mask, wildcard, host range and type for any IPv4 address and CIDR prefix.',
  category: 'developer',
  keywords: ['subnet', 'ipv4', 'cidr', 'netmask', 'broadcast', 'network', 'hosts', 'wildcard'],
  aliases: ['ip calculator', 'cidr calculator', 'kalkulator subnet'],
  icon: 'network',
  related: ['cidr-splitter', 'ip-range-to-cidr', 'ip-converter', 'ipv6-calculator'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>An IPv4 address is a 32-bit number. The prefix length <code>/n</code> sets the first <code>n</code> bits of the mask to 1. Then <code>network = address AND mask</code>, <code>wildcard = NOT mask</code> and <code>broadcast = network OR wildcard</code>.</p>
<p>A block holds <code>2^(32 − n)</code> addresses. Normally the network and broadcast addresses are not usable, so hosts = total − 2. A <code>/31</code> has 2 usable addresses (point-to-point links, RFC 3021) and a <code>/32</code> is one host.</p>
<p>The class comes from the first octet (A 0–127, B 128–191, C 192–223, D multicast, E reserved). The type marks private (RFC 1918), loopback, link-local, CGNAT, documentation and other special ranges.</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { 'IP address / CIDR': '10.20.30.40/20' },
  expect: ['10.20.16.0/20', '10.20.31.255', '4,094'],
};
