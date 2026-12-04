import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'ip-range-to-cidr',
  name: 'IP Range to CIDR',
  description: 'Turn a start and end IPv4 address into the smallest list of CIDR blocks that covers it exactly.',
  category: 'developer',
  keywords: ['ip range', 'cidr', 'ipv4', 'summarize', 'aggregate', 'firewall', 'allowlist'],
  aliases: ['range to cidr', 'ip range converter'],
  icon: 'list-tree',
  related: ['subnet-calculator', 'cidr-splitter', 'ip-converter'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Both addresses are read as 32-bit numbers. Starting at the first address, the tool takes the largest block that is aligned there (its size is the lowest set bit of the address) and halves it until it ends at or before the last address. That block is emitted as <code>address/(32 − log2 size)</code> and the search continues after it.</p>
<p>The result is the shortest exact list: <code>10.0.0.1 – 10.0.0.10</code> needs five blocks, while <code>192.168.0.0 – 192.168.0.255</code> is a single <code>/24</code>.</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { 'Start IP': '192.168.0.128', 'End IP': '192.168.2.63' },
  expect: ['3 blocks', '192.168.1.0/24', '192.168.2.0/26'],
};
