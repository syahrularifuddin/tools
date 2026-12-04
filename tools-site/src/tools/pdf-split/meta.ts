import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'pdf-split',
  name: 'Split PDF',
  description: 'Split a PDF into single pages, every N pages or custom ranges; download all as a ZIP.',
  category: 'pdf',
  keywords: ['pdf', 'split', 'separate', 'divide', 'pages', 'ranges', 'zip', 'burst'],
  aliases: ['pisah pdf', 'pecah pdf', 'split pdf pages', 'pdf splitter'],
  icon: 'scissors',
  related: ['pdf-merge', 'pdf-extract', 'pdf-organizer', 'pdf-delete-pages'],
  engine: 'pdf-extract',
  props: { op: 'split' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p><strong>Single pages</strong> makes one file per page; <strong>Every N pages</strong> cuts the document into equal parts (the last may be shorter); <strong>Ranges</strong> makes one file per comma-separated range, e.g. <code>1-3, 4-6, 7-</code>. Files are named after the pages they hold, e.g. <code>report-pages-4-6.pdf</code>, and several download together as a ZIP.</p><p>Pages are copied into a new PDF with pdf-lib in this tab; nothing is uploaded. Page content, fonts, images and links on the page stay as they are. Bookmarks and interactive form fields are not carried over (filled-in values stay visible). A password-protected PDF opens with its password and the new file has none.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: {'PDF file': 'sample.pdf'}, click: ['Split'], expect: ['3 files', 'sample-page-1.pdf', 'sample-page-3.pdf'] };
