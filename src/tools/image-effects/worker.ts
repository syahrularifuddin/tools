// Pixel work for the B10 image tools, off the main thread.
import { serve } from '../../lib/worker';
import { runEffect, type Params } from './logic';
import { redact, type Opts } from '../image-redact/logic';
import { diffImages } from '../image-compare/logic';
import type { Img, Rect } from './ops';

export type Req =
  | { kind: 'effect'; img: Img; id: string; params: Params; k: number; strength: number }
  | { kind: 'redact'; img: Img; boxes: Rect[]; opts: Opts; k: number }
  | { kind: 'diff'; a: Img; b: Img; tolerance: number };

serve((r: Req) => {
  if (r.kind === 'effect') return runEffect(r.img, r.id, r.params, r.k, r.strength);
  if (r.kind === 'redact') return redact(r.img, r.boxes, r.opts, r.k);
  return diffImages(r.a, r.b, r.tolerance);
});
