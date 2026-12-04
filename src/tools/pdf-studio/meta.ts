import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'pdf-studio',
  name: 'PDF Studio',
  description: 'One workspace for a PDF: edit, annotate, sign, fill forms, organise pages and add a watermark.',
  category: 'pdf',
  keywords: ['pdf', 'studio', 'workspace', 'edit', 'annotate', 'sign', 'organize', 'organise', 'watermark', 'all in one'],
  aliases: ['pdf all in one', 'olah pdf', 'pdf workspace', 'pdf toolkit'],
  icon: 'pencil-ruler',
  related: ['pdf-editor', 'pdf-annotate', 'pdf-sign', 'pdf-organizer', 'pdf-watermark'],
  engine: 'pdf-editor',
  props: { mode: 'studio' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Every editing tool on one page: text, images, shapes and whiteout; highlights, underlines, strikethrough, freehand and notes; a drawn, typed or uploaded signature; form filling; page rotation, reordering, duplicates, blank pages and deletion; and a text watermark on every page.</p>
<p><strong>Apply changes</strong> builds one new PDF with pdf-lib in this tab: form values are filled in, the pages are rebuilt in their new order, your additions are drawn into the page content (flattened) and the watermark is stamped last. Whiteout only covers content; the text under it stays in the file (use PDF Redact to remove it). Undo and redo cover every edit, page changes included. Nothing is uploaded.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { 'PDF file': 'sample.pdf' }, click: ['Rotate right', 'Text', 'Add to page', 'Apply changes'], expect: ['sample-edited.pdf', '1 edit on 1 page flattened'] };
