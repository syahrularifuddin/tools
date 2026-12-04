import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'ascii-table',
  name: 'ASCII Table',
  description: 'All 128 ASCII characters with decimal, hex, octal and binary codes. Searchable.',
  category: 'developer',
  keywords: ['ascii', 'character codes', 'control characters', 'hex', 'octal', 'binary', 'chart'],
  aliases: ['tabel ascii', 'ascii chart', 'ascii codes'],
  icon: 'table',
  related: ['unicode-inspector', 'ascii-converter', 'number-base-converter'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>ASCII is a 7-bit code, so it has 128 characters numbered 0 to 127. Codes 0 to 31 and 127 are control characters (for example <code>LF</code> = 10 ends a line on Linux and macOS, <code>CR LF</code> = 13 10 on Windows). Codes 32 to 126 are printable: space, punctuation, digits and the Latin letters.</p>
<p>Each row shows the same number in decimal, hexadecimal, octal and 7-bit binary. Upper and lower case letters differ by 32 (one bit): <code>A</code> is 65, <code>a</code> is 97.</p>
<p>Search matches a decimal code, a hex code (<code>41</code>, <code>0x41</code> or <code>\\x41</code>), the character itself, or words from its description.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Search: 'tilde' }, expect: ['1111110', '1 of 128 characters match'] };
