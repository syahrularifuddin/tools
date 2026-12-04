import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'cidr-splitter',
  name: 'CIDR Splitter',
  description: 'Split an IPv4 network into equal smaller subnets by count or by new prefix length.',
  category: 'developer',
  keywords: ['cidr', 'subnet', 'split', 'divide', 'vlsm', 'ipv4', 'network'],
  aliases: ['subnet splitter', 'subnetting', 'pecah subnet'],
  icon: 'split',
  related: ['subnet-calculator', 'ip-range-to-cidr'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Splitting a <code>/p</code> network into <code>N</code> equal parts needs <code>k = ⌈log2 N⌉</code> extra prefix bits, so each part is a <code>/(p + k)</code> and you get <code>2^k</code> subnets (the count is rounded up to a power of two). Subnet <code>i</code> starts at <code>network + i × 2^(32 − p − k)</code>.</p>
<p>Usable hosts per subnet are the block size minus the network and broadcast addresses, except <code>/31</code> (2 usable) and <code>/32</code> (1). The table lists up to 1,024 subnets.</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { 'Network (CIDR)': '172.16.0.0/16', 'Number of subnets': '3' },
  expect: ['4 × /18', '172.16.192.0/18'],
};
