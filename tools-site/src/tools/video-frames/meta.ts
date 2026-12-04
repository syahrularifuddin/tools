import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'video-frames',
  name: 'Video Frame Extractor',
  description: 'Save still frames from a video as PNG or JPEG: evenly spaced, every N seconds or at set times.',
  category: 'video',
  keywords: ['video', 'frames', 'extract', 'screenshot', 'still', 'png', 'jpeg', 'capture', 'snapshot', 'zip'],
  aliases: ['ambil frame video', 'screenshot video', 'video to images', 'video to png', 'video to jpg'],
  icon: 'images',
  related: ['video-thumbnails', 'video-to-gif', 'video-inspector', 'gif-frames'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The browser seeks to each time, waits until that frame is decoded and draws it onto a canvas at the video’s full size, which is then saved as PNG (lossless) or JPEG. Several frames download together as a ZIP.</p>
<ul><li><strong>Evenly spaced</strong>: the video is cut into <em>n</em> equal slices and the middle frame of each is taken, so a fade-in from black or the last frame isn’t picked by accident.</li><li><strong>Every N seconds</strong>: at 0, N, 2N… up to the end (200 frames at most).</li><li><strong>At times</strong>: the times you type, as seconds or m:ss.</li></ul>
<p>Nothing is uploaded.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { Video: 'sample.webm' }, fill: { 'Number of frames': '4' }, click: ['Grab frames'], expect: ['4 frames', '0:00.25'] };
