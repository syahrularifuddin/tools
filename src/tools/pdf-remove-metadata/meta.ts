import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'pdf-remove-metadata',
  name: 'Remove PDF Metadata',
  description: 'Strip the author, software, dates and XMP data hidden in a PDF before you share it. Nothing is uploaded.',
  category: 'pdf',
  keywords: ['pdf', 'metadata', 'remove', 'strip', 'clean', 'privacy', 'security', 'anonymize', 'author', 'xmp'],
  aliases: ['hapus metadata pdf', 'clean pdf metadata', 'anonymise pdf'],
  icon: 'eraser',
  related: ['pdf-inspector', 'remove-metadata', 'pdf-redact', 'pdf-protect'],
  engine: 'pdf-inspector',
  props: { mode: 'strip' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>A PDF often records who wrote it, which programs made it, when, and sometimes an editing history. This tool removes the document information dictionary, the XMP metadata of the document and of each page, and private application data (PieceInfo), then drops every object that is no longer referenced so the old values are really gone from the saved file.</p>
<p>It does not change the visible content: names typed on the pages, comments, and details embedded inside images stay. Use the redact tool for text on the page.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { 'PDF file': 'sample.pdf' }, click: ['Remove metadata'], expect: ['sample-no-metadata.pdf', 'No metadata left'] };
