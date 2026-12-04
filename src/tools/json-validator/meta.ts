import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'json-validator',
  name: 'JSON Validator',
  description: 'Check JSON syntax and get the exact line, column and reason for the first error.',
  category: 'data',
  keywords: ['json', 'validate', 'lint', 'check', 'syntax', 'error'],
  aliases: ['json lint', 'json checker', 'cek json'],
  icon: 'file-check',
  engine: 'json-studio',
  props: { view: 'format' },
  related: ['json-formatter', 'json-schema', 'xml-validator'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>A strict parser follows the JSON standard (RFC 8259) character by character. At the first problem it stops and shows the line and column, the line itself with a caret, and a plain reason such as "Trailing comma before } is not allowed" or "Property names must be in double quotes". Duplicate keys are valid JSON but get a warning.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { JSON: '{"a": 1,}' }, expect: ['Line 1, column 9', 'Trailing comma'] };
