import { serve } from '../../lib/worker';
import { findDuplicates, type DupReq } from './logic';

serve((r: DupReq) => findDuplicates(r));
