import { serve } from '../../lib/worker';
import { runJob, type Job } from './logic';
serve((req: Job) => runJob(req));
