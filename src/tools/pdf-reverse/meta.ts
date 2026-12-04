import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'pdf-reverse',
  name: 'Reverse PDF Pages',
  description: 'Flip the page order of a PDF so the last page comes first. Runs in your browser.',
  category: 'pdf',
  keywords: ['pdf', 'reverse', 'backwards', 'flip', 'order', 'pages'],
  aliases: ['balik urutan pdf', 'reverse pdf order'],
  icon: 'arrow-down-up',
  related: ['pdf-reorder', 'pdf-interleave', 'pdf-organizer'],
  engine: 'pdf-extract',
  props: { op: 'reverse' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The new file holds the same pages from last to first, handy for documents scanned from the wrong end of the stack.</p><p>Pages are copied into a new PDF with pdf-lib in this tab; nothing is uploaded. Page content, fonts, images and links on the page stay as they are. Bookmarks and interactive form fields are not carried over (filled-in values stay visible). A password-protected PDF opens with its password and the new file has none.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: {'PDF file': 'sample.pdf'}, click: ['Reverse order'], expect: ['sample-reversed.pdf', '3 pages → 3 pages'] };
