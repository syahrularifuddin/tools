import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'pdf-merge',
  name: 'Merge PDF',
  description: 'Join two or more PDFs into one, in the order you choose. Runs in your browser; nothing is uploaded.',
  category: 'pdf',
  keywords: ['pdf', 'merge', 'combine', 'join', 'append', 'files', 'pages'],
  aliases: ['gabung pdf', 'gabungkan pdf', 'combine pdf', 'pdf merger', 'pdf joiner'],
  icon: 'combine',
  related: ['pdf-split', 'pdf-interleave', 'pdf-organizer', 'images-to-pdf'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Every page of each file is copied, file after file in the order of the list, into a new PDF with pdf-lib in this tab. Nothing is uploaded. Title and author come from the first file.</p>
<p>Page content, fonts, images and links on the page stay as they are. Bookmarks and interactive form fields are not carried over (filled-in values stay visible). Password-protected files need their password removed first (PDF Unlock). Up to 50 files and 2,000 pages in total.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { 'PDF files': ['sample.pdf', 'sample-2.pdf'] }, click: ['Merge files'], expect: ['sample-merged.pdf', '5 pages'] };
