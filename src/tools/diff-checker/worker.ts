import { diffArrays } from 'diff';
import { serve } from '../../lib/worker';
import { compareTexts, type DiffArrays, type Opts } from './logic';

serve((req: { a: string; b: string; o: Opts }) => ({ r: compareTexts(diffArrays as unknown as DiffArrays, req.a, req.b, req.o) }));
