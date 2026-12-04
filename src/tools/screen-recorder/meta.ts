import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'screen-recorder',
  name: 'Screen Recorder',
  description: 'Record your screen, a window or a tab with its sound and your microphone. Stays in this tab.',
  category: 'video',
  keywords: ['screen', 'record', 'recorder', 'capture', 'screencast', 'tab', 'window', 'webm', 'microphone'],
  aliases: ['rekam layar', 'perekam layar', 'screen capture'],
  icon: 'monitor',
  related: ['webcam-recorder', 'voice-recorder', 'video-converter', 'video-trim'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The browser asks what to share (a whole screen, one window or one tab) and hands this page a live stream. <code>MediaRecorder</code> encodes it to WebM (VP9 or VP8 video with Opus sound), or MP4 where the browser records MP4. Choosing a tab lets you include its sound; the microphone, if switched on, is mixed in with Web Audio.</p>
<p>The recording is built from chunks kept in this tab's memory. Nothing is uploaded, and it is gone when you close the page unless you download it. Recording stops when you press Stop, when you end sharing from the browser's own bar, when you leave the page, or after 60 minutes.</p>
<p>Files from <code>MediaRecorder</code> usually carry no total length, so some players show the duration only after playing to the end.</p>`;

export const e2e: ToolExtras['e2e'] = { expect: ['Start recording', 'Nothing is uploaded'] };
