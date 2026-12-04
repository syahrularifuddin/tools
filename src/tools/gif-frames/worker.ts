import { serve } from '../../lib/worker';
import { decodeGif } from './logic';

serve((bytes: Uint8Array) => decodeGif(bytes));
