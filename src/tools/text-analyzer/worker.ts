import { serve } from '../../lib/worker';
import { analyze, type AnalyzeReq } from './logic';

serve((r: AnalyzeReq) => analyze(r.text, r));
