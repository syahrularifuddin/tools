import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'pdf-version',
  name: 'PDF Version Checker',
  description: 'Find which PDF version a file uses, any PDF/A or PDF/X claim, and whether it is linearized or encrypted.',
  category: 'pdf',
  keywords: ['pdf', 'version', 'pdf/a', 'pdf/x', 'linearized', 'header', 'format'],
  aliases: ['versi pdf', 'cek versi pdf', 'pdf version'],
  icon: 'file-badge',
  related: ['pdf-structure', 'pdf-page-counter', 'pdf-page-dimensions', 'pdf-fonts'],
  engine: 'pdf-structure',
  props: { focus: 'version' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The version comes from the <code>%PDF-x.y</code> line at the start of the file. A newer <code>/Version</code> in the document catalog overrides it (ISO 32000-1, section 7.2.2).</p><p>PDF/A, PDF/X and PDF/UA are read from the XMP metadata (<code>pdfaid:part</code>, <code>pdfxid:GTS_PDFXVersion</code>, <code>pdfuaid:part</code>). These are claims written by the producing software, not a validation.</p><p>Also shown: linearization (fast web view), encryption, object streams and cross-reference streams (PDF 1.5 and later).</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { 'PDF file': 'sample.pdf' }, expect: ['PDF 1.7', '%PDF-1.7', 'Object streams'] };
