<script lang="ts">
  // Everything that needs frames: preview, encoding, the frame list and the download. Loaded with
  // the first images, so the page's first load carries only the picker and the settings.
  import ResultCard from '../../components/ResultCard.svelte';
  import { fmtBytes, makeCanvas } from '../../lib/files';
  import { downloadBlob } from '../../lib/download';
  import { fmt, parseNum } from '../../lib/num';
  import { latestWorker } from '../../lib/worker';
  import { iDownload, iPause, iPlay, iTrash, iX } from '../../lib/icons';
  import { fitRect, gifDelay, move, outputSize, repeatFor, type Fit, type Item, type Loop } from './logic';
  import type { EncodeReq } from './encode';
  import { keepMoveFocus } from '../../lib/move-focus';

  let { items = $bindable(), s, delayError, playsError, onclear }: {
    items: Item[]; s: { width: string; delay: string; loop: string; plays: string; fit: string; bg: string; colors: string; shared: boolean };
    delayError: string | null; playsError: string | null; onclear: () => void;
  } = $props();

  const run = latestWorker<EncodeReq, Uint8Array>(() => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }));
  let out = $state<Blob | null>(null);
  let busy = $state(false);
  let failed = $state('');
  let moved = $state('');
  function arrow(e: Event, i: number, d: -1 | 1) {
    items = move(items, i, d);
    moved = `Moved ${items[i + d].file.name} to position ${i + d + 1}`;
    keepMoveFocus(e, d < 0);
  }

  function remove(id: number) {
    items.find((i) => i.id === id)?.bmp.close();
    items = items.filter((i) => i.id !== id);
  }
  const delay = $derived(parseNum(s.delay));
  const plays = $derived(parseNum(s.plays));
  const size = $derived(items.length ? outputSize(items[0].bmp.width, items[0].bmp.height, parseNum(s.width)) : null);

  // Frames as they will be encoded; also used for the preview, so nothing needs an object URL.
  const rendered = $derived.by(() => {
    if (!size) return [];
    const { w, h } = size;
    const { ctx } = makeCanvas(w, h);
    return items.map(({ bmp }) => {
      ctx.fillStyle = s.bg;
      ctx.fillRect(0, 0, w, h);
      const r = fitRect(bmp.width, bmp.height, w, h, s.fit as Fit);
      ctx.drawImage(bmp, r.x, r.y, r.w, r.h);
      return ctx.getImageData(0, 0, w, h);
    });
  });

  // A result is kept only if no newer job (or cleared list) came after it.
  let gen = 0;
  $effect(() => {
    out = null; failed = '';
    const my = ++gen;
    if (!size || !rendered.length || delayError || playsError) { busy = false; return; }
    const { w, h } = size;
    busy = true;
    run({ frames: rendered.map((f) => f.data), w, h, delay, repeat: repeatFor(s.loop as Loop, plays), colors: Number(s.colors), shared: s.shared })
      .then((bytes) => { if (my === gen) { out = new Blob([bytes as Uint8Array<ArrayBuffer>], { type: 'image/gif' }); busy = false; } })
      .catch((e: Error) => { if (my === gen && e.message !== 'superseded') { busy = false; failed = 'Encoding failed. Try fewer frames or a smaller width.'; } });
  });

  const n = $derived(items.length);

  let playing = $state(true);
  let shown = $state(0);
  $effect(() => {
    const count = rendered.length;
    if (!playing || count < 2 || delayError) return;
    const t = setInterval(() => (shown = (shown + 1) % count), gifDelay(delay));
    return () => clearInterval(t);
  });
  const current = $derived(rendered[Math.min(shown, rendered.length - 1)]);

  // Preview and thumbnails are painted onto canvases. (bind:this + $effect, not a use: action: actions add runtime to the shared core chunk on every page.)
  let view = $state<HTMLCanvasElement | null>(null);
  $effect(() => {
    const d = current;
    if (!view || !d) return;
    view.width = d.width; view.height = d.height; view.getContext('2d')!.putImageData(d, 0, 0);
  });
  let thumbs = $state<Record<number, HTMLCanvasElement | null>>({});
  $effect(() => {
    for (const { id, bmp } of items) {
      const node = thumbs[id];
      if (!node) continue;
      const k = Math.min(112 / bmp.width, 80 / bmp.height, 1);
      node.width = Math.max(1, Math.round(bmp.width * k)); node.height = Math.max(1, Math.round(bmp.height * k));
      node.getContext('2d')!.drawImage(bmp, 0, 0, node.width, node.height);
    }
  });
  const seconds = $derived(n * gifDelay(delay) / 1000);
