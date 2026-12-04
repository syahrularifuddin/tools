import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'xml-validator',
  name: 'XML Validator',
  description: 'Check that XML is well-formed and see the line, column and reason for the first error.',
  category: 'data',
  keywords: ['xml', 'validate', 'validator', 'well-formed', 'lint', 'check', 'syntax'],
  aliases: ['xml checker', 'xml lint', 'cek xml'],
  icon: 'file-check',
  engine: 'xml-formatter',
  props: { mode: 'validate' },
  related: ['xml-formatter', 'json-validator'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The text is checked against the XML 1.0 well-formedness rules: exactly one root element, every tag closed in the right order, quoted and unique attributes, no bare <code>&amp;</code> or <code>&lt;</code>, only the five predefined entities (unless a DOCTYPE declares more), no <code>--</code> inside comments, and the <code>&lt;?xml?&gt;</code> declaration only at the very start.</p>
<p>The first problem is reported with its line and column, the line itself and a caret. This is a syntax check; it does not validate against a DTD or an XML Schema.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { XML: '<a>\n  <b>Medan</a>' }, expect: ['Line 2, column 11', 'Expected </b>'] };
