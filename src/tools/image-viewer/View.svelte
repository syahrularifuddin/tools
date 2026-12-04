<script lang="ts">
  import FileDrop from '../../components/FileDrop.svelte';
  import { fmtBytes } from '../../lib/files';
  import { iX } from '../../lib/icons';
  import { ACCEPT } from '../image-convert/formats';
  import type { Source } from '../image-convert/image';
  import { fitView, zoomAt, zoomTo, clampPan, wrap, type View } from './logic';

  let { initial = [] }: { initial?: File[] } = $props();
  let files = $state.raw<File[]>(initial);
  let index = $state(0);
  let src = $state.raw<Source | null>(null);
  let error = $state('');
  let view = $state<View>({ scale: 1, x: 0, y: 0 });
  let vw = $state(0), vh = $state(0);
  let canvas = $state<HTMLCanvasElement>();
  let box = $state<HTMLDivElement>();

  const file = $derived(files[index] ?? null);

  // Decode the current file; the previous bitmap is closed when it is replaced.
  $effect(() => {
    const f = file;
    error = ''; src = null;
    if (!f) return;
    let live = true, opened: Source | null = null;
    import('../image-convert/image').then((m) => m.openImage(f)).then((s) => {
      if (!live) { s.close(); return; }
      opened = s; src = s; fit();
    }, (e) => { if (live) error = e instanceof Error ? e.message : 'This image could not be opened.'; });
    return () => { live = false; opened?.close(); };
  });

  // Track the viewport size.
  $effect(() => {
    if (!box) return;
    const ro = new ResizeObserver(() => { const first = !vw; vw = box!.clientWidth; vh = box!.clientHeight; if (first) fit(); });
    ro.observe(box);
    return () => ro.disconnect();
  });

  // Wheel zoom needs a non-passive listener to stop the page from scrolling.
  $effect(() => {
    if (!box) return;
    const el = box;
    const wheel = (e: WheelEvent) => {
      if (!src) return;
      e.preventDefault();
      const r = el.getBoundingClientRect();
      view = zoomAt(view, Math.exp(-e.deltaY * 0.0015), e.clientX - r.left, e.clientY - r.top);
    };
    el.addEventListener('wheel', wheel, { passive: false });
    return () => el.removeEventListener('wheel', wheel);
  });

  // Draw: the canvas is the viewport size (times device pixels), the image is placed by `view`.
  $effect(() => {
    const s = src, v = { ...view }, dpr = devicePixelRatio || 1;
    if (!canvas || !vw || !vh) return;
    canvas.width = Math.round(vw * dpr); canvas.height = Math.round(vh * dpr);
    const ctx = canvas.getContext('2d');
    if (!ctx || !s) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = v.scale < 2; // crisp pixels when zoomed far in
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(s.img, v.x, v.y, s.width * v.scale, s.height * v.scale);
  });

  function fit() { if (src && vw && vh) view = fitView(src.width, src.height, vw, vh); }
  const zoom = (k: number) => { view = zoomAt(view, k, vw / 2, vh / 2); };
  const go = (d: number) => { index = wrap(index + d, files.length); };

  let drag: { x: number; y: number; v: View } | null = null;
  function down(e: PointerEvent) { if (!src) return; box!.setPointerCapture(e.pointerId); drag = { x: e.clientX, y: e.clientY, v: { ...view } }; }
  function move(e: PointerEvent) {
    if (!drag || !src) return;
    view = clampPan({ ...drag.v, x: drag.v.x + e.clientX - drag.x, y: drag.v.y + e.clientY - drag.y }, src.width, src.height, vw, vh);
  }
  function key(e: KeyboardEvent) {
    const actions: Record<string, () => void> = {
      ArrowLeft: () => go(-1), ArrowRight: () => go(1), '+': () => zoom(1.25), '=': () => zoom(1.25), '-': () => zoom(0.8),
      '0': fit, '1': () => { view = zoomTo(view, 1, vw, vh); },
    };
    const a = actions[e.key];
    if (a) { e.preventDefault(); a(); }
  }
  function remove(i: number) {
    files = files.filter((_, k) => k !== i);
    if (index >= files.length) index = Math.max(0, files.length - 1);
  }
  const pct = $derived(`${Math.round(view.scale * 100)} %`);
