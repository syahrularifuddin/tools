import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'file-inspector',
  name: 'File Inspector',
  description: 'See what a file really is: type from its signature, size, date, SHA-256 and its first bytes in hex.',
  category: 'files',
  keywords: ['file', 'inspect', 'magic bytes', 'signature', 'mime', 'type', 'hex', 'metadata', 'checksum', 'extension'],
  aliases: ['file info', 'cek jenis file', 'file properties', 'what is this file'],
  icon: 'file-search',
  related: ['file-type-detector', 'hex-viewer', 'file-hash'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Most file formats start with a fixed signature, sometimes called magic bytes: PNG files begin with <code>89 50 4E 47</code>, PDFs with <code>%PDF-</code>, ZIP archives with <code>PK</code>. The inspector reads the first 4 KB and compares them with the signatures of over 50 formats. Containers are looked at more closely: a ZIP that holds <code>word/</code> is a DOCX, a RIFF file says WAVE or WEBP, and MP4-family files name their brand after <code>ftyp</code>. If nothing matches and the bytes are valid UTF-8, the file is reported as text (with JSON, XML, SVG and HTML recognised).</p>
<p>The extension check warns when the name doesn't fit the content, which is how renamed or disguised files are spotted. Browsers only expose the last-modified date; creation dates and permissions are not available to web pages. SHA-1 and SHA-256 are computed locally, in pieces for big files. Nothing is uploaded.</p>`;

export const e2e: ToolExtras['e2e'] = {
  upload: { File: 'sample.png' },
  expect: ['PNG image', 'image/png', '89 50 4e 47'],
};
