// Join audio clips end to end, with silence or an equal-power crossfade between them.
// Every clip is brought to the highest sample rate and channel count first (mono is duplicated).
import { convertRate, curveGain, frames, type Audio } from '../audio-editor/logic';

export interface JoinOpts { gap: number; crossfade: number }

/** Common format: highest rate, most channels; mono (or fewer channels) repeat the last one. */
export function conform(parts: Audio[]): Audio[] {
  const rate = Math.max(...parts.map((p) => p.rate)), ch = Math.max(...parts.map((p) => p.channels.length));
  return parts.map((p) => {
    const r = convertRate(p, rate);
    return { rate, channels: Array.from({ length: ch }, (_, c) => r.channels[Math.min(c, r.channels.length - 1)]) };
  });
}

/** Frame offset of each clip in the output, and the total length. */
export function layout(lengths: number[], rate: number, o: JoinOpts): { starts: number[]; fades: number[]; total: number } {
  const gap = Math.max(0, Math.round(o.gap * rate)), xf = Math.max(0, Math.round(o.crossfade * rate));
  const starts: number[] = [], fades: number[] = []; // fades[i] = overlap between clip i−1 and clip i
  let at = 0;
  lengths.forEach((len, i) => {
    const f = i && !gap ? Math.min(xf, lengths[i - 1], len) : 0;
    at = i ? at + lengths[i - 1] + gap - f : 0;
    starts.push(at); fades.push(f);
  });
  const last = lengths.length - 1;
  return { starts, fades, total: last < 0 ? 0 : starts[last] + lengths[last] };
}

export function join(input: Audio[], o: JoinOpts): Audio {
  const parts = conform(input), rate = parts[0].rate, ch = parts[0].channels.length;
  const lens = parts.map(frames), { starts, fades, total } = layout(lens, rate, o);
  const channels = Array.from({ length: ch }, () => new Float32Array(total));
  parts.forEach((p, i) => {
    const fin = fades[i], fout = fades[i + 1] ?? 0, len = lens[i], at = starts[i];
    for (let c = 0; c < ch; c++) {
      const src = p.channels[c], dst = channels[c];
      for (let k = 0; k < len; k++) {
        let g = 1;
        if (k < fin) g *= curveGain((k + 0.5) / fin, 'power');
        if (k >= len - fout) g *= curveGain((len - k - 0.5) / fout, 'power');
        dst[at + k] += src[k] * g;
      }
    }
  });
  return { rate, channels };
}
