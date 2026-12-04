// Browser helpers shared by the timers (stopwatch, countdown-timer, pomodoro).
// ponytail: local to this folder because tools may not add to src/lib; move to lib/ if more tools need them.

/**
 * Keep the screen on until the returned function is called. The browser drops the lock when the
 * tab is hidden; it is requested again when the tab becomes visible. Fails quietly where unsupported.
 */
export function keepAwake(): () => void {
  let lock: WakeLockSentinel | null = null;
  let live = true;
  const get = async () => {
    if (!live || lock || document.visibilityState !== 'visible' || !('wakeLock' in navigator)) return;
    try {
      const l = await navigator.wakeLock.request('screen');
      if (!live) { l.release().catch(() => {}); return; }
      lock = l;
      l.addEventListener('release', () => { if (lock === l) lock = null; });
    } catch { /* denied, battery saver, or not allowed in this context */ }
  };
  document.addEventListener('visibilitychange', get);
  get();
  return () => {
    live = false;
    document.removeEventListener('visibilitychange', get);
    lock?.release().catch(() => {});
    lock = null;
  };
}

/** Hard ceiling for alarm loudness (same as the audio tools). */
export const ALARM_GAIN = 0.3;

/**
 * Schedule an alarm on the audio clock, `delay` seconds from now: `groups` groups of `count`
 * short beeps. Scheduling ahead keeps it on time even when a background tab throttles timers.
 * Returns a function that cancels (or silences) it.
 */
export function chime(ctx: AudioContext, delay: number, { freq = 880, count = 3, groups = 3 } = {}): () => void {
  const out = ctx.createGain();
  out.gain.value = ALARM_GAIN;
  out.connect(ctx.destination);
  const t0 = ctx.currentTime + Math.max(0.02, delay);
  for (let g = 0; g < groups; g++) {
    for (let i = 0; i < count; i++) {
      const t = t0 + g * 1.1 + i * 0.22;
      const o = ctx.createOscillator();
      const env = ctx.createGain();
      o.frequency.value = freq;
      env.gain.setValueAtTime(0, t);
      env.gain.linearRampToValueAtTime(1, t + 0.01);
      env.gain.setValueAtTime(1, t + 0.12);
      env.gain.linearRampToValueAtTime(0, t + 0.15);
      o.connect(env).connect(out);
      o.start(t);
      o.stop(t + 0.16);
    }
  }
  return () => out.disconnect();
}

/** Create or wake the AudioContext. Call only from a click handler. */
export async function audio(ctx: AudioContext | null): Promise<AudioContext | null> {
  try {
    const c = ctx ?? new AudioContext();
    await c.resume();
    return c;
  } catch {
    return null;
  }
}
