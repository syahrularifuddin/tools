import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'webcam-recorder',
  name: 'Webcam Recorder',
  description: 'Record video from your webcam, with or without sound, and download it. Nothing is uploaded.',
  category: 'video',
  keywords: ['webcam', 'camera', 'record', 'recorder', 'video', 'selfie', 'webm'],
  aliases: ['rekam webcam', 'rekam kamera', 'camera recorder'],
  icon: 'webcam',
  related: ['webcam-photo', 'screen-recorder', 'voice-recorder', 'video-trim'],
  engine: 'screen-recorder',
  props: { source: 'camera' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>After you press Start, the browser asks for the camera (and the microphone if sound is on). The live picture is shown here and encoded by <code>MediaRecorder</code> to WebM (VP9 or VP8 with Opus sound), or MP4 where the browser records MP4, at up to 1280 × 720.</p>
<p>The recording stays in this tab's memory until you download it; nothing is uploaded. The camera light goes off when you press Stop, leave the page, or after 60 minutes.</p>`;

export const e2e: ToolExtras['e2e'] = { expect: ['Start recording', 'Nothing is uploaded'] };
