import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'ip-converter',
  name: 'IP Address Converter',
  description: 'Convert an IPv4 address between dotted, integer, hex, binary, octal and IPv4-mapped IPv6.',
  category: 'developer',
  keywords: ['ip', 'ipv4', 'decimal', 'integer', 'hex', 'binary', 'ipv4-mapped', 'ipv6', 'long'],
  aliases: ['ip to decimal', 'ip to integer', 'ip to hex', 'ip to binary', 'decimal to ip'],
  icon: 'binary',
  related: ['subnet-calculator', 'ipv6-calculator', 'number-base-converter'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>An IPv4 address is one 32-bit number. Dotted decimal writes its four bytes in base 10: <code>a.b.c.d = a×256³ + b×256² + c×256 + d</code>, so <code>192.168.1.1 = 3232235777 = 0xC0A80101</code>.</p>
<p>The IPv4-mapped IPv6 form puts the 32 bits after <code>::ffff:</code>, either as dotted decimal (<code>::ffff:192.168.1.1</code>) or as two hex groups (<code>::ffff:c0a8:101</code>). The reverse DNS name lists the bytes backwards under <code>in-addr.arpa</code>.</p>
<p>Dotted input is strict: each part is 0–255 with no leading zeros, because some systems read a leading zero as octal.</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { 'IP address': '0xC0A80101' },
  expect: ['192.168.1.1', '3232235777', '::ffff:c0a8:101'],
};
