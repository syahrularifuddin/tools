import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'gif-frames',
  name: 'GIF Frame Extractor',
  description: 'Split an animated GIF into PNG frames with delays and loop info. Download one frame or all as a ZIP.',
  category: 'images',
  keywords: ['gif', 'frames', 'split', 'extract', 'animation', 'png', 'zip'],
  aliases: ['gif splitter', 'pecah gif', 'gif to png frames'],
  icon: 'film',
  related: ['gif-maker', 'remove-background'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The GIF is decoded by code in this page: the header and colour tables are read, each image block is LZW-decompressed (and de-interlaced if needed), and frames are drawn onto a full-size canvas following each frame's disposal method (keep, clear to transparent, or restore the previous picture). Each PNG is that canvas after the frame is drawn, so it looks the way the frame does while playing.</p>
<p>Delays are shown as stored in the file. Browsers play delays of 0 or 10 ms at 100 ms, and the total duration uses that rule. The loop count comes from the <code>NETSCAPE2.0</code> extension.</p>`;

export const e2e: ToolExtras['e2e'] = { upload: { GIF: 'sample.gif' }, expect: ['3 frames', '48 × 32 px', '200 ms'] };
