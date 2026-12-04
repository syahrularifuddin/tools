<script lang="ts">
  import FileDrop from '../../components/FileDrop.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import { baseName, canvasToBlob, downloadFiles, fmtBytes, makeCanvas } from '../../lib/files';
  import { downloadBlob } from '../../lib/download';
  import { fmt } from '../../lib/num';
  import { latestWorker } from '../../lib/worker';
  import { iDownload } from '../../lib/icons';
  import { frameName, playedDelay, type Gif, type GifFrame } from './logic';

  let { slug: _slug }: { slug: string } = $props();

  const run = latestWorker<Uint8Array, Gif>(() => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }));
  const SHOWN = 120;

  let file = $state<File | null>(null);
  let gif = $state.raw<Gif | null>(null);
  let error = $state('');
  let busy = $state(false);
  let saving = $state('');
  let saveError = $state('');

  async function open(files: File[]) {
    file = files[0]; gif = null; error = ''; busy = true;
    try {
      gif = await run(new Uint8Array(await file.arrayBuffer()));
    } catch (e) {
      if ((e as Error).message === 'superseded') return;
      error = (e as Error).message || 'This GIF could not be read.';
    }
    busy = false;
  }

  const total = $derived(gif ? gif.frames.reduce((t, f) => t + playedDelay(f.delay), 0) : 0);
  const base = $derived(file ? baseName(file.name) : 'frame');

  // Frame previews are painted from the decoded pixels. (bind:this + $effect, not a use: action: actions add runtime to the shared core chunk on every page.)
  let canvases = $state<(HTMLCanvasElement | null)[]>([]);
  $effect(() => {
    const g = gif;
    g?.frames.slice(0, SHOWN).forEach((f, i) => {
      const node = canvases[i];
      if (!node) return;
      node.width = g.width; node.height = g.height;
      node.getContext('2d')!.putImageData(new ImageData(f.rgba as Uint8ClampedArray<ArrayBuffer>, g.width, g.height), 0, 0);
    });
  });
  function png(f: GifFrame): Promise<Blob> {
    const { canvas, ctx } = makeCanvas(gif!.width, gif!.height);
    ctx.putImageData(new ImageData(f.rgba as Uint8ClampedArray<ArrayBuffer>, gif!.width, gif!.height), 0, 0);
    return canvasToBlob(canvas);
  }
  async function saveOne(i: number) {
    downloadBlob(await png(gif!.frames[i]), frameName(base, i, gif!.frames.length));
  }
  async function saveAll() {
    const g = gif!;
    const out = [];
    saveError = '';
    try {
      for (let i = 0; i < g.frames.length; i++) {
        saving = `Preparing ${i + 1} of ${g.frames.length}…`;
        out.push({ name: frameName(base, i, g.frames.length), data: await png(g.frames[i]) });
      }
      saving = 'Zipping…';
      await downloadFiles(out, `${base}-frames.zip`);
    } catch {
      saveError = 'The frames could not be saved. The GIF may be too large for this tab; try saving frames one at a time.';
    } finally {
      saving = '';
    }
  }
  const loopText = (l: number | null) => (l === null ? 'plays once' : l === 0 ? 'loops forever' : `loops ${l} more ${l === 1 ? 'time' : 'times'}`);
</script>

<div class="grid gap-4">
  <div class="card p-5">
    <FileDrop label="GIF" accept="image/gif" onfiles={open} compact hint="Animated or still GIF" />
  </div>

  {#if error}
    <div class="card p-5 text-fg-2" role="status">{error}</div>
  {:else if busy}
    <div class="card p-5 text-fg-2" role="status">Reading frames…</div>
  {:else if !gif || !file}
    <div class="card p-5 text-fg-2">Open a GIF to split it into frames. Each frame is shown as the browser would play it (with earlier frames underneath where the GIF says so) and can be saved as PNG, or all at once in a ZIP. Nothing is uploaded.</div>
  {:else}
    <div class="grid gap-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)]">
      <ResultCard tone="primary" label={file.name} value="{gif.frames.length} {gif.frames.length === 1 ? 'frame' : 'frames'}" copy={null}
        sub="{gif.width} × {gif.height} px · {fmt(total / 1000, { max: 2 })} s · {loopText(gif.loop)}">
        <button type="button" class="btn btn-primary mt-3" disabled={!!saving} onclick={saveAll}>
          <span class="text-[18px] flex">{@html iDownload}</span>{gif.frames.length === 1 ? 'Download PNG' : 'Download all (ZIP)'}
        </button>
        {#if saving}<p class="mt-2 text-[13px] text-fg-2" aria-live="polite">{saving}</p>{/if}
        {#if saveError}<p class="mt-2 hint-error" role="status">{saveError}</p>{/if}
      </ResultCard>
      <ResultCard size="sm" label="File size" value={fmtBytes(file.size)} copy={null} sub="GIF{gif.version}" />
      <ResultCard size="sm" label="Average frame rate" value="{fmt(gif.frames.length / (total / 1000), { max: 1 })} fps" copy={null} sub="Delays under 20 ms play at 100 ms" />
    </div>

    <ul class="grid gap-3 grid-cols-[repeat(auto-fill,minmax(9rem,1fr))]" aria-label="Frames">
      {#each gif.frames.slice(0, SHOWN) as f, i (i)}
        <li class="card p-2 grid gap-2 min-w-0">
          <div role="img" aria-label="Frame {i + 1}" class="rounded-md overflow-hidden bg-[repeating-conic-gradient(var(--color-line)_0_25%,var(--color-surface)_0_50%)] bg-[length:12px_12px]">
            <canvas bind:this={canvases[i]} class="block w-full h-auto [image-rendering:pixelated]" aria-hidden="true"></canvas>
          </div>
          <div class="flex items-center justify-between gap-2 text-[13px]">
            <span class="min-w-0"><span class="font-medium">#{i + 1}</span> <span class="text-fg-2 tabular">{f.delay} ms</span></span>
            <button type="button" class="btn btn-ghost btn-sm !px-2" aria-label="Download frame {i + 1} as PNG" onclick={() => saveOne(i)}>
              <span class="text-[15px] flex">{@html iDownload}</span>
            </button>
          </div>
        </li>
      {/each}
    </ul>
    {#if gif.frames.length > SHOWN}<p class="hint">Showing the first {SHOWN} frames. The ZIP contains all {gif.frames.length}.</p>{/if}
  {/if}
</div>
