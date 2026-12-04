import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'mute-video',
  name: 'Mute Video',
  description: 'Remove the sound from a video and keep the picture, without uploading it.',
  category: 'video',
  keywords: ['mute', 'video', 'remove audio', 'silent', 'no sound', 'strip audio'],
  aliases: ['hapus suara video', 'video tanpa suara', 'remove sound from video', 'silence video'],
  icon: 'volume-x',
  related: ['extract-audio', 'video-converter', 'video-trim', 'video-compress'],
  engine: 'video-converter',
  props: { focus: 'mute' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The picture is played into a canvas and recorded again without any audio track, so the result is truly silent (not just set to volume zero). Output is WebM (or MP4 where your browser can record it), and it takes as long as the video runs.</p>
<p>Want the sound instead? Extract Audio saves it as a WAV file. Nothing is uploaded.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { Video: 'sample.webm' }, click: ['Remove audio'], expect: ['sample-muted.webm', 'kB'] };
