import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'yaml-formatter',
  name: 'YAML Formatter',
  description: 'Re-indent and tidy YAML while keeping comments and anchors, and check it for syntax errors.',
  category: 'data',
  keywords: ['yaml', 'yml', 'format', 'beautify', 'indent', 'lint', 'validate'],
  aliases: ['yaml beautifier', 'yaml validator', 'yaml lint'],
  icon: 'file-code',
  engine: 'yaml-json',
  props: { mode: 'format' },
  related: ['yaml-json', 'json-formatter'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The YAML is parsed into a document tree with the <code>yaml</code> library and written back with the indent you choose. Comments, anchors, aliases, quoting style and <code>---</code> document markers are kept; long lines are not folded. Syntax errors (bad indentation, a tab used for indent, duplicate keys, unclosed brackets) are reported with their line and column.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { YAML: 'kota:   Medan   # ibu kota\nitems:\n- satu\n- dua' }, expect: ['kota: Medan # ibu kota', '  - satu'] };
