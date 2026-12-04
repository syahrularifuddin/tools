import { serve } from '../../lib/worker';
import { encodeGif, type EncodeReq } from './encode';

serve((req: EncodeReq) => encodeGif(req));
