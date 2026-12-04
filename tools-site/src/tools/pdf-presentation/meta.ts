import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'pdf-presentation',
  name: 'PDF Presentation',
  description: 'Present a PDF as full-screen slides, with keyboard and click navigation. Works offline.',
  category: 'pdf',
  keywords: ['pdf', 'presentation', 'slides', 'slideshow', 'full screen', 'present', 'deck'],
  aliases: ['presentasi pdf', 'slide pdf', 'pdf slideshow'],
  icon: 'presentation',
  related: ['pdf-viewer', 'pdf-to-images'],
  engine: 'pdf-viewer',
  props: { present: true },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Each page of the PDF becomes a slide, scaled to fit the stage (or the whole screen in full-screen mode) without cropping. Pages are drawn by pdf.js in this tab at your screen's pixel density.</p>
<ul><li><strong>Next</strong>: <code>→</code>, <code>↓</code>, <code>Space</code>, <code>Enter</code>, <code>Page Down</code> or a click on the right side.</li><li><strong>Back</strong>: <code>←</code>, <code>↑</code>, <code>Page Up</code> or a click on the left third.</li><li><code>Home</code> and <code>End</code> jump to the first and last slide; <code>F</code> toggles full screen and <code>Esc</code> leaves it.</li></ul>
<p>Export your deck to PDF from your slide app first. Animations and transitions are not part of a PDF. Nothing is uploaded, so it also works without a connection once the page is loaded.</p>`;

export const e2e: ToolExtras['e2e'] = { upload: { 'Slides (PDF)': 'sample-2.pdf' }, click: ['Next slide'], expect: 'Slide 2 of 2' };
