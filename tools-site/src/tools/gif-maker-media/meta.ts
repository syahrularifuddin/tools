import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'gif-maker-media',
  name: 'Slideshow GIF Maker',
  description: 'Make a looping slideshow GIF from photos or screenshots, for chats, docs and posts that do not play video.',
  category: 'video',
  keywords: ['gif', 'slideshow', 'photos', 'screenshots', 'animation', 'loop'],
  aliases: ['photo to gif', 'slideshow gif', 'gif slideshow'],
  icon: 'clapperboard',
  engine: 'gif-maker',
  props: { media: true },
  related: ['gif-maker', 'gif-frames'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Each photo becomes one slide, sized to the first photo and shown for the delay you choose (1.5 s by default; GIF rounds to 10 ms). "Fill and crop" keeps slides edge to edge; "Fit inside" adds the background colour around photos of other shapes.</p>
<p>GIF has at most 256 colours per frame, so photos are reduced with a quantiser; a shared palette makes a smaller file. Encoding runs in this tab; nothing is uploaded.</p>`;

export const e2e: ToolExtras['e2e'] = { upload: { Images: ['sample.png', 'sample.jpg'] }, expect: ['animation.gif', '2 frames', '3 s per play', 'kB'] };
