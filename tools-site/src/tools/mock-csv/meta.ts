import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'mock-csv',
  name: 'Mock CSV Generator',
  description: 'Generate a CSV of fake people, addresses, dates and numbers to test imports and spreadsheets.',
  category: 'data',
  keywords: ['mock', 'csv', 'fake', 'dummy', 'sample data', 'test data', 'spreadsheet'],
  aliases: ['csv dummy', 'fake csv', 'sample csv'],
  icon: 'file-spreadsheet',
  related: ['mock-data-generator', 'mock-json', 'csv-studio'],
  engine: 'mock-data-generator',
  props: { format: 'csv' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The first line holds the field names; each following line is one record. Fields are quoted only when they contain a comma, a quote or a line break (RFC 4180).</p>
<p>Names, places and companies come from our own Indonesian and English word lists; the seed makes the file repeatable.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Rows: '2', Seed: 'halo' }, expect: ['id,name,email,phone,city,joined,orders,active', '1,Citra Halim,citra.halim62@example.com'] };
