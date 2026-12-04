import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'pdf-size-analyzer',
  name: 'PDF Size Analyzer',
  description: 'See what makes a PDF big: images, fonts, page content, forms and metadata, plus the largest objects.',
  category: 'pdf',
  keywords: ['pdf', 'size', 'analyze', 'file size', 'large', 'why big', 'bloat'],
  aliases: ['analisis ukuran pdf', 'kenapa pdf besar', 'pdf size breakdown'],
  icon: 'chart-pie',
  related: ['pdf-structure', 'pdf-page-counter', 'pdf-page-dimensions', 'pdf-version'],
  engine: 'pdf-structure',
  props: { focus: 'size' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Every object in the file is classified: images, font programs, page content streams, form and annotation appearances, XMP metadata, attached files and the rest. Streams count with their stored (compressed) length.</p><p>Small objects packed into object streams are compressed together, so each gets a share of those streams in proportion to its uncompressed size. What is left of the file size is the header, cross-reference table and trailer. Percentages are rounded to add up to 100.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { 'PDF file': 'sample.pdf' }, expect: ['Page content', 'Largest objects', '%'] };
