import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'json-viewer',
  name: 'JSON Viewer',
  description: 'Explore JSON as a collapsible tree with key counts, even for large files.',
  category: 'data',
  keywords: ['json', 'viewer', 'tree', 'explore', 'inspect'],
  aliases: ['json tree', 'lihat json'],
  icon: 'list-tree',
  engine: 'json-studio',
  props: { view: 'tree' },
  related: ['json-formatter', 'json-path', 'json-studio'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The JSON is parsed in your browser and shown as a tree. The first two levels start open; click a row (or press Enter on it) to open or close it. Large arrays show 200 entries at a time so big files stay responsive.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { JSON: '{"city":"Surabaya","n":[1,2]}' }, expect: ['"Surabaya"', '2 items'] };
