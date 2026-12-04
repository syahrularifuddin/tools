// Builds the ZIP off the main thread with fflate (synchronous API inside the worker, so no extra workers).
import { zipSync, type Zippable } from 'fflate';
import { serve } from '../../lib/worker';
import type { ZipCreateReq } from './logic';

serve(async ({ items, level }: ZipCreateReq): Promise<Uint8Array> => {
  const tree: Zippable = {};
  for (const { path, file } of items) tree[path] = [new Uint8Array(await file.arrayBuffer()), { mtime: file.lastModified || Date.now() }];
  return zipSync(tree, { level: level as 0 | 1 | 6 | 9 });
});
