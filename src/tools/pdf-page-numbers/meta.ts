import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'pdf-page-numbers',
  name: 'Add Page Numbers to PDF',
  description: 'Number PDF pages ("Page 3 of 12" and other formats) in any corner, from any start number.',
  category: 'pdf',
  keywords: ['pdf', 'page numbers', 'numbering', 'paginate', 'pages', 'footer'],
  aliases: ['nomor halaman pdf', 'number pdf pages', 'pdf pagination'],
  icon: 'list-ordered',
  related: ['pdf-header-footer', 'pdf-bates', 'pdf-watermark', 'pdf-add-date'],
  engine: 'pdf-watermark',
  props: { kind: 'page-numbers' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Each chosen page gets a line of text built from the format: <code>{n}</code> is the page's number and <code>{total}</code> the last number used. Numbering starts at the number you set on the first chosen page, so you can skip a cover with the page range <code>2-</code> and still start at 1.</p>
<p>The numbers are drawn with a standard PDF font by pdf-lib in this tab; nothing is uploaded. On rotated pages they follow the page as it is displayed.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { 'PDF file': 'sample.pdf' }, click: ['Add page numbers'], expect: ['sample-numbered.pdf', '3 pages → 3 pages'] };
