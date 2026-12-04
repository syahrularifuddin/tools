<script lang="ts">
  import PdfOpen from '../pdf-viewer/PdfOpen.svelte';
  import NumberInput from '../../components/NumberInput.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import DataTable from '../../components/DataTable.svelte';
  import Range from '../../components/Range.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum, fmtPercent } from '../../lib/num';
  import { makeCanvas } from '../../lib/files';
  import { renderPage, pageSize, destroy, errorMessage, type Opened, type PdfDoc } from '../pdf-viewer/pdfjs';
  import { diffStats, diffImage, overall, compareScale, type PageResult } from './logic';

  let { slug, initial = [] }: { slug: string; initial?: File[] } = $props();
  const s = toolState(slug, { view: 'side', opacity: 50, page: '1' });

  type Side = { doc: PdfDoc; name: string };
  let A = $state.raw<Side | null>(null);
  let B = $state.raw<Side | null>(null);
  let rows = $state.raw<PageResult[]>([]);
  let progress = $state(0);
  let error = $state('');
  let boxW = $state(0);
  let cvA = $state<HTMLCanvasElement>();
  let cvB = $state<HTMLCanvasElement>();
  let cvO = $state<HTMLCanvasElement>();

  const maxPages = $derived(Math.max(A?.doc.numPages ?? 0, B?.doc.numPages ?? 0));
  const pageN = $derived.by(() => { const n = parseNum(s.page); return Number.isInteger(n) && n >= 1 && n <= maxPages ? n : 0; });
  const sum = $derived(overall(rows));

  function take(which: 'A' | 'B', o: Opened) {
    const old = which === 'A' ? A : B;
    const side = { doc: o.doc, name: o.file.name };
    if (which === 'A') A = side; else B = side;
    s.page = '1'; error = '';
    destroy(old?.doc);
  }

  function drop(which: 'A' | 'B') {
    const old = which === 'A' ? A : B;
    if (which === 'A') A = null; else B = null;
    runSeq++; error = '';
    destroy(old?.doc);
  }

  const same = (x: { width: number; height: number }, y: { width: number; height: number }) =>
    Math.abs(x.width - y.width) < 1 && Math.abs(x.height - y.height) < 1;

  /** Both pages rendered `w` pixels wide; the second is stretched to the first's size if they differ. */
  async function pair(a: Side, b: Side, n: number, w: number) {
    const sa = n <= a.doc.numPages ? await pageSize(a.doc, n) : null;
    const sb = n <= b.doc.numPages ? await pageSize(b.doc, n) : null;
    const ca = sa ? await renderPage(a.doc, n, w / sa.width) : null;
    let cb = sb ? await renderPage(b.doc, n, w / sb.width) : null;
    if (ca && cb && (cb.width !== ca.width || cb.height !== ca.height)) {
      const { canvas, ctx } = makeCanvas(ca.width, ca.height);
      ctx.drawImage(cb, 0, 0, ca.width, ca.height);
      cb = canvas;
    }
    return { ca, cb, sameSize: !!(sa && sb && same(sa, sb)) };
  }
  const pixels = (c: HTMLCanvasElement) => c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;

  // Page-by-page scores, at about 600 px wide.
  let runSeq = 0;
  $effect(() => {
    const a = A, b = B;
    rows = [];
    if (!a || !b) return;
    const id = ++runSeq;
    (async () => {
      const out: PageResult[] = [];
      const n = Math.max(a.doc.numPages, b.doc.numPages);
      for (let i = 1; i <= n; i++) {
        if (id !== runSeq) return;
        progress = i;
        if (i > a.doc.numPages) { out.push({ page: i, kind: 'second' }); continue; }
        if (i > b.doc.numPages) { out.push({ page: i, kind: 'first' }); continue; }
        const pw = (await pageSize(a.doc, i)).width;
        const w = Math.round(compareScale(pw) * pw);
        const p = await pair(a, b, i, w);
        out.push({ page: i, kind: 'both', fraction: diffStats(pixels(p.ca!), pixels(p.cb!)).fraction, sameSize: p.sameSize });
      }
      if (id === runSeq) rows = out;
    })().catch((e) => { if (id === runSeq) error = errorMessage(e); }).finally(() => { if (id === runSeq) progress = 0; });
  });

  // The page on screen.
  let shown = $state.raw<{ ca: HTMLCanvasElement | null; cb: HTMLCanvasElement | null } | null>(null);
  let viewSeq = 0;
  $effect(() => {
    const a = A, b = B, n = pageN;
    const w = Math.min(1600, Math.max(200, (s.view === 'side' && boxW >= 640 ? boxW / 2 - 12 : boxW) * Math.min(2, window.devicePixelRatio || 1)));
    if (!a || !b || !n) { shown = null; return; }
    const id = ++viewSeq;
    const t = setTimeout(() => {
      pair(a, b, n, Math.round(w)).then((p) => { if (id === viewSeq) shown = p; }).catch((e) => { if (id === viewSeq) error = errorMessage(e); });
    }, 60);
    return () => clearTimeout(t);
  });

  function put(c: HTMLCanvasElement | undefined, src: HTMLCanvasElement | null) {
    if (!c) return;
    c.width = src?.width ?? 1; c.height = src?.height ?? 1;
    if (src) c.getContext('2d')!.drawImage(src, 0, 0);
  }

  $effect(() => {
    const p = shown, view = s.view, op = s.opacity / 100;
    if (!p) return;
    if (view === 'side') { put(cvA, p.ca); put(cvB, p.cb); return; }
    const base = p.ca ?? p.cb;
    if (!cvO || !base) return;
    put(cvO, base);
    const ctx = cvO.getContext('2d')!;
    if (!p.ca || !p.cb) return;
    if (view === 'overlay') { ctx.globalAlpha = op; ctx.drawImage(p.cb, 0, 0); ctx.globalAlpha = 1; return; }
    const img = ctx.createImageData(base.width, base.height);
    diffImage(pixels(p.ca), pixels(p.cb), img.data);
    ctx.putImageData(img, 0, 0);
  });

  function label(r: PageResult): string {
    if (r.kind !== 'both') return r.kind === 'first' ? 'Only in first PDF' : 'Only in second PDF';
    if (r.fraction === 0) return r.sameSize ? 'Identical' : 'Same content, different page size';
    return `${r.fraction < 0.0001 ? '< 0.01 %' : fmtPercent(r.fraction)} different${r.sameSize ? '' : ' (page sizes differ)'}`;
  }
  const tableRows = $derived(rows.map((r) => ({ page: String(r.page), result: label(r) })));
  const csvRows = $derived(rows.map((r) => ({ page: r.page, result: r.kind === 'both' ? r.fraction : r.kind === 'first' ? 'only in first' : 'only in second' })));
  const missing = (side: 'first' | 'second') => `No page ${pageN} in the ${side} PDF`;
