<script lang="ts">
  import PdfOpen from '../pdf-viewer/PdfOpen.svelte';
  import NumberInput from '../../components/NumberInput.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum, fmt } from '../../lib/num';
  import { fmtBytes, makeCanvas, canvasToBlob } from '../../lib/files';
  import { downloadBlob } from '../../lib/download';
  import { toast } from '../../lib/clipboard';
  import { iCopy, iDownload } from '../../lib/icons';
  import { renderPage, pageSize, destroy, errorMessage, type Opened, type PdfDoc } from '../pdf-viewer/pdfjs';
  import { pageFileName, dpiScale } from '../pdf-viewer/logic';
  import { clampRegion, rectFrom, cropPixels, isWholePage, type Region } from './logic';

  let { slug, initial = [] }: { slug: string; initial?: File[] } = $props();
  const s = toolState(slug, { page: '1', dpi: '150', x: '0', y: '0', w: '', h: '' });

  let doc = $state.raw<PdfDoc | null>(null);
  let name = $state('');
  let dims = $state({ width: 0, height: 0 });
  let boxW = $state(0);
  let preview = $state<HTMLCanvasElement>();
  let out = $state.raw<{ blob: Blob; canvas: HTMLCanvasElement; w: number; h: number; file: string } | null>(null);
  let shot = $state<HTMLCanvasElement>();
  let busy = $state(false);
  let error = $state('');

  const total = $derived(doc?.numPages ?? 0);
  const pageN = $derived.by(() => { const n = parseNum(s.page); return Number.isInteger(n) && n >= 1 && n <= total ? n : 0; });
  const pageErr = $derived(doc && !pageN ? `Enter a page from 1 to ${total}` : '');
  const num = (v: string) => (v.trim() === '' ? undefined : parseNum(v));
  const region = $derived<Region>(clampRegion({ x: num(s.x), y: num(s.y), w: num(s.w), h: num(s.h) }, dims.width, dims.height));
  const dispScale = $derived(dims.width ? Math.min(1.5, Math.max(120, boxW) / dims.width) : 1);

  function onclear() {
    const old = doc; doc = null; out = null; full = null; error = ''; destroy(old);
  }
  function onopen(o: Opened) {
    const old = doc;
    doc = o.doc; name = o.file.name; error = '';
    s.page = '1'; reset();
    destroy(old);
  }
  function reset() { s.x = '0'; s.y = '0'; s.w = ''; s.h = ''; }

  $effect(() => {
    const d = doc, n = pageN;
    if (!d || !n) return;
    pageSize(d, n).then((sz) => { if (d === doc && n === pageN) dims = sz; }).catch(() => {});
  });

  // Preview of the page to select on.
  let chain: Promise<unknown> = Promise.resolve();
  let seq = 0;
  $effect(() => {
    const d = doc, n = pageN, sc = dispScale, c = preview;
    if (!d || !n || !c || !dims.width) return;
    const id = ++seq;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    chain = chain.then(async () => { if (id === seq) await renderPage(d, n, sc * dpr, { canvas: c }).catch(() => {}); });
  });

  // Full-resolution render, cached per page and DPI; the crop is cut from it.
  let full: { key: string; canvas: HTMLCanvasElement } | null = null;
  let outSeq = 0;
  $effect(() => {
    const d = doc, n = pageN, dpi = Number(s.dpi), r = region, file = name;
    if (!d || !n || !dims.width) { out = null; return; }
    const id = ++outSeq;
    const t = setTimeout(async () => {
      busy = true;
      try {
        const key = `${n}@${dpi}`;
        if (full?.key !== key) full = { key, canvas: await renderPage(d, n, dpiScale(dpi)) };
        if (id !== outSeq || d !== doc) return;
        const src = full.canvas;
        const px = cropPixels(r, src.width / dims.width, src.width, src.height);
        const { canvas, ctx } = makeCanvas(px.w, px.h);
        ctx.drawImage(src, px.x, px.y, px.w, px.h, 0, 0, px.w, px.h);
        const blob = await canvasToBlob(canvas, 'image/png');
        const whole = isWholePage(r, dims.width, dims.height);
        if (id === outSeq) out = { blob, canvas, w: px.w, h: px.h, file: pageFileName(file, n, total, 'png').replace(/\.png$/, whole ? '.png' : '-region.png') };
      } catch (e) { if (id === outSeq) error = errorMessage(e); }
      finally { if (id === outSeq) busy = false; }
    }, 200);
    return () => clearTimeout(t);
  });
  $effect(() => { void doc; full = null; });
  // Result preview drawn on a canvas (no object URL needed).
  $effect(() => {
    const o = out, c = shot;
    if (!o || !c) return;
    c.width = o.w; c.height = o.h;
    c.getContext('2d')?.drawImage(o.canvas, 0, 0);
  });

  // Drag to select, in points.
  let drag: { x: number; y: number } | null = null;
  function at(e: PointerEvent): { x: number; y: number } {
    const b = (e.currentTarget as HTMLElement).getBoundingClientRect();
    return {
      x: Math.min(dims.width, Math.max(0, ((e.clientX - b.left) / b.width) * dims.width)),
      y: Math.min(dims.height, Math.max(0, ((e.clientY - b.top) / b.height) * dims.height)),
    };
  }
  function setRegion(r: Region) { s.x = fmt(r.x, { max: 1, group: false }); s.y = fmt(r.y, { max: 1, group: false }); s.w = fmt(r.w, { max: 1, group: false }); s.h = fmt(r.h, { max: 1, group: false }); }
  function down(e: PointerEvent) { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); drag = at(e); }
  function move(e: PointerEvent) {
    if (!drag) return;
    const p = at(e);
    const r = rectFrom(drag.x, drag.y, p.x, p.y);
    if (r.w >= 2 && r.h >= 2) setRegion(r);
  }
  function up() { drag = null; }

  async function copy() {
    if (!out) return;
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': out.blob })]);
      toast('Image copied');
    } catch { toast('This browser could not copy the image; download it instead.'); }
  }
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <PdfOpen {initial} {onopen} {onclear} />
    {#if doc}
      <NumberInput label="Page" bind:value={s.page} integer min={1} max={total} error={pageErr} hint="of {total}" />
      <Segmented label="Resolution" bind:value={s.dpi} options={[{ value: '72', label: '72 dpi' }, { value: '150', label: '150 dpi' }, { value: '300', label: '300 dpi' }, { value: '600', label: '600 dpi' }]} />
      <div class="grid grid-cols-2 gap-3">
        <NumberInput label="Left" bind:value={s.x} suffix="pt" min={0} />
        <NumberInput label="Top" bind:value={s.y} suffix="pt" min={0} />
        <NumberInput label="Width" bind:value={s.w} suffix="pt" allowEmpty placeholder="to edge" min={0} />
        <NumberInput label="Height" bind:value={s.h} suffix="pt" allowEmpty placeholder="to edge" min={0} />
      </div>
      <p class="hint">Drag on the page to select an area, or type it in points (72 pt = 1 inch) from the top-left corner. The page is {fmt(dims.width, { max: 1 })} × {fmt(dims.height, { max: 1 })} pt.</p>
      <button type="button" class="btn btn-secondary btn-sm justify-self-start" onclick={reset}>Select whole page</button>
    {:else}
      <p class="text-sm text-fg-2">Open a PDF, pick a page and drag over the part you want. You get a sharp PNG at the resolution you choose, to copy or download. Everything happens in this tab.</p>
    {/if}
  </div>

  <div class="grid gap-4 min-w-0">
    {#if doc && pageN}
      <!-- Measure an unpadded inner box: the padded card would feed its own padding back into the preview width. -->
      <div class="card p-3 bg-subtle min-w-0"><div class="min-w-0" bind:clientWidth={boxW}>
        <div class="relative mx-auto touch-none select-none cursor-crosshair overflow-hidden" style:width="{dims.width * dispScale}px" style:height="{dims.height * dispScale}px"
          role="presentation" onpointerdown={down} onpointermove={move} onpointerup={up} onpointercancel={up}>
          <canvas bind:this={preview} class="absolute inset-0 w-full h-full bg-surface" role="img" aria-label="Page {pageN} preview"></canvas>
          <div class="absolute border-2 border-primary pointer-events-none shadow-[0_0_0_9999px_rgb(0_0_0/0.35)]" aria-hidden="true"
            style:left="{(region.x / dims.width) * 100}%" style:top="{(region.y / dims.height) * 100}%"
            style:width="{(region.w / dims.width) * 100}%" style:height="{(region.h / dims.height) * 100}%"></div>
        </div>
      </div></div>
      <div class="card p-5 grid gap-3" aria-live="polite">
        {#if error}<p class="hint-error" role="alert">{error}</p>{/if}
        {#if out}
          <div class="flex flex-wrap items-baseline justify-between gap-2">
            <p class="text-sm"><span class="font-medium break-all">{out.file}</span> <span class="text-fg-2 tabular">· {out.w} × {out.h} px · {fmtBytes(out.blob.size)}</span></p>
            {#if busy}<span class="text-xs text-fg-3">Updating…</span>{/if}
          </div>
          <canvas bind:this={shot} role="img" aria-label="Screenshot of the selected area" class="max-h-80 w-auto max-w-full justify-self-start border border-line bg-surface"></canvas>
          <div class="flex flex-wrap gap-2">
            <button type="button" class="btn btn-primary" onclick={() => out && downloadBlob(out.blob, out.file)}><span class="text-[18px] flex">{@html iDownload}</span>Download PNG</button>
            <button type="button" class="btn btn-secondary" onclick={copy}><span class="text-[18px] flex">{@html iCopy}</span>Copy image</button>
          </div>
        {:else}
          <p class="text-sm text-fg-2">Rendering…</p>
        {/if}
      </div>
    {/if}
  </div>
</div>
