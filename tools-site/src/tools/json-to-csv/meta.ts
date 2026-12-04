import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'json-to-csv',
  name: 'JSON to CSV',
  description: 'Convert a JSON array of objects to CSV, flattening nested fields into dotted columns.',
  category: 'data',
  keywords: ['json', 'csv', 'convert', 'flatten', 'export'],
  aliases: ['konversi json ke csv', 'json2csv'],
  icon: 'file-spreadsheet',
  related: ['csv-to-json', 'json-to-sql', 'csv-studio'],
  engine: 'csv-studio',
  props: { view: 'convert', source: 'json', to: 'csv' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The rows come from the top-level array, or from the first array of objects inside the document (for example <code>items</code>). Nested objects become columns such as <code>address.city</code>; arrays are written as JSON text; <code>null</code> becomes a blank cell. Columns appear in the order keys are first seen.</p><p>Invalid JSON is reported with its line and column.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { "JSON file": 'sample.json' }, expect: ['id,price', '1,9.5'] };
