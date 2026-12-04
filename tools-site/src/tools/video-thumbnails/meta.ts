import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'video-thumbnails',
  name: 'Video Contact Sheet',
  description: 'Turn a video into one image of evenly spaced thumbnails with timestamps.',
  category: 'video',
  keywords: ['contact sheet', 'thumbnails', 'video', 'grid', 'storyboard', 'preview', 'mosaic', 'timestamps'],
  aliases: ['video thumbnail grid', 'thumbnail sheet', 'video storyboard', 'kumpulan thumbnail video'],
  icon: 'layout-grid',
  engine: 'video-frames',
  props: { mode: 'grid' },
  related: ['video-frames', 'video-inspector', 'video-to-gif'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The video is cut into as many equal slices as you want thumbnails, and the middle frame of each slice is drawn into a grid. The sheet is <code>columns × width + gaps</code> wide, and each thumbnail’s height follows the video’s aspect ratio. Timestamps sit in the corner of each thumbnail; the header shows the file name, length, resolution and size.</p>
<p>The image is drawn on a canvas in this tab and saved as JPEG or PNG. Very large sheets are refused because browsers can’t make canvases beyond about 16,000 pixels a side. Nothing is uploaded.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { Video: 'sample.webm' }, click: ['Make contact sheet'], expect: ['sample-contact-sheet.jpg', 'kB'] };
