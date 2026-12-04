import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'hex-viewer',
  name: 'Hex Viewer',
  description: 'Browse any file as hex and ASCII, jump to an offset and read bytes as integers or floats.',
  category: 'files',
  keywords: ['hex', 'hexdump', 'binary', 'bytes', 'offset', 'endian', 'int32', 'float', 'xxd', 'hex editor'],
  aliases: ['hex dump', 'binary viewer', 'lihat hex file', 'byte viewer'],
  icon: 'binary',
  related: ['file-inspector', 'file-compare', 'hex-encoder'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Each row shows 16 bytes: the offset in hex, the bytes in hex, and the same bytes as ASCII (dots for anything that isn't a printable character). Only the rows on screen are read from the file with <code>Blob.slice</code>, 64 KB at a time, so a 50 MB or 5 GB file scrolls just as smoothly as a small one.</p>
<p>Select a byte with a click or the arrow keys (Page Up/Down jump a screen, Home/End go to the row start/end, Ctrl+Home/End to the file start/end). The table reads the bytes from there as signed and unsigned 8, 16, 32 and 64-bit integers and as 32 and 64-bit IEEE 754 floats, in little endian (Intel, ARM, most file formats) and big endian (network order, Java, PNG). Offsets accept decimal (<code>496</code>) or hex (<code>0x1F0</code>).</p>`;

export const e2e: ToolExtras['e2e'] = {
  upload: { File: 'sample.txt' },
  fill: { 'Go to offset': '0x10' },
  expect: ['00000010', '544763750', '1718581280'],
};
