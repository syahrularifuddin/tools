import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'folder-inspector',
  name: 'Folder Inspector',
  description: 'Pick a folder and see what fills it: sizes by subfolder, type and extension, a treemap and the largest files.',
  category: 'files',
  keywords: ['folder', 'directory', 'disk usage', 'treemap', 'size', 'largest files', 'storage', 'du'],
  aliases: ['folder size', 'ukuran folder', 'disk space analyzer', 'directory size'],
  icon: 'folder-tree',
  related: ['file-size-analyzer', 'duplicate-files', 'zip-create'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The browser's folder picker lists every file inside the chosen folder, with its path and size; the files themselves are never opened. Sizes are added up per first-level subfolder, per type (images, video, audio, documents, spreadsheets, archives, code, fonts, other, judged by extension) or per extension.</p>
<p>The treemap draws each group as a rectangle whose area is its share of the total, laid out with the squarified algorithm (Bruls, Huizing and van Wijk) so the tiles stay close to square. The twelve biggest groups are drawn; the rest are combined. Sizes use decimal units (1 kB = 1000 bytes), like macOS and phones. Folder picking needs a desktop browser; elsewhere, select the files instead.</p>`;

export const e2e: ToolExtras['e2e'] = {
  upload: { Files: ['sample.txt', 'sample.csv', 'sample.png'] },
  expect: ['6.84 kB', '6,843 bytes', '(top level)', 'sample.png'],
};
