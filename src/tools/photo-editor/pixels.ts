// Runs a document's pixel steps with the B10 ops. Pure (the worker and the tests use it).
import * as op from '../image-effects/ops';
import { runEffect } from '../image-effects/logic';
import type { Step } from './logic';

/** Apply the steps in order. `k` = preview px per image px (scales pixel-sized filter options). */
export function applySteps(a: op.Img, steps: Step[], k = 1): op.Img {
  let out = a;
  for (const s of steps) {
    switch (s.op) {
      case 'exposure': out = op.exposure(out, s.v); break;
      case 'brightness': out = op.brightness(out, s.v); break;
      case 'contrast': out = op.contrast(out, s.v); break;
      case 'saturation': out = op.saturation(out, s.v); break;
      case 'temperature': out = op.temperature(out, s.v); break;
      case 'tint': out = op.tint(out, s.v); break;
      case 'tones': out = op.tones(out, s.shadows, s.highlights); break;
      case 'vignette': out = op.vignette(out, s.v, 0.45); break;
      case 'effect': out = runEffect(out, s.id, s.params, k, s.strength); break;
    }
  }
  return out === a ? op.clone(a) : out;
}
