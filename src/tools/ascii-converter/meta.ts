import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'ascii-converter',
  name: 'ASCII Converter',
  description: 'Convert text to decimal ASCII codes and codes back to text.',
  category: 'developer',
  keywords: ['ascii', 'decimal', 'character codes', 'char code', 'text to ascii'],
  aliases: ['ascii to text', 'kode ascii'],
  icon: 'letter-text',
  engine: 'encoder',
  props: { codec: 'ascii' },
  related: ['ascii-table', 'binary-converter', 'code-point-converter'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Each character becomes its code: <code>A</code> = 65, <code>a</code> = 97, space = 32. ASCII covers 0–127; characters beyond it are given as their Unicode code point in decimal (for example 233 for é), which is what most languages' <code>ord()</code> or <code>codePointAt()</code> return.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Input: 'Halo' }, expect: '72 97 108 111' };
