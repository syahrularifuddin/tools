import { serve } from '../../lib/worker';
import { spectrogram, type SpecReq } from './logic';

serve((req: SpecReq) => spectrogram(req));
