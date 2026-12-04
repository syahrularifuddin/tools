<script lang="ts">
  import PdfOpen from './PdfOpen.svelte';
  import Select from '../../components/Select.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import TextField from '../../components/TextField.svelte';
  import Thumb from './Thumb.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { renderPage, pageSize, destroy, errorMessage, type Opened, type PdfDoc } from './pdfjs';
  import { ZOOM_STEPS, stepZoom, fitScale, joinTextItems, findMatches, matchSpans, type TextPiece } from './logic';

  let { slug, initial = [] }: { slug: string; initial?: File[] } = $props();
  const s = toolState(slug, { zoom: 'width', thumbs: true, q: '' });

  const CSS_PER_PT = 96 / 72; // 100 % shows a page at its printed size on a 96 dpi screen

  let doc = $state.raw<PdfDoc | null>(null);
  let name = $state('');
  let page = $state(1);
  let dims = $state({ width: 0, height: 0 });
  let boxW = $state(0);
  let boxH = $state(0);
  let error = $state('');
  let cv = $state<HTMLCanvasElement>();
  let hl = $state<HTMLCanvasElement>();
  let root: HTMLDivElement;

  type PageText = { items: (TextPiece & { transform: number[]; width: number })[]; text: string; starts: number[] };
  let texts = $state.raw<PageText[] | null>(null);
  let loadingText = $state(0);
  let cur = $state(0);

  const total = $derived(doc?.numPages ?? 0);
  // CSS pixels per PDF point.
  const scale = $derived.by(() => {
    if (s.zoom === 'width' || s.zoom === 'page') return fitScale(dims.width, dims.height, Math.max(120, boxW - 32), Math.max(120, boxH - 32), s.zoom);
    const z = Number(s.zoom);
    return (Number.isFinite(z) && z > 0 ? z : 1) * CSS_PER_PT;
  });
  const zoomPct = $derived(Math.round((scale / CSS_PER_PT) * 100));
  const zoomOptions = [
    { value: 'width', label: 'Fit width' }, { value: 'page', label: 'Fit page' },
    ...ZOOM_STEPS.map((z) => ({ value: String(z), label: `${Math.round(z * 100)} %` })),
  ];

  const matches = $derived(texts && s.q.trim() ? findMatches(texts.map((t) => t.text), s.q) : []);

  function onclear() {
    const old = doc; doc = null; texts = null; error = ''; destroy(old);
  }
  async function onopen(o: Opened) {
    const old = doc;
    doc = o.doc; name = o.file.name; page = 1; texts = null; cur = 0; error = '';
    destroy(old);
  }

  function go(n: number) { if (total) page = Math.min(total, Math.max(1, Math.round(n))); }
  function zoomBy(dir: 1 | -1) { s.zoom = String(stepZoom(scale / CSS_PER_PT, dir)); }

  // Page size for fitting.
  $effect(() => {
    const d = doc, n = page;
    if (!d) return;
    pageSize(d, n).then((sz) => { if (d === doc && n === page) dims = sz; }).catch(() => {});
  });

  // Draw the current page; one render at a time per canvas, the latest request wins.
  let chain: Promise<unknown> = Promise.resolve();
  let seq = 0;
  $effect(() => {
    const d = doc, n = page, sc = scale, c = cv;
    const ms = matches, at = cur, tx = texts;
    if (!d || !c || !dims.width) return;
    const id = ++seq;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    chain = chain.then(async () => {
      if (id !== seq) return;
      try {
        await renderPage(d, n, sc * dpr, { canvas: c });
        if (id === seq) highlight(n, sc * dpr, ms, at, tx);
      } catch (e) { if (id === seq && d === doc) error = errorMessage(e); }
    });
  });

  const mul = (m: number[], n: number[]) => [
    m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3],
    m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5],
  ];

  async function highlight(n: number, px: number, ms: typeof matches, at: number, tx: PageText[] | null) {
    if (!hl || !cv || !doc) return;
    hl.width = cv.width; hl.height = cv.height;
    const ctx = hl.getContext('2d');
    if (!ctx || !tx || !ms.length) return;
    const vp = (await doc.getPage(n)).getViewport({ scale: px });
    const t = tx[n - 1];
    ms.forEach((m, i) => {
      if (m.page !== n) return;
      ctx.fillStyle = i === at ? 'rgba(255, 140, 0, 0.45)' : 'rgba(255, 214, 0, 0.4)';
      for (const sp of matchSpans(t.items, t.starts, m.start, m.end)) {
        const it = t.items[sp.item];
        const tr = mul(vp.transform, it.transform);
        const h = Math.hypot(tr[2], tr[3]);
        const w = it.width * px;
        ctx.fillRect(tr[4] + w * sp.from, tr[5] - h, w * (sp.to - sp.from), h * 1.25);
      }
    });
  }

  // Search: read every page's text once, the first time someone searches.
  $effect(() => {
    const d = doc;
    if (!d || texts || !s.q.trim() || loadingText) return;
    (async () => {
      const out: PageText[] = [];
      for (let i = 1; i <= d.numPages; i++) {
        if (d !== doc) return;
        loadingText = i;
        const tc = await (await d.getPage(i)).getTextContent();
        const items = tc.items.filter((x) => 'str' in x) as PageText['items'];
        out.push({ items, ...joinTextItems(items) });
      }
      if (d === doc) texts = out;
    })().catch(() => { error = 'The text of this PDF could not be read.'; }).finally(() => (loadingText = 0));
  });

  // New query: jump to the first match at or after the current page.
  let lastQ = '';
  $effect(() => {
    const q = s.q, ms = matches;
    if (q === lastQ || !ms.length) return;
    lastQ = q;
    const i = ms.findIndex((m) => m.page >= page);
    cur = i < 0 ? 0 : i;
    go(ms[cur].page);
  });

  function stepMatch(dir: 1 | -1) {
    if (!matches.length) return;
    cur = (cur + dir + matches.length) % matches.length;
    go(matches[cur].page);
  }

  function onkey(e: KeyboardEvent) {
    if (!doc || e.ctrlKey || e.metaKey || e.altKey) return;
    const t = e.target as HTMLElement;
    if (t !== document.body && !root.contains(t)) return;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable) return;
    const k = e.key;
    if (k === 'ArrowRight' || k === 'PageDown') go(page + 1);
    else if (k === 'ArrowLeft' || k === 'PageUp') go(page - 1);
    else if (k === 'Home') go(1);
    else if (k === 'End') go(total);
    else if (k === '+' || k === '=') zoomBy(1);
    else if (k === '-') zoomBy(-1);
    else return;
    e.preventDefault();
  }
