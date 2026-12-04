import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'video-inspector',
  name: 'Video Inspector',
  description: 'See a video’s length, resolution, frame rate, bitrate and codecs without uploading it.',
  category: 'video',
  keywords: ['video', 'info', 'metadata', 'codec', 'resolution', 'frame rate', 'fps', 'bitrate', 'duration', 'webm', 'mp4'],
  aliases: ['video info', 'mediainfo', 'cek info video', 'video metadata viewer'],
  icon: 'file-search',
  related: ['video-frames', 'video-converter', 'video-compress', 'file-inspector'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The file is opened from memory by your browser’s own video player, which reports the duration and the picture size. The codecs, track list and (where the file stores it) the frame rate are read straight from the container: the <code>Tracks</code> element of WebM/Matroska files, or the <code>moov</code> box of MP4 and MOV files.</p>
<p>When the file doesn’t store a frame rate (recordings made in a browser usually don’t), up to one second is played silently and the rate is estimated from the median gap between frames. Variable-frame-rate videos give an approximate figure.</p>
<p>The overall bitrate is <code>file size × 8 ÷ duration</code>, so it includes audio and container overhead. Nothing is uploaded.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { Video: 'sample.webm' }, expect: ['160 × 120', 'VP8', 'Opus', '4:3'] };
