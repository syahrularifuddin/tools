import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'pdf-rotate',
  name: 'Rotate PDF Pages',
  description: 'Turn all or some PDF pages 90\u00b0 right, 180\u00b0 or 90\u00b0 left, and save a new PDF.',
  category: 'pdf',
  keywords: ['pdf', 'rotate', 'turn', 'orientation', 'landscape', 'portrait', 'pages'],
  aliases: ['putar pdf', 'rotasi pdf', 'rotate pdf pages'],
  icon: 'rotate-cw',
  related: ['pdf-organizer', 'pdf-resize', 'pdf-extract'],
  engine: 'pdf-extract',
  props: { op: 'rotate' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Rotation is stored in each page's <code>/Rotate</code> entry, added to any rotation the page already has, so nothing is redrawn and text stays sharp and selectable.</p><p>Page lists use the numbers as they appear in the file: <code>1-3, 5, 8-</code> (8 to the end), <code>-4</code> (1 to 4), <code>5-2</code> (backwards), <code>odd</code>, <code>even</code>.</p><p>Pages are copied into a new PDF with pdf-lib in this tab; nothing is uploaded. Page content, fonts, images and links on the page stay as they are. Bookmarks and interactive form fields are not carried over (filled-in values stay visible). A password-protected PDF opens with its password and the new file has none.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: {'PDF file': 'sample.pdf'}, fill: {'Pages to rotate': '2'}, click: ['Rotate pages'], expect: ['sample-rotated.pdf', '3 pages → 3 pages'] };
