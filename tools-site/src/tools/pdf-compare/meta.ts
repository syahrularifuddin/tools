import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'pdf-compare',
  name: 'PDF Compare',
  description: 'Compare two PDFs page by page: side by side, overlaid, or with changes in red, plus a difference score.',
  category: 'pdf',
  keywords: ['pdf', 'compare', 'diff', 'difference', 'changes', 'versions', 'visual', 'overlay'],
  aliases: ['bandingkan pdf', 'perbedaan pdf', 'pdf diff'],
  icon: 'git-compare',
  related: ['pdf-viewer', 'diff-checker', 'image-compare'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Both files are drawn by pdf.js in this tab, page 1 against page 1, page 2 against page 2, and so on, about 600 pixels wide. If the second page has a different size it is stretched to the first page's size, and the table says so.</p>
<p>A pixel counts as changed when its red, green or blue value differs by more than 48 (out of 255), which ignores the faint anti-aliasing differences between renders. The page score is <code>changed pixels ÷ all pixels</code>; the overall score is the average over all pages, where a page that exists in only one file counts as 100 % different.</p>
<p>This is a visual comparison: it finds moved, added or removed text and graphics, but not invisible changes such as metadata. Nothing is uploaded.</p>`;

export const e2e: ToolExtras['e2e'] = {
  upload: { 'First PDF': 'sample.pdf', 'Second PDF': 'sample-2.pdf' },
  expect: ['Only in first PDF', 'of 3 pages differ'],
};
