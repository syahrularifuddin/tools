import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'batch-rename',
  name: 'Batch Rename Files',
  description: 'Rename many files at once with a pattern, numbering, dates, find and replace and case changes.',
  category: 'files',
  keywords: ['rename', 'batch', 'bulk rename', 'file names', 'numbering', 'pattern', 'regex', 'sequence'],
  aliases: ['ganti nama file massal', 'bulk file renamer', 'mass rename', 'rename photos'],
  icon: 'file-pen-line',
  related: ['zip-create', 'slug-generator', 'find-replace'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>For each file, the find and replace runs on the name without its extension (plain text, or a JavaScript regular expression with <code>$1</code> for groups). Then the pattern is filled in: <code>{name}</code> is the (replaced) name, <code>{ext}</code> the extension, <code>{n}</code> a running number from "Start at" padded to "Digits", <code>{date}</code> and <code>{time}</code> the file's last-modified date and time in your time zone (<code>2024-07-14</code>, <code>09-30-00</code>), and <code>{size}</code> its size in bytes. Finally the case change is applied.</p>
<p>Characters that Windows or macOS reject (<code>/ \\ : * ? " &lt; &gt; |</code>) become <code>_</code>. Names that clash are flagged and numbered in the ZIP. A web page can't rename files on your disk, so you download renamed copies: one file as itself, several as a ZIP. Nothing is uploaded.</p>`;

export const e2e: ToolExtras['e2e'] = {
  upload: { Files: ['sample.txt', 'sample.csv'] },
  fill: { Pattern: 'doc_{n}.{ext}', Digits: '3' },
  expect: ['doc_001.txt', 'doc_002.csv', '2 files'],
};
