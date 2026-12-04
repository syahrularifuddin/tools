import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'file-size-analyzer',
  name: 'File Size Analyzer',
  description: 'Select files and see their total size, the split by extension and type, and which ones are biggest.',
  category: 'files',
  keywords: ['file size', 'total size', 'extension', 'largest files', 'storage', 'treemap', 'how big'],
  aliases: ['ukuran file', 'file size checker', 'size calculator', 'storage analyzer'],
  icon: 'chart-pie',
  engine: 'folder-inspector',
  props: { files: true },
  related: ['folder-inspector', 'duplicate-files', 'zip-create'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Only each file's name and size are read, never its contents. Sizes are summed per extension, per type (images, video, audio, documents, spreadsheets, archives, code, fonts, other) or per subfolder when you add a folder, and each group's share of the total is shown in a table and a squarified treemap whose tile areas match the sizes.</p>
<p>The 20 largest files are listed with their share. Sizes use decimal units (1 kB = 1000 bytes); exact byte counts are in the CSV exports. Nothing is uploaded.</p>`;

export const e2e: ToolExtras['e2e'] = {
  upload: { Files: ['sample.png', 'sample.jpg', 'sample.txt'] },
  expect: ['8.70 kB', '.png', '74.7%'],
};
