import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'zip-browser',
  name: 'ZIP Browser',
  description: 'Look inside a ZIP without unpacking it: browse folders and preview text and images.',
  category: 'files',
  keywords: ['zip', 'browse', 'preview', 'archive', 'viewer', 'look inside zip', 'list zip'],
  aliases: ['zip viewer', 'lihat isi zip', 'archive viewer'],
  icon: 'folder-archive',
  engine: 'zip-tool',
  props: { browse: true },
  related: ['zip-tool', 'zip-create'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The archive's table of contents lists every file and folder with its size without unpacking anything. Click a file to preview it: text and code show as text (the first 200 KB), images as a picture. Only that one file is unpacked, in a background worker, and previews are limited to 32 MB.</p>
<p>Names that would escape the destination folder are flagged as unsafe paths, and anything you save uses the plain file name. The archive never leaves your device.</p>`;

export const e2e: ToolExtras['e2e'] = {
  upload: { 'ZIP file': 'sample.zip' },
  expect: ['data/', 'Hello from a zip file.'],
};
