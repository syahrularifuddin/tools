import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'pdf-redact',
  name: 'PDF Redact',
  description: 'Black out text and images in a PDF for good: redacted pages are rebuilt as images, so nothing hides underneath.',
  category: 'pdf',
  keywords: ['pdf', 'redact', 'redaction', 'black out', 'hide', 'censor', 'privacy', 'remove text', 'sensitive'],
  aliases: ['sensor pdf', 'hitamkan pdf', 'pdf redaction', 'blackout pdf'],
  icon: 'eraser',
  related: ['image-redact', 'text-redactor', 'pdf-remove-metadata', 'pdf-compress'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Drawing a black rectangle over a PDF usually only covers the text: it can still be selected, copied or extracted. This tool removes it instead. Every page that has a box is drawn by pdf.js at the resolution you choose, the boxes are painted onto that picture, and the page is replaced by the picture in a new PDF built with pdf-lib. Nothing of the original page content is kept, so the hidden text is gone.</p>
<p>Pages without boxes are copied unchanged and keep their text. Redacted pages lose selectable and searchable text. Document details such as title and author are not copied. Positions are in PDF points (1/72 inch) from the top-left corner of the page as shown. Everything runs in this tab; nothing is uploaded.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { 'PDF file': 'sample.pdf' }, click: ['Add box', 'Apply redactions'], expect: ['sample-redacted.pdf', '1 page rasterised, 2 copied unchanged'] };
