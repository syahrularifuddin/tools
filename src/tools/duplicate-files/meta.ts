import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'duplicate-files',
  name: 'Duplicate File Finder',
  description: 'Find exact duplicate files in a folder or selection, by size then SHA-256, and see the space wasted.',
  category: 'files',
  keywords: ['duplicate', 'duplicates', 'same files', 'dedupe', 'sha256', 'free space', 'identical files', 'clean up'],
  aliases: ['cari file duplikat', 'duplicate finder', 'find duplicate photos', 'remove duplicates'],
  icon: 'copy',
  related: ['file-compare', 'folder-inspector', 'file-hash'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Files can only be identical if they are the same size, so the files are grouped by size first, and only files that share a size with another are read. Those are hashed with SHA-256 (with the browser's Web Crypto for files up to 128 MB, and in 4 MB pieces above that), and files with the same hash are reported as one group. A SHA-256 match means the contents are the same; names and dates don't matter.</p>
<p>"Could be freed" is the size of every copy except one per group. A web page can't delete files on your disk, so use the list (or its CSV export) to tidy up. Folder picking needs a desktop browser; on phones, select the files instead. Nothing is uploaded.</p>`;

export const e2e: ToolExtras['e2e'] = {
  upload: { Files: ['sample.txt', 'sample.csv', 'sample.txt'] },
  expect: ['1 extra copy', '1 group', '220 B could be freed'],
};
