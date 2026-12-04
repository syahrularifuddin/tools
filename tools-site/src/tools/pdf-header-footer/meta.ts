import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'pdf-header-footer',
  name: 'PDF Header and Footer',
  description: 'Add a header and a footer line to PDF pages, with the file name, page numbers or your own text.',
  category: 'pdf',
  keywords: ['pdf', 'header', 'footer', 'running head', 'page numbers', 'text'],
  aliases: ['header footer pdf', 'kop pdf', 'add header to pdf'],
  icon: 'panel-top',
  related: ['pdf-page-numbers', 'pdf-watermark', 'pdf-add-date', 'pdf-bates'],
  engine: 'pdf-watermark',
  props: { kind: 'header-footer' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The header is placed at the top and the footer at the bottom of each chosen page, the margin you set from the edge, aligned left, centre or right. Both accept <code>{n}</code> (page number), <code>{total}</code> (page count) and <code>{name}</code> (file name).</p>
<p>Text is drawn with a standard PDF font by pdf-lib in this tab; nothing is uploaded. Check that it does not overlap content close to the page edge.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { 'PDF file': 'sample.pdf' }, click: ['Add header and footer'], expect: ['sample-header-footer.pdf', '3 pages → 3 pages'] };
