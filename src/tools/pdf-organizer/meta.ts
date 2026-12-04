import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'pdf-organizer',
  name: 'PDF Organizer',
  description: 'See every page as a thumbnail: reorder, rotate, duplicate, delete and add blank pages, then save.',
  category: 'pdf',
  keywords: ['pdf', 'organize', 'organise', 'arrange', 'reorder', 'rotate', 'delete', 'pages', 'thumbnails', 'blank page', 'sort'],
  aliases: ['atur halaman pdf', 'susun pdf', 'pdf organiser', 'pdf page manager', 'rearrange pdf'],
  icon: 'layout-grid',
  related: ['pdf-reorder', 'pdf-rotate', 'pdf-delete-pages', 'pdf-merge', 'pdf-split'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Thumbnails are drawn with pdf.js in this tab as you scroll. Your changes are a plan (which page, in what order, with what extra rotation) until you press <strong>Apply changes</strong>; then pdf-lib copies the pages into a new PDF. Nothing is uploaded.</p>
<ul><li>Select pages by clicking them (click again to unselect), then use the toolbar. <strong>Insert blank</strong> adds a page the size of the one before it, after the last selected page or at the end.</li>
<li>By keyboard: Tab to a page, Space to select, <code>←</code>/<code>→</code> to go to the next page, <code>Alt</code>+arrows to move it, <code>R</code> / <code>Shift</code>+<code>R</code> to rotate, <code>Delete</code> to remove.</li>
<li>Rotation is stored in each page's <code>/Rotate</code> entry, so text stays sharp. Bookmarks and interactive form fields are not carried over (filled-in values stay visible). A password-protected PDF is saved without its password.</li></ul>
`;

export const e2e: ToolExtras['e2e'] = { upload: { 'PDF file': 'sample.pdf' }, click: ['Position 2, page 2', 'Delete', 'Apply changes'], expect: ['sample-organized.pdf', '3 pages → 2 pages'] };
