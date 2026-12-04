// Reads and inflates ZIP archives off the main thread. The last archive stays cached so previews
// don't re-read it. Sizes are checked by the caller (logic.extractError) before anything is inflated.
import { unzipSync } from 'fflate';
import { serve } from '../../lib/worker';
import type { Entry, ZipReq, ZipRes } from './logic';

let cache: { key: string; data: Uint8Array } | null = null;

serve(async (req: ZipReq): Promise<ZipRes> => {
  const key = `${req.file.name}|${req.file.size}|${req.file.lastModified}`;
  if (cache?.key !== key) cache = { key, data: new Uint8Array(await req.file.arrayBuffer()) };
  try {
    if (req.op === 'list') {
      const entries: Entry[] = [];
      unzipSync(cache.data, { filter: (f) => { entries.push({ name: f.name, size: f.size, originalSize: f.originalSize, compression: f.compression }); return false; } });
      return { entries };
    }
    const want = new Set(req.names);
    const out = unzipSync(cache.data, { filter: (f) => want.has(f.name) });
    return { files: Object.entries(out).map(([name, data]) => ({ name, data })) };
  } catch (e) {
    const msg = e instanceof Error ? e.message : '';
    throw new Error(req.op === 'list'
      ? 'This doesn’t look like a ZIP archive, or it is damaged.'
      : `Could not unpack this file${/invalid|unexpected|unknown/i.test(msg) ? ': it is damaged or encrypted' : ''}.`);
  }
});
