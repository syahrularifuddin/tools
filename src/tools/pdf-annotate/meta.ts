import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'pdf-annotate',
  name: 'Annotate PDF',
  description: 'Highlight, underline and strike through text in a PDF, draw freehand and add sticky notes.',
  category: 'pdf',
  keywords: ['pdf', 'annotate', 'highlight', 'underline', 'strikethrough', 'draw', 'notes', 'markup', 'comment'],
  aliases: ['anotasi pdf', 'stabilo pdf', 'markup pdf', 'highlight pdf', 'pdf annotator'],
  icon: 'highlighter',
  related: ['pdf-editor', 'pdf-studio', 'pdf-sign', 'pdf-viewer'],
  engine: 'pdf-editor',
  props: { mode: 'annotate' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Drag over a line of text to highlight, underline or strike it through, draw freely with the pen, or click to drop a note. Each mark can be selected, moved, resized, recoloured or removed, and every step can be undone.</p>
<p><strong>Apply changes</strong> draws the marks into the pages with pdf-lib: highlights use a transparent "multiply" colour so the text stays readable, notes become a yellow box with their text in Helvetica. They are flattened, so they show the same in every viewer and print, but are not separate comment objects any more. Nothing is uploaded.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { 'PDF file': 'sample.pdf' }, click: ['Highlight', 'Add to page', 'Apply changes'], expect: ['sample-annotated.pdf', '1 annotation on 1 page flattened'] };
