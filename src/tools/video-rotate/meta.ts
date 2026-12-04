import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'video-rotate',
  name: 'Rotate Video',
  description: 'Turn a sideways video upright by 90° or 180°, or mirror it, in your browser.',
  category: 'video',
  keywords: ['rotate', 'video', 'flip', 'mirror', 'sideways', 'upside down', '90', '180', 'orientation'],
  aliases: ['putar video', 'rotate video', 'flip video', 'mirror video'],
  icon: 'rotate-cw',
  related: ['video-crop', 'video-converter', 'video-resize', 'image-rotate'],
  engine: 'video-converter',
  props: { focus: 'rotate' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Each frame is drawn onto a canvas turned clockwise by the angle you pick; a quarter turn swaps width and height (1920 × 1080 becomes 1080 × 1920). Mirror flips the result left to right (handy for selfie videos); flip turns it upside down.</p>
<p>The picture is really rotated and recorded again as WebM (or MP4 where supported), not just tagged with a rotation flag that some players ignore. It takes as long as the video runs, and the sound is kept. Nothing is uploaded.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { Video: 'sample.webm' }, click: ['Rotate video'], expect: ['sample-rotated.webm', '120 × 160', 'kB'] };
