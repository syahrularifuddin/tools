import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'pdf-attachments',
  name: 'PDF Attachment Extractor',
  description: 'Find files attached inside a PDF and save them, without uploading anything.',
  category: 'pdf',
  keywords: ['pdf', 'attachments', 'embedded files', 'extract', 'portfolio'],
  aliases: ['lampiran pdf', 'ekstrak lampiran pdf', 'pdf embedded files'],
  icon: 'paperclip',
  related: ['pdf-structure', 'pdf-page-counter', 'pdf-page-dimensions', 'pdf-version'],
  engine: 'pdf-structure',
  props: { focus: 'attachments' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>PDFs can carry other files in two places: the document's list of embedded files (a name tree under <code>/Names /EmbeddedFiles</code>) and file-attachment notes on pages. Both are read here and each file can be saved as it was stored.</p><p>Attached files are not opened or run; they are only copied out when you press Download.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { 'PDF file': 'sample.pdf' }, expect: ['No attached files in this PDF.', 'notes on 3 pages'] };
