import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'csv-validator',
  name: 'CSV Validator',
  description: 'Check a CSV for unclosed quotes, ragged rows, bad headers and odd values, with line numbers.',
  category: 'data',
  keywords: ['csv', 'validate', 'lint', 'check', 'errors', 'rfc 4180', 'quotes'],
  aliases: ['cek csv', 'csv lint', 'csv checker'],
  icon: 'file-check',
  related: ['csv-formatter', 'csv-analyzer', 'csv-studio'],
  engine: 'csv-studio',
  props: { view: 'validate' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The file is parsed by the RFC 4180 rules: a quoted field may contain the delimiter, line breaks and doubled quotes (<code>""</code>). The delimiter is detected from the first lines unless you pick one.</p>
<ul>
<li><strong>Quotes</strong>: a quote that is never closed, a quote in the middle of an unquoted field, or text right after a closing quote.</li>
<li><strong>Ragged rows</strong>: a row with more or fewer fields than the header.</li>
<li><strong>Headers</strong>: blank or repeated column names.</li>
<li><strong>Odd values</strong>: a text cell in a column that otherwise holds numbers (at least 3 numbers, and at most one odd value per 4 numbers), which usually means a typo.</li>
</ul>
<p>Line numbers count physical lines, so a quoted field spanning lines moves later rows down. Up to 500 problems are listed.</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { 'CSV data': 'id,qty\n1,2\n2\n3,"4' },
  expect: ['Line 3:', 'Expected 2 fields, found 1', 'never closed'],
};
