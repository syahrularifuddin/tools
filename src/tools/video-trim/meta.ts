import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'video-trim',
  name: 'Video Trimmer',
  description: 'Cut a video down to the part you need, by start and end time, in your browser.',
  category: 'video',
  keywords: ['trim', 'cut', 'video', 'clip', 'shorten', 'start', 'end', 'webm'],
  aliases: ['potong video', 'video cutter', 'cut video', 'clip video'],
  icon: 'scissors',
  related: ['video-converter', 'video-to-gif', 'video-compress', 'video-frames'],
  engine: 'video-converter',
  props: { focus: 'trim' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Enter the start and end as seconds (<code>12.5</code>) or as a clock time (<code>1:05</code>, <code>0:01:05.5</code>); leave the end empty to keep everything after the start. The browser seeks to the start, plays to the end into a canvas, and records that part again as WebM (or MP4 where your browser can record it), with sound.</p>
<p>The cut is exact to the frame because the clip is re-encoded, not copied. It takes as long as the clip runs. Nothing is uploaded.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { Video: 'sample.webm' }, fill: { Start: '0.5', End: '1.5' }, click: ['Trim video'], expect: ['sample-trimmed.webm', 'kB', '0:01.00'] };
