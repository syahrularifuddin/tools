// Coloured noise from uniform white samples, as a seamless loop.

export type Colour = 'white' | 'pink' | 'brown';

/** Random 32-bit words → white samples in [-1, 1). */
export function whiteFrom(words: Uint32Array): Float32Array {
  const out = new Float32Array(words.length);
  for (let i = 0; i < words.length; i++) out[i] = words[i] / 2 ** 31 - 1;
  return out;
}

/** Filter white noise into the chosen colour. Pink: Paul Kellet's refined filter. Brown: leaky integrator. */
export function colour(white: Float32Array, kind: Colour): Float32Array {
  const out = new Float32Array(white.length);
  if (kind === 'white') { out.set(white); return out; }
  if (kind === 'pink') {
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < white.length; i++) {
      const w = white[i];
      b0 = 0.99886 * b0 + w * 0.0555179;
      b1 = 0.99332 * b1 + w * 0.0750759;
      b2 = 0.969 * b2 + w * 0.153852;
      b3 = 0.8665 * b3 + w * 0.3104856;
      b4 = 0.55 * b4 + w * 0.5329522;
      b5 = -0.7616 * b5 - w * 0.016898;
      out[i] = b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362;
      b6 = w * 0.115926;
    }
    return out;
  }
  let last = 0;
  for (let i = 0; i < white.length; i++) {
    last = (last + 0.02 * white[i]) / 1.02;
    out[i] = last;
  }
  return out;
}

export function rms(x: Float32Array): number {
  let s = 0;
  for (const v of x) s += v * v;
  return Math.sqrt(s / (x.length || 1));
}

/**
 * Make `x` loop without a click: the last `fade` samples are cross-faded into the start and dropped,
 * so sample N−1 flows into sample 0. Then scale to the target RMS (so colours sound similarly loud),
 * remove DC and clip to ±1.
 */
export function seamless(x: Float32Array, fade: number, target = 0.25): Float32Array {
  const n = x.length - fade;
  const out = x.slice(0, n);
  for (let i = 0; i < fade; i++) {
    const a = i / fade;
    out[i] = x[i] * a + x[n + i] * (1 - a);
  }
  let mean = 0;
  for (const v of out) mean += v;
  mean /= n || 1;
  for (let i = 0; i < n; i++) out[i] -= mean;
  const k = target / (rms(out) || 1);
  for (let i = 0; i < n; i++) out[i] = Math.max(-1, Math.min(1, out[i] * k));
  return out;
}

/** Fade-out timer: seconds left, from timestamps. */
export const secondsLeft = (endsAt: number, now: number) => Math.max(0, Math.ceil((endsAt - now) / 1000));
