import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'json-studio',
  name: 'JSON Studio',
  description: 'Validate, format, minify, sort and explore JSON as a tree, with counts and YAML or CSV output.',
  category: 'data',
  keywords: ['json', 'format', 'validate', 'minify', 'tree', 'yaml', 'csv', 'pretty print', 'lint'],
  aliases: ['json tools', 'json editor', 'rapikan json'],
  icon: 'braces',
  related: ['json-formatter', 'json-validator', 'json-viewer', 'yaml-json', 'json-path'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Your text is read by a strict JSON parser (RFC 8259) written for this site. When something is wrong it stops at the first problem and reports the line and column, with the line shown and a caret under the spot. It names common mistakes: trailing commas, single quotes, unquoted keys, comments, <code>NaN</code>, leading zeros.</p>
<p>Key order is kept exactly as written. Numbers that a JavaScript double can't hold without changing digits (such as <code>12345678901234567890</code>) are kept as their original text, so formatting never alters an ID. Duplicate keys are allowed by the standard; the last value wins and you get a warning.</p>
<p>CSV output puts one row per array item and turns nested keys into dot paths (<code>owner.city</code>). YAML output uses the <code>yaml</code> library, loaded only when you open that tab. Nothing leaves your browser.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { JSON: '{"b":1,"a":[true,null]}' }, expect: ['Valid JSON', '"a": ['] };
