import { serve } from '../../lib/worker';
import { compute } from './logic';

serve((req: { n: number; double: boolean }) => compute(req.n, req.double));
