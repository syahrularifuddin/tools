import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'pdf-viewer',
  name: 'PDF Viewer',
  description: 'Read a PDF in your browser with zoom, page thumbnails, text search and keyboard shortcuts.',
  category: 'pdf',
  keywords: ['pdf', 'viewer', 'reader', 'open', 'zoom', 'search', 'thumbnails', 'read'],
  aliases: ['baca pdf', 'buka pdf', 'pdf reader', 'lihat pdf'],
  icon: 'book-open',
  related: ['pdf-presentation', 'pdf-to-text', 'pdf-screenshot', 'pdf-compare'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The PDF is opened by pdf.js, Mozilla's PDF renderer, running inside this tab. Only the page you are looking at is drawn, sharp for your screen's pixel density; thumbnails are drawn small as they scroll into view.</p>
<p>Search reads the text layer of every page the first time you type, then highlights each match on the page. Scanned pages without a text layer have nothing to find.</p>
<p>100 % shows a page at its printed size on a standard screen (96 pixels per inch). Fit width and Fit page follow the window as it resizes.</p>
<p>Protected PDFs ask for their password; it is used only to open the file here. Nothing is uploaded or stored.</p>`;

export const e2e: ToolExtras['e2e'] = {
  upload: { 'PDF file': 'sample.pdf' },
  fill: { 'Search text': 'invoice' },
  expect: ['of 3', 'Match 1 of 3'],
};