</script>

<svelte:window onkeydown={onkey} />

<div class="grid gap-4" bind:this={root}>
  <div class="card p-5 grid gap-4">
    <PdfOpen {initial} {onopen} {onclear} />
    {#if !doc}
      <div class="text-sm text-fg-2 grid gap-1">
        <p>Open a PDF to read it here: zoom, jump between pages with thumbnails, and search its text. The file stays in this tab.</p>
        <p>Keys: <span class="kbd">←</span> <span class="kbd">→</span> or <span class="kbd">PgUp</span> <span class="kbd">PgDn</span> change page, <span class="kbd">Home</span> <span class="kbd">End</span> first and last, <span class="kbd">+</span> <span class="kbd">−</span> zoom.</p>
      </div>
    {/if}
  </div>

  {#if doc}
    <div class="card p-4 grid gap-3 sm:flex sm:flex-wrap sm:items-end">
      <div class="flex items-end gap-2">
        <button type="button" class="btn btn-secondary btn-sm" onclick={() => go(page - 1)} disabled={page <= 1}>Previous</button>
        <div class="grid gap-1">
          <label class="label" for="{slug}-page">Page</label>
          <div class="flex items-center gap-2">
            <input id="{slug}-page" class="input w-20 tabular" type="text" inputmode="numeric" value={page}
              onchange={(e) => { const n = parseInt(e.currentTarget.value, 10); if (Number.isFinite(n)) go(n); e.currentTarget.value = String(page); }} />
            <span class="text-sm text-fg-2 whitespace-nowrap">of {total}</span>
          </div>
        </div>
        <button type="button" class="btn btn-secondary btn-sm" onclick={() => go(page + 1)} disabled={page >= total}>Next</button>
      </div>
      <div class="flex items-end gap-2">
        <button type="button" class="btn btn-secondary btn-sm btn-icon" aria-label="Zoom out" onclick={() => zoomBy(-1)}>−</button>
        <Select label="Zoom" bind:value={s.zoom} options={zoomOptions} class="w-36" />
        <button type="button" class="btn btn-secondary btn-sm btn-icon" aria-label="Zoom in" onclick={() => zoomBy(1)}>+</button>
        <span class="text-sm text-fg-2 tabular pb-3 w-12">{zoomPct} %</span>
      </div>
      <div class="flex items-end gap-2 min-w-0 sm:flex-1">
        <div class="min-w-0 flex-1" role="presentation" onkeydown={(e) => { if (e.key === 'Enter') stepMatch(e.shiftKey ? -1 : 1); }}>
          <TextField label="Search text" bind:value={s.q} placeholder="Find in document" />
        </div>
        <button type="button" class="btn btn-secondary btn-sm btn-icon" aria-label="Previous match" onclick={() => stepMatch(-1)} disabled={!matches.length}>↑</button>
        <button type="button" class="btn btn-secondary btn-sm btn-icon" aria-label="Next match" onclick={() => stepMatch(1)} disabled={!matches.length}>↓</button>
      </div>
      <Toggle label="Thumbnails" bind:checked={s.thumbs} />
    </div>
    <p class="text-sm text-fg-2 -mt-1" aria-live="polite">
      {#if loadingText}Reading text, page {loadingText} of {total}…
      {:else if s.q.trim() && texts}{matches.length ? `Match ${cur + 1} of ${matches.length}${matches.length >= 5000 ? '+' : ''}` : 'No matches'}
      {:else}<span class="break-all">{name}</span>: page {page} of {total}{/if}
    </p>
    {#if error}<p class="hint-error" role="alert">{error}</p>{/if}

    <div class="grid gap-4 {s.thumbs ? 'lg:grid-cols-[140px_minmax(0,1fr)]' : ''}">
      {#if s.thumbs}
        <nav aria-label="Page thumbnails" class="card p-2 flex gap-1 overflow-x-auto lg:flex-col lg:overflow-y-auto lg:overflow-x-hidden lg:max-h-[78vh]">
          {#key doc}
            {#each { length: total } as _, i (i)}
              <Thumb {doc} n={i + 1} current={page === i + 1} onpick={go} />
            {/each}
          {/key}
        </nav>
      {/if}
      <div class="card bg-subtle overflow-auto h-[70vh] lg:h-[78vh] p-4" tabindex="0" role="region" aria-label="Page view" bind:clientWidth={boxW} bind:clientHeight={boxH}>
        <div class="relative mx-auto shadow-card" style:width="{dims.width * scale}px" style:height="{dims.height * scale}px">
          <canvas bind:this={cv} class="absolute inset-0 w-full h-full bg-surface" aria-label="Page {page} of {name}" role="img"></canvas>
          <canvas bind:this={hl} class="absolute inset-0 w-full h-full pointer-events-none" aria-hidden="true"></canvas>
        </div>
      </div>
    </div>
  {/if}
</div>
