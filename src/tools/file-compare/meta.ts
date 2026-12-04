import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'file-compare',
  name: 'File Compare',
  description: 'Check whether two files are byte-for-byte identical, where they first differ, and their SHA-256.',
  category: 'files',
  keywords: ['compare files', 'binary diff', 'identical', 'byte', 'checksum', 'sha256', 'same file', 'cmp'],
  aliases: ['bandingkan file', 'file diff', 'are these files the same', 'binary compare'],
  icon: 'file-diff',
  related: ['duplicate-files', 'hex-viewer', 'file-hash', 'diff-checker'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Both files are read side by side in 4 MB slices and compared byte by byte, so even very large files never sit in memory at once. The result is the offset of the first byte that differs (counted from 0, also in hex), how many bytes differ over the common length, and the bytes around that point from both files. If one file is the start of the other, the first difference is where the shorter one ends.</p>
<p>SHA-256 checksums of both files are shown as well, so you can compare them with a published checksum. Two files with the same SHA-256 are, for every practical purpose, identical. For text files, the Diff Checker shows changes line by line instead.</p>`;

export const e2e: ToolExtras['e2e'] = {
  upload: { 'First file': 'sample.txt', 'Second file': 'sample.csv' },
  expect: ['Different', 'First difference at byte 0 (0x0)', '93 bytes apart'],
};
