import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'yaml-json',
  name: 'YAML ⇄ JSON Converter',
  description: 'Convert YAML to JSON and JSON to YAML, with anchors resolved and errors shown by line and column.',
  category: 'data',
  keywords: ['yaml', 'yml', 'json', 'convert', 'converter', 'config', 'kubernetes', 'docker compose'],
  aliases: ['yaml to json', 'json to yaml', 'yml to json'],
  icon: 'arrow-left-right',
  related: ['yaml-formatter', 'json-studio', 'json-formatter'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>YAML is read with the <code>yaml</code> library (YAML 1.2, core schema), loaded in this page only. Anchors and aliases (<code>&amp;name</code>, <code>*name</code>, <code>&lt;&lt;</code> merge keys) are resolved. Under YAML 1.2, <code>yes</code>, <code>no</code> and <code>on</code> are plain strings, not booleans.</p>
<p>Key order is kept. Whole numbers too long for a JavaScript double keep every digit. Things JSON can't hold are converted and listed: numeric or complex keys become strings, <code>.inf</code> and <code>.nan</code> become <code>null</code>, and several documents (split by <code>---</code>) become one JSON array.</p>
<p>JSON → YAML quotes strings that would otherwise read as numbers, booleans or null (for example <code>"123"</code> and <code>"true"</code>). Comments can't survive a trip through JSON, because JSON has none.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { YAML: 'kota: Medan\nlist:\n  - 1\n  - 2' }, expect: '"kota": "Medan",' };
