import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'pdf-inspector',
  name: 'PDF Metadata Editor',
  description: 'See and edit a PDF’s title, author, subject, keywords and dates, plus its version and page size.',
  category: 'pdf',
  keywords: ['pdf', 'metadata', 'properties', 'title', 'author', 'subject', 'keywords', 'producer', 'creation date', 'inspector', 'info'],
  aliases: ['edit metadata pdf', 'properti pdf', 'pdf properties', 'pdf info editor'],
  icon: 'file-pen',
  related: ['pdf-remove-metadata', 'pdf-structure', 'pdf-version', 'pdf-page-dimensions'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The values are read with pdf.js from the PDF's document information dictionary, which is what most viewers show under File › Properties. When you save, pdf-lib writes the fields you changed (empty fields are removed) and keeps everything else in the file as it was.</p>
<p>Many PDFs also carry the same details as XMP, an XML copy that some viewers prefer. It is removed on save so it can't contradict the values you set. Dates are shown and saved in your local time zone. Nothing is uploaded.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { 'PDF file': 'sample.pdf' }, fill: { 'Title': 'Quarterly report' }, click: ['Save changes'], expect: ['sample-edited.pdf', 'Title: Quarterly report'] };
