<script lang="ts">
  import FileDrop from '../../components/FileDrop.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import NumberInput from '../../components/NumberInput.svelte';
  import Select from '../../components/Select.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { fmtBytes, loadBitmap, makeCanvas } from '../../lib/files';
  import { downloadBlob } from '../../lib/download';
  import { fmt, parseNum } from '../../lib/num';
  import { latestWorker } from '../../lib/worker';
  import { iDownload, iPause, iPlay, iTrash, iX } from '../../lib/icons';
  import { MAX_FRAMES, MAX_INPUT_PIXELS, fitRect, gifDelay, move, outputSize, repeatFor, validateDelay, validatePlays, type Fit, type Loop } from './logic';
  import type { EncodeReq } from './encode';

  let { slug, media = false }: { slug: string; media?: boolean } = $props();
  // svelte-ignore state_referenced_locally
  const s = toolState(slug, {
    width: '480', delay: media ? '1500' : '500', loop: 'forever', plays: '3',
    fit: media ? 'cover' : 'contain', bg: '#ffffff', colors: '256', shared: false,
  });

  const run = latestWorker<EncodeReq, Uint8Array>(() => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }));

  type Item = { id: number; file: File; bmp: ImageBitmap };
  let items = $state.raw<Item[]>([]);
  let nextId = 0;
  let skipped = $state('');
  let out = $state<Blob | null>(null);
  let busy = $state(false);
  let failed = $state('');

  async function add(files: File[]) {
    const bad: string[] = [];
    const added: Item[] = [];
    for (const file of files) {
      if (items.length + added.length >= MAX_FRAMES) { bad.push(`${file.name} (limit of ${MAX_FRAMES} frames)`); continue; }
      try {
        const bmp = await loadBitmap(file);
        if (bmp.width * bmp.height > MAX_INPUT_PIXELS) { bmp.close(); bad.push(`${file.name} (over 50 megapixels)`); continue; }
        added.push({ id: nextId++, file, bmp });
      } catch { bad.push(`${file.name} (not a readable image)`); }
    }
    items = [...items, ...added];
    skipped = bad.length ? `Skipped: ${bad.join(', ')}.` : '';
  }
  function remove(id: number) {
    items.find((i) => i.id === id)?.bmp.close();
    items = items.filter((i) => i.id !== id);
  }
  function clear() { for (const i of items) i.bmp.close(); items = []; skipped = ''; }

  const delay = $derived(parseNum(s.delay));
  const plays = $derived(parseNum(s.plays));
  const delayError = $derived(validateDelay(delay));
  const playsError = $derived(s.loop === 'count' ? validatePlays(plays) : null);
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

  $effect(() => {
    out = null; failed = '';
    if (!size || !rendered.length || delayError || playsError) return;
    const { w, h } = size;
    busy = true;
    run({ frames: rendered.map((f) => f.data), w, h, delay, repeat: repeatFor(s.loop as Loop, plays), colors: Number(s.colors), shared: s.shared })
      .then((bytes) => { out = new Blob([bytes as Uint8Array<ArrayBuffer>], { type: 'image/gif' }); busy = false; })
      .catch((e: Error) => { if (e.message !== 'superseded') { busy = false; failed = 'Encoding failed. Try fewer frames or a smaller width.'; } });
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

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="grid gap-4 min-w-0">
    <div class="card p-5 grid gap-4">
      <FileDrop label="Images" multiple accept="image/png,image/jpeg,image/webp,image/gif,image/bmp,image/avif" onfiles={add} hint="Frames play in the order shown; add more any time" />
      {#if skipped}<p class="hint-error" role="status">{skipped}</p>{/if}
      <div class="grid grid-cols-2 gap-4">
        <NumberInput label="Delay per frame" bind:value={s.delay} suffix="ms" min={20} max={60000} error={delayError ?? ''} />
        <NumberInput label="Width" bind:value={s.width} suffix="px" min={16} max={1000} integer hint="Height follows the first image" />
      </div>
      <div class="grid grid-cols-2 gap-4">
        <Select label="Looping" bind:value={s.loop} options={[{ value: 'forever', label: 'Loop forever' }, { value: 'once', label: 'Play once' }, { value: 'count', label: 'Play N times' }]} />
        {#if s.loop === 'count'}<NumberInput label="Plays" bind:value={s.plays} integer min={1} error={playsError ?? ''} />{/if}
      </div>
      <Segmented label="Fit" bind:value={s.fit} options={[{ value: 'contain', label: 'Fit inside' }, { value: 'cover', label: 'Fill and crop' }, { value: 'stretch', label: 'Stretch' }]} />
      <div class="grid grid-cols-2 gap-4 items-end">
        <label class="block"><span class="label">Background</span><input type="color" bind:value={s.bg} class="h-11 w-full rounded-sm border border-line-strong bg-surface p-1 cursor-pointer" /></label>
        <Select label="Colours" bind:value={s.colors} options={['256', '128', '64', '32', '16'].map((v) => ({ value: v, label: `${v} colours` }))} />
      </div>
      <Toggle label="One palette for all frames" bind:checked={s.shared} hint="Smaller file and no colour flicker between frames; per-frame palettes look better when frames differ a lot." />
    </div>

    {#if n}
      <div class="card overflow-hidden">
        <div class="flex items-center justify-between gap-3 px-4 py-2.5 border-b border-line">
          <p class="text-sm font-semibold">Frames ({n})</p>
          <button type="button" class="btn btn-ghost btn-sm" onclick={clear}><span class="text-[15px] flex">{@html iTrash}</span>Clear</button>
        </div>
        <ol class="max-h-[26rem] overflow-auto text-sm" aria-label="Frames in order">
          {#each items as it, i (it.id)}
            <li class="flex items-center gap-3 px-3 min-h-14 border-t border-line first:border-t-0">
              <span class="w-6 text-fg-3 tabular text-right shrink-0">{i + 1}</span>
              <canvas bind:this={thumbs[it.id]} class="h-10 w-14 object-contain rounded-xs bg-subtle shrink-0" aria-hidden="true"></canvas>
              <span class="flex-1 min-w-0 truncate">{it.file.name}</span>
              <button type="button" class="btn btn-ghost btn-sm !px-2 shrink-0" aria-label="Move {it.file.name} up" disabled={i === 0} onclick={() => (items = move(items, i, -1))}>↑</button>
              <button type="button" class="btn btn-ghost btn-sm !px-2 shrink-0" aria-label="Move {it.file.name} down" disabled={i === n - 1} onclick={() => (items = move(items, i, 1))}>↓</button>
              <button type="button" class="btn btn-ghost btn-sm !px-2 shrink-0" aria-label="Remove {it.file.name}" onclick={() => remove(it.id)}><span class="text-[15px] flex">{@html iX}</span></button>
            </li>
          {/each}
        </ol>
      </div>
    {/if}
  </div>

  <div class="grid gap-4 min-w-0 lg:sticky lg:top-20">
    {#if !n}
      <div class="card p-5 text-fg-2">{media ? 'Add photos or screenshots to turn them into a slideshow GIF that plays anywhere, even where video does not.' : 'Add two or more images to make an animated GIF.'} Frames are sized to the first image and encoded in this tab; nothing is uploaded.</div>
    {:else if failed}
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
  </div>
</div>
