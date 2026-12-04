import { serve } from '../../lib/worker';
import { findPhrases, type PhraseReq } from './logic';

serve((r: PhraseReq) => findPhrases(r));
