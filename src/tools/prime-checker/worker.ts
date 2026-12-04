import { serve } from '../../lib/worker';
import { analyse } from './logic';

serve((req: { n: bigint }) => analyse(req.n));
