import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'voice-recorder',
  name: 'Voice Recorder',
  description: 'Record your microphone with a live level meter and save it as WebM (Opus) or WAV.',
  category: 'video',
  keywords: ['voice', 'audio', 'microphone', 'mic', 'record', 'recorder', 'wav', 'opus', 'memo'],
  aliases: ['rekam suara', 'perekam suara', 'audio recorder', 'voice memo'],
  icon: 'mic',
  related: ['screen-recorder', 'webcam-recorder', 'audio-editor'],
  engine: 'screen-recorder',
  props: { source: 'mic' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>After you press Start, the browser asks for the microphone. Echo cancellation, noise suppression and automatic gain are switched off so you hear your voice as the microphone picked it up. The meter shows the RMS level from −60 dBFS (empty) to 0 dBFS (full); keep it out of the red to avoid clipping.</p>
<p><code>MediaRecorder</code> encodes the sound to WebM with the Opus codec (small files). For <strong>WAV</strong> the recording is decoded again in the browser and written as 16-bit PCM at 48 kHz, which is about 5.8 MB per minute per channel.</p>
<p>Recordings stay in this tab's memory until you download them; nothing is uploaded.</p>`;

export const e2e: ToolExtras['e2e'] = { expect: ['Start recording', 'Nothing is uploaded'] };
