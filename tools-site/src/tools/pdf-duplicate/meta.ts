import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'pdf-duplicate',
  name: 'Duplicate PDF Pages',
  description: 'Copy PDF pages one or more times, right after each page or at the end.',
  category: 'pdf',
  keywords: ['pdf', 'duplicate', 'copy', 'repeat', 'pages', 'clone'],
  aliases: ['gandakan halaman pdf', 'duplikat pdf', 'copy pdf pages'],
  icon: 'copy-plus',
  related: ['pdf-organizer', 'pdf-extract', 'pdf-n-up'],
  engine: 'pdf-extract',
  props: { op: 'duplicate' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Each chosen page is repeated the number of times you set, either straight after the page (1, 1, 2, 2) or after the last page. Copies share the page's fonts and images, so the file grows only a little. The result is capped at 2,000 pages.</p><p>Page lists use the numbers as they appear in the file: <code>1-3, 5, 8-</code> (8 to the end), <code>-4</code> (1 to 4), <code>5-2</code> (backwards), <code>odd</code>, <code>even</code>.</p><p>Pages are copied into a new PDF with pdf-lib in this tab; nothing is uploaded. Page content, fonts, images and links on the page stay as they are. Bookmarks and interactive form fields are not carried over (filled-in values stay visible). A password-protected PDF opens with its password and the new file has none.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: {'PDF file': 'sample.pdf'}, fill: {'Pages to duplicate': '1'}, click: ['Duplicate pages'], expect: ['sample-duplicated.pdf', '3 pages → 4 pages'] };
