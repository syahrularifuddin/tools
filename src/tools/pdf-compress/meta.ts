import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'pdf-compress',
  name: 'PDF Compressor',
  description: 'Make a PDF smaller by re-saving it cleanly, or by rasterising scanned pages to JPEG. Nothing is uploaded.',
  category: 'pdf',
  keywords: ['pdf', 'compress', 'reduce', 'shrink', 'size', 'smaller', 'optimize', 'optimise'],
  aliases: ['kompres pdf', 'perkecil pdf', 'pdf compressor', 'reduce pdf size'],
  icon: 'shrink',
  related: ['pdf-size-analyzer', 'pdf-to-images', 'pdf-redact', 'image-compress'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p><strong>Re-save</strong> (lossless): the PDF is parsed with pdf-lib in this tab, objects that nothing refers to are dropped, streams stored without compression are packed with Deflate, and the file is written again with compressed object streams. Text, fonts, links and forms are unchanged. Files that are already optimised may not shrink.</p>
<p><strong>Rasterise pages</strong> (lossy): every page is drawn by pdf.js at the chosen DPI and stored as a JPEG image in a new PDF of the same page sizes. This helps most with scans and image-heavy files. Text becomes part of the picture: it can no longer be selected, searched or read by screen readers, and links, bookmarks and form fields are lost.</p>
<p>Savings are shown as <code>(original − new) ÷ original</code>. A password-protected PDF is opened with its password and saved without one.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { 'PDF file': 'sample.pdf' }, click: ['Compress'], expect: ['sample-compressed.pdf', 'original 3.28 kB'] };
