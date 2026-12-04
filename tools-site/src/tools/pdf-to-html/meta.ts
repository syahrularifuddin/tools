import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'pdf-to-html',
  name: 'PDF to HTML',
  description: 'Turn the text of a PDF into clean, semantic HTML with headings, paragraphs and a section per page.',
  category: 'pdf',
  keywords: ['pdf', 'html', 'convert', 'web page', 'semantic', 'headings', 'export'],
  aliases: ['pdf ke html', 'konversi pdf ke html', 'pdf to web page'],
  icon: 'file-code',
  engine: 'pdf-to-text',
  props: { output: 'html' },
  related: ['pdf-to-text', 'html-to-pdf', 'markdown-to-html'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>PDF.js reads the text layer in this tab and the tool rebuilds lines and paragraphs from the position and size of each piece of text. The font size used by most of the text is taken as the body size; short blocks set clearly larger become headings (<code>h1</code> at 1.6× the body size or more, <code>h2</code> from 1.3×, <code>h3</code> from 1.12×). Each page becomes a <code>&lt;section&gt;</code>, with a rule between pages.</p>
<p>The HTML holds only text, headings and paragraphs: no styles, images or links. It is cleaned with DOMPurify before it is shown or saved, and the download is a small standalone <code>.html</code> file. Scanned PDFs have no text layer, so there is nothing to convert.</p>`;

export const e2e: ToolExtras['e2e'] = { upload: { 'PDF file': 'sample.pdf' }, expect: ['Sample A: page 3', 'Invoice number INV-0042', 'characters of HTML'] };
