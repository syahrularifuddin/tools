// Photo editor pixel work, off the main thread: optional crop, then the document's steps.
import { serve } from '../../lib/worker';
import { crop, type Img, type Rect } from '../image-effects/ops';
import { applySteps } from './pixels';
import type { Step } from './logic';

export interface Req { img: Img; crop: Rect | null; steps: Step[]; k: number }

serve((r: Req) => applySteps(r.crop ? crop(r.img, r.crop) : r.img, r.steps, r.k), (img) => [img.data.buffer]); // pixels move back, not copied
