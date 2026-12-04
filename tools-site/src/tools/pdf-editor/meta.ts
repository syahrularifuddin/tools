import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'pdf-editor',
  name: 'PDF Editor',
  description: 'Add text, images, shapes and whiteout to a PDF, fill its form fields and rotate, reorder or delete pages.',
  category: 'pdf',
  keywords: ['pdf', 'edit', 'editor', 'add text', 'add image', 'whiteout', 'shapes', 'form', 'fill', 'pages'],
  aliases: ['edit pdf', 'ubah pdf', 'tulis di pdf', 'pdf filler', 'fill pdf form'],
  icon: 'file-pen',
  related: ['pdf-studio', 'pdf-annotate', 'pdf-sign', 'pdf-redact', 'pdf-organizer'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The PDF is drawn by pdf.js in this tab and everything you add sits on top of the page as you edit. Positions are kept in PDF points (1/72 inch) of the page as it is shown, so they land in the same place whatever the zoom or rotation. <strong>Apply changes</strong> builds a new PDF with pdf-lib: text is set in the standard PDF fonts (Helvetica, Times, Courier), images are embedded, and shapes are drawn as vector graphics. All of it is flattened into the page content, so it looks the same in every viewer but is no longer editable as separate objects.</p>
<p><strong>Whiteout</strong> paints a white box. It hides what is under it on screen and in print, but the original text is still in the file and can be selected or copied. Use PDF Redact to remove text for good.</p>
<p>Form fields are filled through the PDF's own form, so they stay fillable unless you flatten them or change the pages (pages are rebuilt then, and fields keep only their visible values). Characters the standard fonts cannot show (such as most non-Latin scripts and emoji) become "?". A password-protected PDF is opened with its password and saved without one. Nothing is uploaded.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { 'PDF file': 'sample.pdf' }, click: ['Text', 'Add to page', 'Apply changes'], expect: ['sample-edited.pdf', '1 edit on 1 page flattened'] };
