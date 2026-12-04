// Pure helpers for pulling the sound out of a video as WAV. The WAV writer and channel mixer come from
// the audio editor (one implementation for the whole site).
import type { Bits } from '../audio-editor/logic';

export { BITS, encodeWav, mapChannels, type Audio, type Bits } from '../audio-editor/logic';

export const MAX_FILE = 1_000_000_000;
export const MAX_SECONDS = 30 * 60;
const WAV_LIMIT = 4_294_967_295; // RIFF sizes are 32-bit

const bytesPer = (bits: Bits) => (bits === '16' ? 2 : bits === '24' ? 3 : 4);

/** Size of a WAV file: 44-byte header + frames × channels × bytes per sample. */
export function wavSize(seconds: number, rate: number, channels: number, bits: Bits): number {
  return 44 + Math.round(seconds * rate) * channels * bytesPer(bits);
}

/** The rate to decode at: the chosen one, else the file's own (if read from the container), else 48 kHz. */
export function decodeRate(choice: string, fileRate: number | undefined): number {
  const n = Number(choice);
  if (n >= 8000 && n <= 192_000) return n;
  return fileRate && fileRate >= 8000 && fileRate <= 192_000 ? Math.round(fileRate) : 48_000;
}

/** A short message when the file or the result is too big, else null. */
export function checkSize(fileBytes: number, seconds?: number, rate?: number, channels?: number, bits: Bits = '16'): string | null {
  if (fileBytes > MAX_FILE) return 'This file is larger than 1 GB. Trim the video first, then extract its audio.';
  if (seconds !== undefined && seconds > MAX_SECONDS) return `The audio runs ${Math.round(seconds / 60)} minutes; the limit is 30 minutes in a browser tab.`;
  if (seconds !== undefined && rate && channels && wavSize(seconds, rate, channels, bits) > WAV_LIMIT) return 'The WAV would be over 4 GB, the format’s limit. Choose mono, 16-bit or a lower sample rate.';
  return null;
}

/** "trip.mp4" -> "trip.wav" */
export const audioName = (name: string, ext = 'wav') => `${name.replace(/\.[^./\\]+$/, '') || 'audio'}.${ext}`;

export const channelLabel = (n: number) => (n === 1 ? 'mono' : n === 2 ? 'stereo' : `${n} channels`);
