import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'html-to-pdf',
  name: 'HTML to PDF',
  description: 'Turn HTML into a paginated PDF with real, selectable text, laid out in your browser.',
  category: 'pdf',
  keywords: ['html', 'pdf', 'convert', 'web page', 'export', 'document'],
  aliases: ['html ke pdf', 'convert html to pdf', 'save html as pdf'],
  icon: 'file-code',
  related: ['markdown-to-pdf', 'docx-to-pdf', 'pdf-viewer', 'html-formatter'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The HTML is cleaned with <code>DOMPurify</code> (scripts, styles, forms, embeds and remote images are removed) and read into a simple outline of headings, paragraphs, lists, quotes, code blocks, rules and table rows. This tool then lays that outline out itself with <code>pdf-lib</code>: words are measured with the font, wrapped to the page width, and moved to a new page when the page is full. A heading is never left alone at the bottom of a page.</p>
<ul><li>The text in the PDF is real text: you can select, search and copy it.</li><li>Fonts are the standard PDF fonts (Helvetica or Times, Courier for code), so the file stays small. They cover Western European characters; anything else is shown as "?" and counted.</li><li>CSS, colours and images are not carried over: this makes a clean text document, not a screenshot of a web page.</li></ul>
<p>Nothing is uploaded and the browser's print dialog is not used.</p>`;

export const e2e: ToolExtras['e2e'] = { upload: { 'HTML file': 'sample.html' }, expect: ['sample.pdf', '1 page', 'Hello'] };
