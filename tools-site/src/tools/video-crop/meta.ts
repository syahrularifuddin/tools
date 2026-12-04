import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'video-crop',
  name: 'Video Cropper',
  description: 'Crop a video to 1:1, 9:16, 16:9, 4:5 or a custom area, right in your browser.',
  category: 'video',
  keywords: ['crop', 'video', 'square', 'vertical', 'portrait', 'aspect ratio', '9:16', '1:1', 'reels'],
  aliases: ['crop video', 'potong frame video', 'video square', 'vertical video'],
  icon: 'crop',
  related: ['video-resize', 'video-rotate', 'video-converter', 'aspect-ratio'],
  engine: 'video-converter',
  props: { focus: 'crop' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>A ratio crop keeps the largest centred area with that shape: for a 1920 × 1080 video, 1:1 keeps the middle 1080 × 1080 and 9:16 the middle 608 × 1080. A custom crop takes the left and top offset and the size in pixels of the original frame.</p>
<p>The video is played into a canvas that shows only that area and recorded again as WebM (or MP4 where supported), so it takes as long as the video runs. Sizes are rounded to even numbers, which video encoders need. Nothing is uploaded.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { Video: 'sample.webm' }, click: ['Crop video'], expect: ['sample-cropped.webm', '120 × 120', 'kB'] };
