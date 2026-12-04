import { serve } from '../../lib/worker';
import { runRegex, type RegexReq } from './logic';

// `null` is a cancel request: it lets the tool terminate a pattern that is stuck backtracking.
serve((req: RegexReq | null) => (req ? runRegex(req) : null));
