// Morse playback with Web Audio, loaded on the first Play click. Quiet (gain 0.2) and capped at 3000 tones.

/** On/off tone timings in units (dot = 1). Gaps: 1 inside a letter, 3 between letters, 7 between words. */
export function morseTimeline(code: string): { tones: { start: number; len: number }[]; total: number } {
  const tones: { start: number; len: number }[] = [];
  let t = 0;
  const words = code.trim().split(/\s*\/\s*/).filter(Boolean);
  words.forEach((w, wi) => {
    if (wi) t += 7;
    w.split(/\s+/).filter(Boolean).forEach((letter, li) => {
      if (li) t += 3;
      Array.from(letter).forEach((el, ei) => {
        if (ei) t += 1;
        const len = el === '-' ? 3 : el === '.' ? 1 : 0;
        if (len) { tones.push({ start: t, len }); t += len; }
      });
    });
  });
  return { tones, total: t };
}

let audio: AudioContext | null = null;

/** Plays Morse `code` (dots, dashes, spaces, /) at `wpm`. Returns a stop function, or null if there is nothing to play. */
export function playMorse(code: string, wpm: number, ended: () => void): (() => void) | null {
  const { tones, total } = morseTimeline(code);
  if (!tones.length) return null;
  audio ??= new AudioContext();
  void audio.resume();
  const unit = 1.2 / wpm; // PARIS standard: dot length in seconds
  const t0 = audio.currentTime + 0.05;
  const o = audio.createOscillator();
  const g = audio.createGain();
  o.frequency.value = 600;
  g.gain.value = 0;
  for (const t of tones.slice(0, 3000)) {
    const a = t0 + t.start * unit, b = a + t.len * unit;
    g.gain.setValueAtTime(0, a);
    g.gain.linearRampToValueAtTime(0.2, a + 0.005);
    g.gain.setValueAtTime(0.2, b - 0.005);
    g.gain.linearRampToValueAtTime(0, b);
  }
  o.connect(g).connect(audio.destination);
  let done = false;
  o.onended = () => { if (!done) { done = true; ended(); } };
  o.start(t0);
  o.stop(t0 + total * unit + 0.05);
  return () => {
    if (done) return;
    done = true;
    try { o.stop(); } catch { /* already stopped */ }
    o.disconnect();
  };
}

export function closeAudio(): void {
  void audio?.close();
  audio = null;
}
