import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'gif-maker',
  name: 'GIF Maker',
  description: 'Turn images into an animated GIF: order frames, set the delay, looping, size and colours.',
  category: 'images',
  keywords: ['gif', 'animated', 'animation', 'frames', 'images to gif', 'loop'],
  aliases: ['buat gif', 'animated gif maker', 'png to gif'],
  icon: 'images',
  related: ['gif-frames', 'gif-maker-media'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Every image is drawn onto a frame the size of the first one (fit inside with a background colour, fill and crop, or stretch), reduced to at most 256 colours, and written as one GIF frame. GIF stores delays in hundredths of a second, so the delay is rounded to the nearest 10 ms.</p>
<p>Looping is stored in the <code>NETSCAPE2.0</code> extension: "Loop forever" writes a count of 0, "Play N times" writes N − 1 extra plays, and "Play once" leaves the extension out. A shared palette is computed from a sample of all frames and written once; per-frame palettes fit each frame better but make a larger file.</p>
<p>Encoding runs in a background worker in this tab. Nothing is uploaded.</p>`;

export const e2e: ToolExtras['e2e'] = { upload: { Images: ['sample.png', 'sample.jpg'] }, expect: ['animation.gif', '2 frames', '480 × 320 px', 'kB'] };
