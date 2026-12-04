import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'zip-tool',
  name: 'ZIP Extractor',
  description: 'Open a ZIP archive, see its folder tree and sizes, preview files and save the ones you pick.',
  category: 'files',
  keywords: ['zip', 'unzip', 'extract', 'archive', 'decompress', 'open zip', 'unpack'],
  aliases: ['unzip online', 'buka zip', 'ekstrak zip', 'zip opener'],
  icon: 'package-open',
  related: ['zip-browser', 'zip-create', 'file-inspector'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The archive is read in a background worker. Its table of contents (the central directory at the end of the file) gives every name, packed size and unpacked size without unpacking anything, so even big archives list instantly. Files are only inflated when you preview or save them.</p>
<p>Safety: at most 256 MB is unpacked at once, judged by the sizes the archive declares, and the unpacker never writes past a declared size, so a "zip bomb" can't fill your memory. Names that try to escape the destination folder (<code>../</code>, <code>/etc/…</code>, <code>C:\\…</code>) are flagged as unsafe paths, and saved files always use the plain file name. Several files are saved together as one ZIP. Encrypted entries and methods other than Deflate (such as LZMA) are not supported.</p>`;

export const e2e: ToolExtras['e2e'] = {
  upload: { 'ZIP file': 'sample.zip' },
  click: ['Preview hello.txt'],
  expect: ['2 files', 'numbers.csv', 'Hello from a zip file.'],
};
