<script lang="ts">
  import PdfOpen from '../pdf-viewer/PdfOpen.svelte';
  import NumberInput from '../../components/NumberInput.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum, fmt } from '../../lib/num';
  import { canvasToBlob, fmtBytes } from '../../lib/files';
  import { downloadBlob } from '../../lib/download';
  import { iDownload, iTrash, iPlus } from '../../lib/icons';
  import { renderPage, destroy, errorMessage, pageSize, type Opened, type PdfDoc } from '../pdf-viewer/pdfjs';
  import { dpiScale } from '../pdf-viewer/logic';
  import { loadForEdit, addImagePage, blobBytes, pdfBlob, pdfLib, dropOrphanPages } from '../pdf-compress/pdflib';
  import { rectFromDrag, toPoints, toPixels, toPercent, validateBox, pagesWithBoxes, type Box, type Size } from './logic';

  let { slug, initial = [] }: { slug: string; initial?: File[] } = $props();
  const s = toolState(slug, { dpi: '200', bx: '50', by: '55', bw: '300', bh: '35' });

  let src = $state.raw<Opened | null>(null);
  let doc = $state.raw<PdfDoc | null>(null);
  let page = $state(1);
  let dims = $state<Size | null>(null);
  let boxes = $state<Box[]>([]);
  let nextId = 1;
  let canvas = $state.raw<HTMLCanvasElement>();
  let drag = $state<{ ax: number; ay: number; bx: number; by: number } | null>(null);
  let out = $state.raw<{ blob: Blob; name: string; rasterised: number; copied: number; key: string } | null>(null);
  let busy = $state<{ done: number; total: number } | null>(null);
  let error = $state('');
  let renderError = $state('');

  const numBox = $derived({ x: parseNum(s.bx), y: parseNum(s.by), w: parseNum(s.bw), h: parseNum(s.bh) });
  const boxError = $derived(dims ? validateBox(numBox.x, numBox.y, numBox.w, numBox.h, dims) : null);
  const onPage = $derived(boxes.filter((b) => b.page === page));
  const key = $derived(JSON.stringify([boxes, s.dpi]));
  const preview = $derived(drag && dims ? rectFromDrag(drag.ax, drag.ay, drag.bx, drag.by, dims) : null);

  function onclear() {
    destroy(doc); src = null; doc = null; boxes = []; out = null; error = '';
  }
  async function onopen(o: Opened) {
    await destroy(doc);
    src = o; doc = o.doc; page = 1; boxes = []; out = null; error = '';
  }

  // Draw the current page. Renders are chained: pdf.js refuses two renders into one canvas at once.
  let chain: Promise<unknown> = Promise.resolve();
  $effect(() => {
    const d = doc, n = page;
    if (!d) return;
    chain = chain.then(async () => {
      if (d !== doc || n !== page) return;
      try {
        dims = await pageSize(d, n);
        await renderPage(d, n, Math.min(3, 1.5 * (window.devicePixelRatio || 1)), { canvas });
        renderError = '';
      } catch (e) { renderError = errorMessage(e); }
    });
  });

  function at(e: PointerEvent) {
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    return toPoints(e.clientX - r.left, e.clientY - r.top, { width: r.width, height: r.height }, dims!);
  }
  function down(e: PointerEvent) {
    if (!dims || e.button !== 0) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    const p = at(e);
    drag = { ax: p.x, ay: p.y, bx: p.x, by: p.y };
  }
  function move(e: PointerEvent) {
    if (!drag) return;
    const p = at(e);
    drag = { ...drag, bx: p.x, by: p.y };
  }
  function up() {
    if (preview) add(preview);
    drag = null;
  }
  function add(r: { x: number; y: number; w: number; h: number }) {
    boxes.push({ id: nextId++, page, ...r });
  }
  function addTyped() {
    if (!boxError) add({ x: numBox.x, y: numBox.y, w: numBox.w, h: numBox.h });
  }
  const remove = (id: number) => (boxes = boxes.filter((b) => b.id !== id));

  async function apply() {
    if (!src || !doc || !boxes.length) return;
    const o = src, d = doc, list = boxes.map((b) => ({ ...b })), k = key, scale = dpiScale(Number(s.dpi));
    const red = new Set(pagesWithBoxes(list));
    const keep = Array.from({ length: d.numPages }, (_, i) => i + 1).filter((n) => !red.has(n));
    error = ''; out = null;
    busy = { done: 0, total: red.size };
    try {
      const { PDFDocument } = await pdfLib();
      const pdf = await PDFDocument.create();
      const copied = keep.length ? await pdf.copyPages(await loadForEdit(o.bytes, o.password), keep.map((n) => n - 1)) : [];
      let ci = 0, done = 0;
      for (let n = 1; n <= d.numPages; n++) {
        if (!red.has(n)) { pdf.addPage(copied[ci++]); continue; }
        const size = await pageSize(d, n);
        const c = await renderPage(d, n, scale);
        const ctx = c.getContext('2d')!;
        ctx.fillStyle = '#000';
        for (const b of list) if (b.page === n) { const r = toPixels(b, size, c); ctx.fillRect(r.x, r.y, r.w, r.h); }
        const png = await blobBytes(await canvasToBlob(c, 'image/png'));
        c.width = c.height = 0;
        await addImagePage(pdf, png, false, size.width, size.height);
        busy = { done: ++done, total: red.size };
      }
      await dropOrphanPages(pdf);
      const bytes = await pdf.save({ useObjectStreams: true });
      if (src === o) out = { blob: pdfBlob(bytes), name: `${o.file.name.replace(/\.pdf$/i, '') || 'document'}-redacted.pdf`, rasterised: red.size, copied: keep.length, key: k };
    } catch (e) {
      error = errorMessage(e);
    } finally {
      busy = null;
    }
  }

  const n1 = (v: number) => fmt(v, { max: 1 });
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="grid gap-4 min-w-0">
    <div class="card p-5 grid gap-4">
      <PdfOpen {initial} {onopen} {onclear} />
      <div class="rounded-lg border border-line bg-subtle p-3 text-sm grid gap-1" role="note">
        <p class="font-semibold">Real redaction, not a cover-up.</p>
        <p class="text-fg-2">Every page with a box is turned into an image with the black boxes burned in, so the text, links and pictures underneath are gone from the file, not just hidden. Those pages lose selectable text. Pages without boxes are copied unchanged. Title, author and other document details are not copied.</p>
      </div>
    </div>

    {#if doc && dims}
      <div class="card p-5 grid gap-4">
        <p class="text-sm font-medium">Add a box by numbers on page {page}</p>
        <div class="grid grid-cols-2 gap-3">
          <NumberInput label="X" bind:value={s.bx} suffix="pt" />
          <NumberInput label="Y" bind:value={s.by} suffix="pt" />
          <NumberInput label="Width" bind:value={s.bw} suffix="pt" />
          <NumberInput label="Height" bind:value={s.bh} suffix="pt" />
        </div>
        <p class="hint {boxError ? 'hint-error' : ''}" aria-live="polite">{boxError ?? `Measured from the top-left corner. This page is ${n1(dims.width)} × ${n1(dims.height)} pt (72 pt = 1 inch).`}</p>
        <button type="button" class="btn btn-secondary justify-self-start" disabled={!!boxError} onclick={addTyped}>
          <span class="text-[16px] flex">{@html iPlus}</span>Add box
        </button>
      </div>

      <div class="card p-5 grid gap-3">
        <div class="flex items-center justify-between gap-2">
          <p class="text-sm font-medium">Boxes ({boxes.length})</p>
          {#if boxes.length}<button type="button" class="btn btn-ghost btn-sm" onclick={() => (boxes = [])}>Clear all</button>{/if}
        </div>
        {#if boxes.length}
          <ul class="grid gap-1 max-h-64 overflow-auto">
            {#each boxes as b, i (b.id)}
              <li class="flex items-center justify-between gap-2 rounded-md px-2 py-1 text-sm {b.page === page ? 'bg-tint' : ''}">
                <button type="button" class="text-left min-w-0 tabular hover:text-primary pointer-coarse:min-h-10" onclick={() => (page = b.page)}>
                  Page {b.page} · {n1(b.x)}, {n1(b.y)} · {n1(b.w)} × {n1(b.h)} pt
                </button>
                <button type="button" class="btn btn-ghost btn-icon btn-sm shrink-0" aria-label="Remove box {i + 1}" onclick={() => remove(b.id)}>
                  <span class="text-[16px] flex">{@html iTrash}</span>
                </button>
              </li>
            {/each}
          </ul>
        {:else}
          <p class="text-sm text-fg-2">Drag on the page to draw a box, or add one by numbers.</p>
        {/if}
        <Segmented label="Resolution of redacted pages" bind:value={s.dpi}
          options={[{ value: '150', label: '150 dpi' }, { value: '200', label: '200 dpi' }, { value: '300', label: '300 dpi' }]} />
        <button type="button" class="btn btn-primary justify-self-start" disabled={!boxes.length || !!busy} onclick={apply}>Apply redactions</button>
        {#if busy}
          <div class="grid gap-1" role="status">
            <p class="text-sm">Rasterising redacted page {Math.min(busy.done + 1, busy.total)} of {busy.total}…</p>
            <progress class="w-full accent-primary" max={busy.total} value={busy.done} aria-label="Redaction progress"></progress>
          </div>
        {:else if error}
          <p class="hint-error" role="alert">{error}</p>
        {:else if out}
          <div class="rounded-lg bg-tint p-3 grid gap-2" aria-live="polite">
            <p class="text-sm font-medium break-all">{out.name} · {fmtBytes(out.blob.size)}</p>
            <p class="text-sm text-fg-2">{out.rasterised} page{out.rasterised === 1 ? '' : 's'} rasterised, {out.copied} copied unchanged.</p>
            {#if out.key !== key}<p class="hint">Boxes changed. Apply again to include them.</p>{/if}
            <button type="button" class="btn btn-secondary btn-sm justify-self-start" onclick={() => out && downloadBlob(out.blob, out.name)}>
              <span class="text-[16px] flex">{@html iDownload}</span>Download redacted PDF
            </button>
          </div>
        {/if}
      </div>
    {/if}
  </div>

  <div class="grid gap-3 min-w-0">
    {#if doc}
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-2">
          <button type="button" class="btn btn-secondary btn-sm" disabled={page <= 1} onclick={() => page--}>Previous page</button>
          <button type="button" class="btn btn-secondary btn-sm" disabled={page >= doc.numPages} onclick={() => page++}>Next page</button>
        </div>
        <p class="text-sm text-fg-2 tabular" aria-live="polite">Page {page} of {doc.numPages} · {onPage.length} box{onPage.length === 1 ? '' : 'es'}</p>
      </div>
      {#if renderError}<p class="hint-error" role="alert">{renderError}</p>{/if}
      <div class="relative rounded-md border border-line bg-white overflow-hidden select-none">
        <canvas bind:this={canvas} class="block w-full h-auto" aria-label="Page {page} preview"></canvas>
        <div role="presentation" class="absolute inset-0 cursor-crosshair touch-none"
          onpointerdown={down} onpointermove={move} onpointerup={up} onpointercancel={() => (drag = null)}>
          {#if dims}
            {#each onPage as b (b.id)}
              {@const p = toPercent(b, dims)}
              <div class="absolute bg-black ring-1 ring-primary" style:left={p.left} style:top={p.top} style:width={p.width} style:height={p.height}></div>
            {/each}
            {#if preview}
              {@const p = toPercent(preview, dims)}
              <div class="absolute bg-black/70 outline-2 outline-dashed outline-primary" style:left={p.left} style:top={p.top} style:width={p.width} style:height={p.height}></div>
            {/if}
          {/if}
        </div>
      </div>
      <p class="hint">Drag over anything you want removed. Boxes show in black exactly as they will be burned in.</p>
    {:else}
      <div class="card p-5 grid gap-2 text-sm text-fg-2">
        <p class="font-medium text-fg">Black out parts of a PDF for good.</p>
        <p>Choose a PDF, then drag boxes over names, numbers or signatures (or type exact positions). Apply redactions builds a new PDF in this tab; nothing is uploaded.</p>
      </div>
    {/if}
  </div>
</div>
