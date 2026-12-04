import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'zip-create',
  name: 'Create ZIP',
  description: 'Pack files or a whole folder into a ZIP archive, with the compression level you choose.',
  category: 'files',
  keywords: ['zip', 'compress', 'archive', 'pack', 'folder to zip', 'make zip', 'deflate'],
  aliases: ['buat zip', 'kompres file', 'zip files', 'zip maker', 'compress folder'],
  icon: 'file-archive',
  related: ['zip-tool', 'zip-browser', 'batch-rename'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The files are packed in a background worker with Deflate, the standard ZIP compression that every operating system can open. "Fastest" (level 1) to "Smallest" (level 9) trade speed for size; "None" stores the files as they are, which is best for photos, videos and other already-compressed files. Each file keeps its modified date.</p>
<p>Folders picked with "Add a folder" keep their structure inside the archive. Paths are cleaned (no leading slashes, drive letters or <code>..</code>), and duplicate names get a number, such as <code>photo (2).jpg</code>. Everything is held in memory, so up to 1 GB can be packed at once. Nothing is uploaded.</p>`;

export const e2e: ToolExtras['e2e'] = {
  upload: { Files: ['sample.txt', 'sample.csv'] },
  fill: { 'Archive name': 'my-files' },
  expect: ['my-files.zip', '490 B', '2 files, 347 B'],
};
