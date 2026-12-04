import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'video-to-gif',
  name: 'Video to GIF',
  description: 'Turn a short part of a video into an animated GIF, with your choice of size and frame rate.',
  category: 'video',
  keywords: ['gif', 'video', 'animated', 'convert', 'mp4 to gif', 'webm to gif', 'clip', 'meme', 'reaction'],
  aliases: ['video ke gif', 'buat gif dari video', 'mp4 to gif', 'gif maker from video'],
  icon: 'film',
  related: ['video-trim', 'video-frames', 'gif-frames', 'video-speed'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The browser seeks to each frame time, draws the picture at the chosen width, picks the best 256 (or fewer) colours for that frame and writes it into the GIF with the open-source <code>gifenc</code> encoder. All of it happens in this tab; nothing is uploaded.</p>
<p>GIF frame delays are whole hundredths of a second, so frames are taken at the rate the GIF will really play: 15 fps becomes 7 cs per frame (14.3 fps). Limits: 20 seconds, 25 fps, 800 px wide and 300 frames, because GIFs have no real compression for video and grow very large.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { Video: 'sample.webm' }, click: ['Make GIF'], expect: ['sample.gif', 'kB', '20 frames'] };
