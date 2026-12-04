import { serve } from '../../lib/worker';
import { removeBackground, type Opts } from './logic';

serve((req: { px: Uint8ClampedArray; w: number; h: number; opts: Opts }) => removeBackground(req.px, req.w, req.h, req.opts));
