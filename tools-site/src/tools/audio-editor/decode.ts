// Open an audio file in memory: WAV is read by our own parser (exact samples and rate);
// anything else goes through the browser's decodeAudioData on an OfflineAudioContext
// (no sound, so no user gesture needed), at the file's own rate when the header says it.
import { MAX_SECONDS, decodeWav, duration, frames, isWav, sniffRate, type Audio } from './logic';

export async function decodeFile(file: Blob): Promise<Audio> {
  if (file.size > 1.5e9) throw new Error('This file is too big to open in a browser tab (over 1.5 GB).');
  const bytes = new Uint8Array(await file.arrayBuffer());
  let a: Audio | null = null;
  if (isWav(bytes)) { try { a = decodeWav(bytes); } catch { /* compressed WAV: let the browser try */ } }
  a ??= await viaBrowser(bytes);
  if (!frames(a)) throw new Error('This file has no audio samples.');
  if (duration(a) > MAX_SECONDS) throw new Error(`This file is ${Math.round(duration(a) / 60)} minutes long; the limit is ${MAX_SECONDS / 60} minutes.`);
  return a;
}

async function viaBrowser(bytes: Uint8Array): Promise<Audio> {
  const rate = Math.min(192000, Math.max(8000, sniffRate(bytes) ?? 48000));
  if (typeof OfflineAudioContext === 'undefined') throw new Error('This browser has no Web Audio support.');
  const ctx = new OfflineAudioContext(1, 1, rate);
  try {
    const buf = await ctx.decodeAudioData(bytes.slice().buffer);
    return { rate: buf.sampleRate, channels: Array.from({ length: buf.numberOfChannels }, (_, i) => buf.getChannelData(i)) };
  } catch {
    throw new Error("Your browser can't decode this file. Try WAV, MP3, OGG, FLAC, M4A or WebM audio.");
  }
}