</script>

<div class="grid gap-4 min-w-0">
  <FileDrop label="Images" multiple accept={ACCEPT} compact={files.length > 0} onfiles={(f) => { const start = files.length; files = [...files, ...f]; index = start; }}
    hint="Open a whole folder's worth; step through with the arrow keys." />

  {#if !files.length}
    <div class="card p-5 text-fg-2">Choose images to view them here: zoom with the mouse wheel or + and −, drag to pan, ← and → for the previous and next image. Nothing is uploaded.</div>
  {:else}
    <div class="card min-w-0 overflow-hidden">
      <div class="flex flex-wrap items-center gap-2 p-3 border-b border-line">
        <button type="button" class="btn btn-secondary btn-sm" onclick={() => go(-1)} disabled={files.length < 2}>← Previous</button>
        <span class="text-sm font-medium tabular" aria-live="polite">{index + 1} / {files.length}</span>
        <button type="button" class="btn btn-secondary btn-sm" onclick={() => go(1)} disabled={files.length < 2}>Next →</button>
        <span class="grow"></span>
        <button type="button" class="btn btn-ghost btn-sm" onclick={() => zoom(0.8)} aria-label="Zoom out">−</button>
        <span class="text-sm tabular w-14 text-center">{pct}</span>
        <button type="button" class="btn btn-ghost btn-sm" onclick={() => zoom(1.25)} aria-label="Zoom in">+</button>
        <button type="button" class="btn btn-ghost btn-sm" onclick={fit}>Fit</button>
        <button type="button" class="btn btn-ghost btn-sm" onclick={() => (view = zoomTo(view, 1, vw, vh))}>100 %</button>
      </div>
      <!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions (a pan/zoom surface: keys and pointer are its whole purpose) -->
      <div bind:this={box} role="application" tabindex="0" aria-label="Image viewer: {file?.name}. Arrow keys change image, plus and minus zoom, 0 fits."
        class="relative h-[60vh] min-h-64 bg-subtle touch-none select-none outline-offset-[-2px] focus-visible:outline-2 focus-visible:outline-primary {src ? 'cursor-grab active:cursor-grabbing' : ''}"
        onpointerdown={down} onpointermove={move} onpointerup={() => (drag = null)} onkeydown={key} ondblclick={fit}>
        <canvas bind:this={canvas} class="absolute inset-0 w-full h-full" aria-hidden="true"></canvas>
        {#if error}<p class="absolute inset-0 grid place-items-center p-6 text-center text-sm text-danger" role="status">{error}</p>
        {:else if !src}<p class="absolute inset-0 grid place-items-center text-sm text-fg-2" role="status">Opening…</p>{/if}
      </div>
      {#if file}
        <p class="px-4 py-3 text-sm text-fg-2 break-all border-t border-line"><strong class="text-fg">{file.name}</strong>{src ? ` · ${src.width} × ${src.height} px` : ''} · {fmtBytes(file.size)}</p>
      {/if}
    </div>
    {#if files.length > 1}
      <ul class="flex flex-wrap gap-2" aria-label="Opened images">
        {#each files as f, i (i)}
          <li class="flex items-center rounded-full border {i === index ? 'border-primary bg-tint' : 'border-line'}">
            <button type="button" class="pl-3 pr-1 py-1.5 pointer-coarse:min-h-11 text-[13px] max-w-48 truncate" aria-current={i === index ? 'true' : undefined} onclick={() => (index = i)}>{f.name}</button>
            <button type="button" class="btn btn-icon btn-ghost btn-sm" aria-label="Close {f.name}" onclick={() => remove(i)}><span class="text-[16px] flex" aria-hidden="true">{@html iX}</span></button>
          </li>
        {/each}
      </ul>
    {/if}
  {/if}
</div>