</script>

<div class="grid gap-6">
  <div class="card p-5 grid gap-4 md:grid-cols-2">
    <PdfOpen {initial} label="First PDF" onopen={(o) => take('A', o)} onclear={() => drop('A')} compact />
    <PdfOpen label="Second PDF" onopen={(o) => take('B', o)} onclear={() => drop('B')} compact />
    {#if !A || !B}
      <p class="text-sm text-fg-2 md:col-span-2">Open two versions of a document. Every page is drawn in this tab and compared pixel by pixel; you get a difference score per page, and can view them side by side, overlaid, or with the changes in red. Nothing is uploaded.</p>
    {/if}
  </div>

  {#if A && B}
    {#if error}<p class="hint-error" role="alert">{error}</p>{/if}
    <div class="grid gap-6 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:items-start">
      <div class="grid gap-4 min-w-0">
        {#if progress}
          <div class="card p-5 text-sm text-fg-2" role="status">Comparing page {progress} of {maxPages}…</div>
        {:else if rows.length}
          <ResultCard tone="primary" label="Overall difference" value={sum.fraction === 0 ? 'Identical' : fmtPercent(sum.fraction)}
            sub="{sum.differing} of {sum.total} pages differ" copy={null} />
          <DataTable caption="Page by page" columns={[{ key: 'page', label: 'Page', align: 'right' }, { key: 'result', label: 'Result' }]}
            rows={tableRows} {csvRows} filename="pdf-comparison.csv" maxHeight="22rem" />
        {/if}
      </div>

      <div class="grid gap-4 min-w-0">
        <div class="card p-5 grid gap-4 sm:grid-cols-[8rem_minmax(0,1fr)] sm:items-end">
          <NumberInput label="Page" bind:value={s.page} integer min={1} max={maxPages} hint="of {maxPages}" />
          <Segmented label="View" bind:value={s.view} options={[{ value: 'side', label: 'Side by side' }, { value: 'overlay', label: 'Overlay' }, { value: 'diff', label: 'Differences' }]} />
          {#if s.view === 'overlay'}
            <div class="sm:col-span-2"><Range label="Second PDF opacity" bind:value={s.opacity} min={0} max={100} suffix="%" /></div>
          {:else if s.view === 'diff'}
            <p class="hint sm:col-span-2">Red marks pixels that differ; everything else is shown faded.</p>
          {/if}
        </div>
        <div bind:clientWidth={boxW} class="min-w-0">
          {#if pageN}
            {#if s.view === 'side'}
              <div class="grid gap-3 sm:grid-cols-2">
                {#each [{ c: 'A', n: A.name, has: !!shown?.ca, miss: missing('first') }, { c: 'B', n: B.name, has: !!shown?.cb, miss: missing('second') }] as side (side.c)}
                  <figure class="grid gap-1 min-w-0">
                    <figcaption class="text-xs text-fg-2 truncate">{side.n}</figcaption>
                    {#if side.c === 'A'}
                      <canvas bind:this={cvA} class="w-full h-auto border border-line bg-surface {side.has ? '' : 'hidden'}" role="img" aria-label="Page {pageN} of the first PDF"></canvas>
                    {:else}
                      <canvas bind:this={cvB} class="w-full h-auto border border-line bg-surface {side.has ? '' : 'hidden'}" role="img" aria-label="Page {pageN} of the second PDF"></canvas>
                    {/if}
                    {#if shown && !side.has}<p class="text-sm text-fg-2 card p-4">{side.miss}</p>{/if}
                  </figure>
                {/each}
              </div>
            {:else}
              <canvas bind:this={cvO} class="w-full h-auto border border-line bg-surface" role="img"
                aria-label="Page {pageN}, {s.view === 'overlay' ? 'second PDF over the first' : 'differences in red'}"></canvas>
              {#if shown && (!shown.ca || !shown.cb)}<p class="text-sm text-fg-2 mt-2">{missing(shown.ca ? 'second' : 'first')}; showing the page that exists.</p>{/if}
            {/if}
          {/if}
        </div>
      </div>
    </div>
  {/if}
</div>
