import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'pdf-structure',
  name: 'PDF Inspector',
  description: 'Inspect a PDF: document info, page sizes, version, fonts, colour spaces, attachments, sizes and object tree.',
  category: 'pdf',
  keywords: ['pdf', 'inspect', 'structure', 'metadata', 'objects', 'catalog', 'analyze', 'properties'],
  aliases: ['struktur pdf', 'info pdf', 'pdf properties', 'pdf analyzer'],
  icon: 'file-search',
  related: ['pdf-page-counter', 'pdf-page-dimensions', 'pdf-version', 'pdf-fonts'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The PDF is opened in this tab with pdf.js (document info, page sizes, bookmarks, form fields) and pdf-lib (the object graph). Nothing is uploaded.</p><ul><li><strong>Overview</strong>: title, author, producer, dates, encryption, form fields, bookmarks and page labels.</li><li><strong>Page sizes</strong> in points (1/72 inch), millimetres and inches, with the paper name within ±2 pt.</li><li><strong>Version</strong> from the <code>%PDF-x.y</code> header and the catalog <code>/Version</code>, plus PDF/A, PDF/X and PDF/UA claims from the XMP metadata.</li><li><strong>Fonts</strong> from every page's resources, <strong>colour spaces</strong> from drawing operators, named spaces and images, <strong>attachments</strong> from the embedded-files list and file notes.</li><li><strong>Sizes</strong>: streams as stored; small objects packed into object streams get an estimated share.</li></ul><p>The object tree lets you open the catalog and follow references; children are built only when you open a branch.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { 'PDF file': 'sample.pdf' }, expect: ['Sample A', 'Halo Tools tests', 'A4 portrait', 'PDF 1.7', 'Helvetica'] };
