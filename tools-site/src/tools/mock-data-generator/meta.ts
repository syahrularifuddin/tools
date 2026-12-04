import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'mock-data-generator',
  name: 'Mock Data Generator',
  description: 'Fake but realistic rows (names, emails, phones, addresses, dates, numbers) as JSON, CSV, SQL or TypeScript.',
  category: 'developer',
  keywords: ['mock', 'fake', 'test data', 'dummy', 'seed', 'fixtures', 'json', 'csv', 'sql', 'faker'],
  aliases: ['data dummy', 'data palsu', 'fake data generator', 'faker'],
  icon: 'users',
  related: ['mock-json', 'mock-csv', 'csv-to-sql'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Each field has a type; rows are built from our own word lists (Indonesian and English names, cities with their provinces or states, streets and company names). Within a row the name, email and username belong to the same person, and the city, province and postal code agree.</p>
<ul>
<li><strong>Seeded</strong>: the seed is hashed (cyrb128) into a small fast generator (sfc32), so the same seed and fields always give the same data. "New seed" picks one with the browser's secure random source.</li>
<li><strong>Safe values</strong>: emails use the reserved <code>example.com</code>/<code>.net</code>/<code>.org</code> domains, US phones use the fictional 555-0100 to 555-0199 range, and IP addresses come from the documentation blocks (RFC 5737). UUIDs are version 4 format.</li>
<li><strong>Ranges</strong> are inclusive; decimals have two places; dates are picked uniformly by day, times in UTC.</li>
</ul>
<p>The preview shows up to 100 rows; Copy and Download include all rows (up to 100,000).</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Rows: '3', Seed: 'halo' }, expect: ['3 rows', '"name": "Citra Halim"', 'sari.permana@example.net'] };
