// Run expensive work off the main thread. "Latest wins": starting a new job while one is
// running terminates the old worker, so typing fast never queues stale work.
//
// Tool side:   const run = latestWorker<Req, Res>(() => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }));
//              const res = await run(req);   // rejects with 'superseded' if a newer call started
// Worker side: import { serve } from '../../lib/worker'; serve((req: Req): Res => heavy(req));

export function latestWorker<Req, Res>(make: () => Worker): (req: Req) => Promise<Res> {
  let w: Worker | null = null;
  let busy: { reject: (e: Error) => void } | null = null;
  return (req) => new Promise<Res>((resolve, reject) => {
    if (busy) { busy.reject(new Error('superseded')); w?.terminate(); w = null; }
    w ??= make();
    busy = { reject };
    w.onmessage = (e: MessageEvent<{ ok: boolean; value?: Res; error?: string }>) => {
      busy = null;
      if (e.data.ok) resolve(e.data.value as Res); else reject(new Error(e.data.error));
    };
    w.onerror = (e) => { busy = null; w?.terminate(); w = null; reject(new Error(e.message || 'worker failed')); };
    w.postMessage(req);
  });
}

export function serve<Req, Res>(fn: (req: Req) => Res | Promise<Res>): void {
  const scope = self as unknown as { onmessage: ((e: MessageEvent<Req>) => void) | null; postMessage(m: unknown): void };
  scope.onmessage = async (e) => {
    try { scope.postMessage({ ok: true, value: await fn(e.data) }); }
    catch (err) { scope.postMessage({ ok: false, error: err instanceof Error ? err.message : String(err) }); }
  };
}
