import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'video-speed',
  name: 'Video Speed Changer',
  description: 'Speed a video up to 4× or slow it down to 0.25×, with the sound kept at its normal pitch.',
  category: 'video',
  keywords: ['speed', 'video', 'fast forward', 'slow motion', 'timelapse', 'playback rate', '2x', '0.5x'],
  aliases: ['percepat video', 'perlambat video', 'slow motion video', 'speed up video'],
  icon: 'fast-forward',
  related: ['video-trim', 'video-converter', 'video-to-gif', 'video-compress'],
  engine: 'video-converter',
  props: { focus: 'speed' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The video is played at the chosen rate (with the browser’s pitch correction on, so voices don’t sound squeaky or deep) and recorded again in real time. A 60-second clip at 2× becomes 30 seconds and takes 30 seconds to process; at 0.5× it becomes 2 minutes.</p>
<p>Slow motion repeats frames rather than inventing new ones, so it looks steppy below 0.5× for normal 30 fps footage. Output is WebM (or MP4 where supported). Nothing is uploaded.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { Video: 'sample.webm' }, click: ['Change speed'], expect: ['sample-2x.webm', 'kB'] };
