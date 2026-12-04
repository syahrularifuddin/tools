import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'video-converter',
  name: 'Video Converter',
  description: 'Re-encode a video to WebM (or MP4 where your browser can) with trim, crop, rotate, resize and speed.',
  category: 'video',
  keywords: ['video', 'convert', 'converter', 'webm', 'mp4', 'vp9', 'vp8', 'h264', 'mov', 'mkv', 're-encode'],
  aliases: ['konversi video', 'ubah format video', 'mov to webm', 'mp4 to webm', 'video format converter'],
  icon: 'clapperboard',
  related: ['video-compress', 'video-trim', 'video-resize', 'video-inspector'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Your browser plays the video into a hidden canvas, frame by frame, applying the trim, crop, rotation and size you chose. Its sound is taken through Web Audio (it is never played out loud), and both are recorded again with the browser’s built-in <code>MediaRecorder</code>. Nothing is uploaded.</p>
<p>Because the video is really played, re-encoding takes as long as the result runs (half as long at 2× speed), and the limit is 30 minutes of output. Keep the tab in front while it works: browsers slow down hidden tabs.</p>
<ul><li><strong>WebM (VP9 or VP8 with Opus audio)</strong> is recorded by every modern browser.</li><li><strong>MP4 (H.264)</strong> is offered only when your browser can record it (current Chrome and Edge, Safari).</li></ul>
<p>The quality setting picks a video bitrate from the picture size: roughly <code>bits per pixel × width × height × 30</code>, with 0.1, 0.05 and 0.025 bits per pixel for High, Medium and Small file. The recorded file has no duration in its header, which some players show as an unknown length.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { Video: 'sample.webm' }, click: ['Convert'], expect: ['sample-converted.webm', 'kB', '160 × 120'] };
