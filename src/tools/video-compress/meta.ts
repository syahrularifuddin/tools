import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'video-compress',
  name: 'Video Compressor',
  description: 'Make a video file smaller by lowering its bitrate and, if you like, its resolution.',
  category: 'video',
  keywords: ['compress', 'video', 'smaller', 'reduce size', 'bitrate', 'shrink', 'webm', 'whatsapp', 'email'],
  aliases: ['kompres video', 'perkecil ukuran video', 'video size reducer', 'shrink video'],
  icon: 'file-video',
  related: ['video-resize', 'video-converter', 'video-trim', 'video-inspector'],
  engine: 'video-converter',
  props: { focus: 'compress' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The file size is roughly <code>(video bitrate + audio bitrate) × seconds ÷ 8</code>. The quality presets choose the video bitrate from the picture size (0.1, 0.05 or 0.025 bits per pixel per frame at 30 fps); “Bitrate” lets you set it in kbit/s. Lowering the resolution as well (720p or 480p) keeps small files looking sharper than a very low bitrate at full size.</p>
<p>The browser plays the video into a canvas and records it again with its own encoder (WebM, or MP4 where supported), so it takes as long as the video runs. The estimate shown is a target; the encoder can land above or below it. Nothing is uploaded.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { Video: 'sample.webm' }, click: ['Compress video'], expect: ['sample-compressed.webm', 'kB'] };
