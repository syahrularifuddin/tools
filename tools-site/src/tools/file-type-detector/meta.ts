import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'file-type-detector',
  name: 'File Type Detector',
  description: 'Find the real type of files from their signatures and spot extensions that lie.',
  category: 'files',
  keywords: ['file type', 'magic bytes', 'mime type', 'signature', 'extension', 'detect', 'identify', 'unknown file'],
  aliases: ['what file is this', 'deteksi tipe file', 'file identifier', 'mime checker'],
  icon: 'file-question-mark',
  engine: 'file-inspector',
  props: { batch: true },
  related: ['file-inspector', 'hex-viewer'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Each file's first 4 KB are compared with the signatures (magic bytes) of over 50 formats, such as <code>89 50 4E 47</code> for PNG, <code>%PDF-</code> for PDF and <code>PK</code> for ZIP-based formats. ZIP, RIFF and MP4 containers are looked into to tell DOCX from XLSX, WAV from WebP, and MOV from MP4. Files that match nothing but decode as UTF-8 are reported as text.</p>
<p>The Extension column says whether the file's name fits its content. Export the table as CSV. Files are read in this tab and never uploaded.</p>`;

export const e2e: ToolExtras['e2e'] = {
  upload: { Files: ['sample.png', 'sample.pdf', 'sample.docx'] },
  expect: ['PNG image', 'PDF document', 'Word document (DOCX)', 'Matches'],
};
