import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'pdf-watermark',
  name: 'PDF Watermark',
  description: 'Stamp text such as CONFIDENTIAL or DRAFT across PDF pages, with size, angle, colour and opacity.',
  category: 'pdf',
  keywords: ['pdf', 'watermark', 'stamp', 'confidential', 'draft', 'text', 'overlay'],
  aliases: ['watermark pdf', 'tanda air pdf', 'stempel pdf'],
  icon: 'stamp',
  related: ['pdf-page-numbers', 'pdf-header-footer', 'pdf-add-date', 'pdf-bates', 'pdf-flatten'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The PDF is opened with pdf-lib in this tab and your text is drawn on top of each chosen page with a standard PDF font (Helvetica, Times or Courier), so it stays sharp at any zoom. Nothing is uploaded.</p>
<p>The text is centred on its position, then turned by the angle you set; on pages that are displayed rotated, the position and angle follow the page as you see it. Opacity is a transparency setting in the PDF, so the page underneath stays readable.</p>
<p>A watermark added this way is a separate layer: anyone with a PDF editor can remove it. The standard fonts cover Western European letters; other characters are drawn as <code>?</code>.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { 'PDF file': 'sample.pdf' }, click: ['Add watermark'], expect: ['sample-watermarked.pdf', '3 pages → 3 pages'] };
