import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'video-resize',
  name: 'Video Resizer',
  description: 'Scale a video down to 1080p, 720p, 480p or a custom width, keeping its aspect ratio.',
  category: 'video',
  keywords: ['resize', 'scale', 'video', 'resolution', '720p', '1080p', '480p', 'downscale', 'smaller'],
  aliases: ['ubah ukuran video', 'perkecil resolusi video', 'video resolution changer', 'downscale video'],
  icon: 'scaling',
  related: ['video-compress', 'video-crop', 'video-converter', 'video-inspector'],
  engine: 'video-converter',
  props: { focus: 'resize' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>“720p” sets the <strong>shorter</strong> side to 720 pixels, so a landscape 1920 × 1080 video becomes 1280 × 720 and a portrait 1080 × 1920 one becomes 720 × 1280. A custom width sets the width and the height follows the aspect ratio. Videos are never enlarged, and sizes are rounded to even numbers.</p>
<p>The browser plays the video into a canvas of the new size and records it again as WebM (or MP4 where supported); it takes as long as the video runs. A smaller picture also gets a lower bitrate, so the file shrinks too. Nothing is uploaded.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { Video: 'sample.webm' }, fill: { Size: 'custom', Width: '80' }, click: ['Resize video'], expect: ['sample-resized.webm', '80 × 60', 'kB'] };
