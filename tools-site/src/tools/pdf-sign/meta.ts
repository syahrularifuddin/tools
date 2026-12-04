import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'pdf-sign',
  name: 'Sign PDF',
  description: 'Draw, type or upload your signature, place and resize it on any page, and save it into the PDF.',
  category: 'pdf',
  keywords: ['pdf', 'sign', 'signature', 'e-sign', 'esign', 'initials', 'handwritten', 'autograph'],
  aliases: ['tanda tangan pdf', 'ttd pdf', 'sign pdf online', 'pdf signer', 'signature pdf'],
  icon: 'signature',
  related: ['pdf-editor', 'pdf-studio', 'pdf-annotate', 'pdf-viewer'],
  engine: 'pdf-editor',
  props: { mode: 'sign' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Draw your signature with a mouse, pen or finger, type your name in a handwriting-style font, or upload a photo of it (a light paper background can be faded out). The signature is cropped to its ink and kept only in this tab's memory: it is never saved, so it is gone when you close or reload the page.</p>
<p>Place it with a click, then drag or use the arrow keys to move it and Alt + arrows to resize it (it keeps its shape). <strong>Apply changes</strong> embeds it as an image in the page content with pdf-lib. This is a visual signature, like signing a paper copy: it is not a certified digital signature and does not lock the document. Nothing is uploaded.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { 'PDF file': 'sample.pdf' }, fill: { 'Your name': 'Ada Lovelace' }, click: ['Place signature', 'Apply changes'], expect: ['sample-signed.pdf', '1 item on 1 page flattened'] };
