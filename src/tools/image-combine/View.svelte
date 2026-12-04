<script lang="ts">
  import FileDrop from '../../components/FileDrop.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import NumberInput from '../../components/NumberInput.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import { onDestroy } from 'svelte';
  import { keepMoveFocus } from '../../lib/move-focus';
  import { canvasToBlob, fmtBytes } from '../../lib/files';
  import { downloadBlob } from '../../lib/download';
  import { parseNum, fmtPercent } from '../../lib/num';
  import { iDownload, iX } from '../../lib/icons';
  import Preview from '../image-convert/Preview.svelte';
  import Range from '../../components/Range.svelte';
  import { ACCEPT, MAX_PIXELS } from '../image-convert/formats';
  import { openImage, type Source } from '../image-convert/image';
  import ColorInput from '../../components/ColorInput.svelte';
  import { FONTS } from '../social-image-maker/logic';
  import { makeCanvas, scaled } from '../image-border/draw';
  import { combineLayout, ellipsize, limitScale, scaleLayout, textOn, MAX_ITEMS, type Align, type Mode, type Options } from './logic';

  type State = {
    layout: string; match: boolean; align: string; cols: string; fit: string; cell: string; labels: boolean;
    gap: number; pad: number; background: string; transparent: boolean; format: string;
  };
  let { s, sheet, base, initial = [] }: { s: State; sheet: boolean; base: string; initial?: File[] } = $props();

  /** src is the decoded image, downscaled to fit the memory budget; w × h is its full size (used for the layout). */
  type Item = { id: number; file: File; src: Source | null; w: number; h: number; error: string };
  let items = $state.raw<Item[]>([]);
  let nextId = 1;
  let out = $state.raw<{ blob: Blob; name: string; w: number; h: number } | null>(null);
  let error = $state('');
  let notice = $state('');
  let busy = $state(false);

  function patch(id: number, p: Partial<Item>) { items = items.map((it) => (it.id === id ? { ...it, ...p } : it)); }
  const alive = (id: number) => items.some((x) => x.id === id);
  // One image is decoded at a time and then shrunk so all of them together stay near the output limit
  // (the output never has more than MAX_PIXELS, so no tile needs more on average).
  // ponytail: images added in earlier batches keep their larger share; re-decode on add if memory matters more.
  let queue = Promise.resolve();
  async function load(id: number, file: File) {
    if (!alive(id)) return;
    let src: Source | null = null;
    try {
      src = await openImage(file);
      const { width: w, height: h } = src, k = Math.min(1, Math.sqrt(MAX_PIXELS / items.length / (w * h)));
      if (k < 1) {
        const small = scaled(src, null, w * k, h * k);
        src.close();
        src = { img: small, width: small.width, height: small.height, format: src.format, close: () => { small.width = 0; } };
      }
      if (alive(id)) patch(id, { src, w, h }); else src.close();
    } catch (e) {
      src?.close();
      patch(id, { error: e instanceof Error ? e.message : 'This image could not be opened.' });
    }
  }
  function add(files: File[]) {
    const room = MAX_ITEMS - items.length;
    notice = files.length > room ? `Up to ${MAX_ITEMS} images can be combined; ${files.length - Math.max(0, room)} were not added.` : '';
    const fresh = files.slice(0, Math.max(0, room)).map((file) => ({ id: nextId++, file, src: null, w: 0, h: 0, error: '' }));
    items = [...items, ...fresh];
    for (const it of fresh) queue = queue.then(() => load(it.id, it.file));
  }
  function remove(i: number) { items[i].src?.close(); items = items.filter((_, j) => j !== i); notice = ''; }
  let moved = $state('');
  function move(e: Event, i: number, d: number) {
    const next = [...items];
    [next[i], next[i + d]] = [next[i + d], next[i]];
    items = next;
    moved = `Moved ${next[i + d].file.name} to position ${i + d + 1}`;
    keepMoveFocus(e, d < 0);
  }
  onDestroy(() => items.forEach((it) => it.src?.close()));
  add(initial);

  const mode = $derived((sheet ? 'sheet' : s.layout) as Mode);
  const vertical = $derived(mode === 'vertical');
  const ready = $derived(items.filter((it) => it.src));
  const png = $derived(s.format !== 'jpeg');
  const bg = $derived(png && s.transparent ? null : s.background);
  const plan = $derived.by(() => {
    const o: Options = {
      mode, match: s.match, align: s.align as Align, cols: parseNum(s.cols), fit: s.fit === 'cover' ? 'cover' : 'contain',
      cell: parseNum(s.cell), labels: s.labels, gap: s.gap, pad: s.pad,
    };
    const l = combineLayout(ready.map((it) => ({ w: it.w, h: it.h })), o);
    const k = limitScale(l.W, l.H);
    return { l: scaleLayout(l, k), k };
  });

  // Draw and encode shortly after the inputs stop changing.
  $effect(() => {
    const { l } = plan, list = ready, fill = bg, fmt = png ? 'png' : 'jpeg', name = `${base}.${png ? 'png' : 'jpg'}`;
    if (!list.length) { out = null; busy = false; return; }
    busy = true;
    let live = true;
    const t = setTimeout(async () => {
      try {
        const { canvas, ctx } = makeCanvas(l.W, l.H);
        if (fill) { ctx.fillStyle = fill; ctx.fillRect(0, 0, l.W, l.H); }
        for (const tile of l.tiles) {
          const it = list[tile.i], f = it.src!.width / it.w, c = tile.crop;
          const part = scaled(it.src!, c ? { x: c.x * f, y: c.y * f, w: c.w * f, h: c.h * f } : null, tile.w, tile.h);
          ctx.drawImage(part, tile.x, tile.y);
          part.width = 0;
        }
        ctx.fillStyle = textOn(fill ?? '#ffffff');
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        for (const lb of l.labels) {
          ctx.font = `500 ${lb.size}px ${FONTS.sans}`;
          const text = ellipsize(list[lb.i].file.name, lb.w - lb.size, (x) => ctx.measureText(x).width);
          ctx.fillText(text, lb.x + lb.w / 2, lb.y + lb.size * 0.9);
        }
        const blob = await canvasToBlob(canvas, `image/${fmt}`, 0.92);
        canvas.width = 0;
        if (live) { out = { blob, name, w: l.W, h: l.H }; error = ''; }
      } catch (e) { if (live) error = e instanceof Error ? e.message : 'The images could not be combined.'; }
      if (live) busy = false;
    }, 250);
    return () => { live = false; clearTimeout(t); };
  });
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-start">
  <div class="grid gap-4 min-w-0">
    <FileDrop label="Images" multiple accept={ACCEPT} onfiles={add} compact hint="Add more; they join the end of the list." />
    {#if notice}<p class="hint-error" role="status">{notice}</p>{/if}
    {#if !items.length}
      <div class="card p-5 text-fg-2">Add images to combine them.</div>
    {:else if error}
      <div class="card p-5 text-fg-2" role="status">{error}</div>
    {:else if out}
      {@const o = out}
      <div class="card p-4 grid gap-3 min-w-0">
        <div class="rounded-md bg-subtle grid place-items-center min-h-40 p-2 overflow-hidden">
          <Preview blob={o.blob} label="Preview of {o.name}" class="max-h-[520px] max-w-full w-auto h-auto" />
        </div>
        <div class="rounded-lg border border-primary/20 bg-tint p-4 grid gap-1" aria-live="polite">
          <p class="text-[13px] font-medium text-fg-2 break-all">{o.name}</p>
          <p class="text-2xl font-bold text-primary tabular">{o.w} × {o.h}<span class="ml-2 text-base font-semibold text-fg-2">· {fmtBytes(o.blob.size)}</span></p>
          <p class="text-[13px] text-fg-2">{ready.length} {ready.length === 1 ? 'image' : 'images'}{busy ? ' · updating…' : ''}{plan.k < 1 ? ` · scaled to ${fmtPercent(plan.k, 0)} to stay within the browser's canvas limit` : ''}</p>
          <div class="mt-2"><button type="button" class="btn btn-primary btn-sm" onclick={() => downloadBlob(o.blob, o.name)}><span class="text-[16px] flex" aria-hidden="true">{@html iDownload}</span>Download {o.name}</button></div>
        </div>
      </div>
    {:else}
      <div class="card p-5 text-fg-2" role="status">{ready.length ? 'Combining…' : 'Opening…'}</div>
    {/if}
  </div>

  <div class="grid gap-4 min-w-0">
    <div class="card p-5 grid gap-4">
      {#if !sheet}
        <Segmented label="Layout" bind:value={s.layout} options={[{ value: 'vertical', label: 'Top to bottom' }, { value: 'horizontal', label: 'Side by side' }, { value: 'grid', label: 'Grid' }]} />
      {/if}
      {#if mode === 'vertical' || mode === 'horizontal'}
        <Toggle label={vertical ? 'Match the first image’s width' : 'Match the first image’s height'} bind:checked={s.match} hint="Off keeps every image at its own size." />
        {#if !s.match}
          <Segmented label="Align" bind:value={s.align} options={vertical
            ? [{ value: 'start', label: 'Left' }, { value: 'center', label: 'Centre' }, { value: 'end', label: 'Right' }]
            : [{ value: 'start', label: 'Top' }, { value: 'center', label: 'Middle' }, { value: 'end', label: 'Bottom' }]} />
        {/if}
      {:else}
        <NumberInput label="Columns" bind:value={s.cols} integer min={1} max={20} />
        {#if mode === 'grid'}
          <Segmented label="Fit in cells" bind:value={s.fit} options={[{ value: 'contain', label: 'Whole image' }, { value: 'cover', label: 'Fill and crop' }]} />
          <p class="hint">Cells take the size of the first image.</p>
        {:else}
          <NumberInput label="Thumbnail size" bind:value={s.cell} suffix="px" integer min={32} max={1024} />
          <Toggle label="File names under thumbnails" bind:checked={s.labels} />
        {/if}
      {/if}
      <Range label="Gap" bind:value={s.gap} min={0} max={200} suffix=" px" />
      <Range label="Padding" bind:value={s.pad} min={0} max={200} suffix=" px" hint="Space around the outside." />
      <Segmented label="Format" bind:value={s.format} options={[{ value: 'png', label: 'PNG' }, { value: 'jpeg', label: 'JPEG' }]} />
      {#if png}<Toggle label="Transparent background" bind:checked={s.transparent} />{/if}
      {#if bg}<ColorInput label="Background" bind:value={s.background} />{/if}
    </div>

    {#if items.length}
      <div class="card min-w-0">
        <p class="text-sm font-semibold px-4 py-3 border-b border-line">Order</p>
        <p class="sr-only" aria-live="polite">{moved}</p>
        <ul class="divide-y divide-line max-h-96 overflow-auto">
          {#each items as it, i (it.id)}
            <li class="flex items-center gap-1 px-4 py-2">
              <span class="w-6 shrink-0 text-sm text-fg-3 tabular">{i + 1}</span>
              <span class="min-w-0 flex-1">
                <span class="block truncate text-sm font-medium">{it.file.name}</span>
                <span class="block text-xs tabular {it.error ? 'text-danger' : 'text-fg-2'}">{it.error || (it.src ? `${it.w} × ${it.h}` : 'Opening…')}</span>
              </span>
              <button type="button" class="btn btn-icon btn-ghost btn-sm" aria-label="Move {it.file.name} up" disabled={i === 0} onclick={(e) => move(e, i, -1)}><span aria-hidden="true">↑</span></button>
              <button type="button" class="btn btn-icon btn-ghost btn-sm" aria-label="Move {it.file.name} down" disabled={i === items.length - 1} onclick={(e) => move(e, i, 1)}><span aria-hidden="true">↓</span></button>
              <button type="button" class="btn btn-icon btn-ghost btn-sm" aria-label="Remove {it.file.name}" onclick={() => remove(i)}><span class="text-[18px] flex" aria-hidden="true">{@html iX}</span></button>
            </li>
          {/each}
        </ul>
      </div>
    {/if}
  </div>
</div>