</script>

<div class="grid gap-4 min-w-0">
  {#if failed}
    <div class="card p-5 text-fg-2" role="status">{failed}</div>
  {:else}
    <ResultCard tone="primary" label="animation.gif" value={out ? fmtBytes(out.size) : delayError || playsError ? 'Check the settings' : 'Encoding…'} copy={null}
      sub="{n} {n === 1 ? 'frame' : 'frames'} · {size?.w} × {size?.h} px · {fmt(seconds, { max: 2 })} s per play">
      <button type="button" class="btn btn-primary mt-3" disabled={!out || busy} onclick={() => out && downloadBlob(out, 'animation.gif')}>
        <span class="text-[18px] flex">{@html iDownload}</span>Download GIF
      </button>
    </ResultCard>
    <div class="card p-3 grid gap-2">
      <div class="grid place-items-center bg-subtle rounded-md min-h-40" role="img" aria-label="Preview, frame {Math.min(shown, n - 1) + 1} of {n}">
        {#if current}<canvas bind:this={view} class="max-w-full h-auto" aria-hidden="true"></canvas>{/if}
      </div>
      <div class="flex items-center justify-between gap-2">
        <p class="text-xs text-fg-3">Preview before colour reduction · frame {Math.min(shown, n - 1) + 1} of {n}</p>
        {#if n > 1}
          <button type="button" class="btn btn-ghost btn-sm" onclick={() => (playing = !playing)}>
            <span class="text-[15px] flex">{@html playing ? iPause : iPlay}</span>{playing ? 'Pause' : 'Play'}
          </button>
        {/if}
      </div>
    </div>
  {/if}

  <div class="card overflow-hidden">
    <div class="flex items-center justify-between gap-3 px-4 py-2.5 border-b border-line">
      <p class="text-sm font-semibold">Frames ({n})</p>
      <button type="button" class="btn btn-ghost btn-sm" onclick={onclear}><span class="text-[15px] flex">{@html iTrash}</span>Clear</button>
    </div>
    <p class="sr-only" aria-live="polite">{moved}</p>
    <ol class="max-h-[26rem] overflow-auto text-sm" aria-label="Frames in order">
      {#each items as it, i (it.id)}
        <li class="flex items-center gap-3 px-3 min-h-14 border-t border-line first:border-t-0">
          <span class="w-6 text-fg-3 tabular text-right shrink-0">{i + 1}</span>
          <canvas bind:this={thumbs[it.id]} class="h-10 w-14 object-contain rounded-xs bg-subtle shrink-0" aria-hidden="true"></canvas>
          <span class="flex-1 min-w-0 truncate">{it.file.name}</span>
          <button type="button" class="btn btn-ghost btn-sm !px-2 shrink-0" aria-label="Move {it.file.name} up" disabled={i === 0} onclick={(e) => arrow(e, i, -1)}>↑</button>
          <button type="button" class="btn btn-ghost btn-sm !px-2 shrink-0" aria-label="Move {it.file.name} down" disabled={i === n - 1} onclick={(e) => arrow(e, i, 1)}>↓</button>
          <button type="button" class="btn btn-ghost btn-sm !px-2 shrink-0" aria-label="Remove {it.file.name}" onclick={() => remove(it.id)}><span class="text-[15px] flex">{@html iX}</span></button>
        </li>
      {/each}
    </ol>
  </div>
</div>
