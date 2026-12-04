// Run expensive work off the main thread. "Latest wins": one worker per runner; while it is busy
// only the newest request waits (older waiting ones reject with 'superseded') and is sent when the
// running job finishes, so slider drags keep the preview updating without respawning workers.
// A job that has already run for STALE_MS when a newer request is waiting is terminated instead
// (a runaway regex, a huge factorial): its caller gets 'superseded' and a fresh worker starts.
//
// Tool side:   const run = latestWorker<Req, Res>(() => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }));
//              const res = await run(req, [buffers to transfer]);   // rejects with 'superseded' if replaced
// Worker side: import { serve } from '../../lib/worker'; serve((req: Req): Res => heavy(req), (res) => [buffers]);

const STALE_MS = 1000;

type Job<Req, Res> = { req: Req; transfer: Transferable[]; resolve: (v: Res) => void; reject: (e: Error) => void };

export function latestWorker<Req, Res>(make: () => Worker): (req: Req, transfer?: Transferable[]) => Promise<Res> {
  let w: Worker | null = null;
  let cur: (Job<Req, Res> & { t0: number }) | null = null;
  let next: Job<Req, Res> | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const kill = () => { w?.terminate(); w = null; };
  const done = () => { const c = cur!; cur = null; pump(); return c; };
  function pump() {
    clearTimeout(timer);
    const n = next;
    next = null;
    if (!n) return;
    w ??= make();
    cur = { ...n, t0: Date.now() };
    w.onmessage = (e: MessageEvent<{ ok: boolean; value?: Res; error?: string }>) => {
      const c = done();
      if (e.data.ok) c.resolve(e.data.value as Res); else c.reject(new Error(e.data.error));
    };
    w.onerror = (e) => { if (!cur) return; kill(); done().reject(new Error(e.message || 'worker failed')); };
    w.postMessage(n.req, n.transfer);
  }

  return (req, transfer = []) => new Promise<Res>((resolve, reject) => {
    next?.reject(new Error('superseded'));
    next = { req, transfer, resolve, reject };
    if (!cur) { pump(); return; }
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (!cur) return;
      kill();
      done().reject(new Error('superseded'));
    }, Math.max(0, cur.t0 + STALE_MS - Date.now()));
  });
}

export function serve<Req, Res>(fn: (req: Req) => Res | Promise<Res>, transfer?: (res: Res) => Transferable[]): void {
  const scope = self as unknown as { onmessage: ((e: MessageEvent<Req>) => void) | null; postMessage(m: unknown, t?: Transferable[]): void };
  scope.onmessage = async (e) => {
    try { const value = await fn(e.data); scope.postMessage({ ok: true, value }, transfer?.(value) ?? []); }
    catch (err) { scope.postMessage({ ok: false, error: err instanceof Error ? err.message : String(err) }); }
  };
}
