// Run a text computation on the main thread while the text is small (instant, and it renders on
// the server too), and in a worker once it is big enough to make typing stutter.
// Shared by text-analyzer, duplicate-word-finder and repeated-phrase-finder.
import { latestWorker } from '../../lib/worker';

export const BIG = 20_000; // characters; ~3 ms of segmenting on a mid-range laptop

export function offload<Req extends { text: string }, Res>(
  req: () => Req,
  sync: (r: Req) => Res,
  make: () => Worker,
): { readonly value: Res | null; readonly busy: boolean } {
  const run = latestWorker<Req, Res>(make);
  let late = $state<Res | null>(null);
  let busy = $state(false);
  const now = $derived.by(() => {
    const r = req();
    return r.text.length < BIG ? sync(r) : null;
  });
  $effect(() => {
    const r = req();
    if (r.text.length < BIG) { busy = false; return; }
    busy = true;
    run(r) // plain object of strings/numbers: build it without state proxies
      .then((v) => { late = v; busy = false; })
      .catch((e: Error) => { if (e.message !== 'superseded') busy = false; });
  });
  return {
    get value() { return now ?? late; },
    get busy() { return busy; },
  };
}
