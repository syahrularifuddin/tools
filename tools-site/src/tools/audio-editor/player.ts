// Speaker output for the audio generators. One AudioContext per page, created only from a click
// (call `output()` inside the handler), with a limiter in front of the speakers. Sources bring
// their own volume, capped at MAX_GAIN (tone-generator/logic). `closeAudio()` silences and closes it (pagehide and component cleanup).
import type { Audio } from './logic';

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
const stops = new Set<() => void>();

/** The context and the node to connect sources to. Must be called from a user gesture the first time. */
export async function output(): Promise<{ ctx: AudioContext; out: AudioNode }> {
  if (!ctx || !master) {
    ctx = new AudioContext();
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -1; limiter.knee.value = 0; limiter.ratio.value = 20;
    limiter.attack.value = 0.002; limiter.release.value = 0.1;
    master = ctx.createGain();
    master.connect(limiter).connect(ctx.destination);
  }
  await ctx.resume();
  return { ctx, out: master };
}

/** Ramp a gain node to 0 and stop the sources shortly after: no click. */
export function fadeStop(c: AudioContext, amp: GainNode, sources: AudioScheduledSourceNode[]): void {
  const t = c.currentTime;
  amp.gain.cancelScheduledValues(t);
  amp.gain.setValueAtTime(amp.gain.value, t);
  amp.gain.linearRampToValueAtTime(0, t + 0.03);
  for (const s of sources) { try { s.stop(t + 0.05); } catch { /* already stopped */ } }
}

/** Register a stop function so closeAudio() can reach it. Returns the unregister function. */
export function track(stop: () => void): () => void {
  stops.add(stop);
  return () => stops.delete(stop);
}

/** Play a buffer (its samples already at the chosen volume). Returns a stop function. */
export async function playAudio(a: Audio, onended?: () => void, loop = false): Promise<() => void> {
  const { ctx: c, out } = await output();
  const buf = c.createBuffer(a.channels.length, a.channels[0].length, a.rate);
  a.channels.forEach((ch, i) => buf.copyToChannel(ch as Float32Array<ArrayBuffer>, i));
  const src = c.createBufferSource();
  const amp = c.createGain();
  src.buffer = buf;
  src.loop = loop;
  src.connect(amp).connect(out);
  let done = false;
  const stop = () => { if (done) return; done = true; untrack(); fadeStop(c, amp, [src]); onended?.(); };
  const untrack = track(stop);
  src.onended = () => { if (!done) { done = true; untrack(); onended?.(); } };
  src.start();
  return stop;
}

export function closeAudio(): void {
  for (const s of [...stops]) s();
  stops.clear();
  const c = ctx;
  ctx = null; master = null;
  void c?.close().catch(() => {});
}
