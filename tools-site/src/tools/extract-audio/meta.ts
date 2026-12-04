import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'extract-audio',
  name: 'Extract Audio from Video',
  description: 'Save the sound track of a video as a WAV file, right in your browser.',
  category: 'video',
  keywords: ['extract', 'audio', 'sound', 'video', 'wav', 'mp4 to wav', 'webm to wav', 'rip audio', 'soundtrack'],
  aliases: ['ambil audio dari video', 'video to audio', 'video to wav', 'video to mp3', 'pisahkan suara video'],
  icon: 'file-audio',
  related: ['mute-video', 'audio-editor', 'video-converter', 'video-inspector'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The whole file is handed to the browser’s audio decoder (<code>decodeAudioData</code>), which finds the sound track inside the video container and decodes it to raw samples. Those are written into a standard WAV file: a 44-byte header followed by 16-bit, 24-bit or 32-bit float samples.</p>
<p>The size is <code>seconds × sample rate × channels × bytes per sample</code>, about 10 MB per minute for 48 kHz stereo at 16-bit. Mono averages the channels. Limits: files up to 1 GB and 30 minutes of sound. Which audio codecs work depends on your browser (Opus, Vorbis and AAC almost everywhere). Nothing is uploaded.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { Video: 'sample.webm' }, expect: ['sample.wav', 'kB', '48 kHz'] };
