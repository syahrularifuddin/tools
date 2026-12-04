import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'bytes-converter',
  name: 'Bytes Converter',
  description: 'Convert bytes, KB, MB, GB, TB and KiB, MiB, GiB, plus bits, with SI and binary side by side.',
  category: 'converters',
  keywords: ['bytes', 'bits', 'kilobyte', 'megabyte', 'gigabyte', 'terabyte', 'kib', 'mib', 'gib', 'data size', 'storage'],
  aliases: ['gb to gib', 'mb to mib', 'mbps to mb/s', 'file size converter', 'konversi byte'],
  icon: 'hard-drive',
  engine: 'unit-converter',
  props: { family: 'data' },
  related: ['unit-converter', 'number-base-converter'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Each unit is an exact number of bytes. The value is converted to bytes, then to the target unit, and rounded to 15 significant digits.</p>
<ul>
<li><strong>Decimal (SI)</strong> prefixes are powers of 1000: 1 kB = 1000 B, 1 MB = 10<sup>6</sup> B, 1 GB = 10<sup>9</sup> B. Drive makers and network speeds use these.</li>
<li><strong>Binary (IEC)</strong> prefixes are powers of 1024: 1 KiB = 1024 B, 1 MiB = 1024² B, 1 GiB = 1024³ B. Memory sizes and many operating systems use these, often labelled "GB".</li>
<li><strong>Bits</strong>: 1 byte = 8 bits. Connection speeds are in bits (Mbit/s), file sizes in bytes, so 100 Mbit/s moves at most 12.5 MB per second.</li>
</ul>`;

export const e2e: ToolExtras['e2e'] = { fill: { Value: '500' }, expect: '465.661287308 GiB' };
