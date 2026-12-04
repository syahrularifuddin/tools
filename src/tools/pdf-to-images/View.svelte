<script lang="ts">
  import PdfOpen from '../pdf-viewer/PdfOpen.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import NumberInput from '../../components/NumberInput.svelte';
  import TextField from '../../components/TextField.svelte';
  import BlobImg from '../../components/BlobImg.svelte';
  import Range from '../../components/Range.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum } from '../../lib/num';
  import { canvasToBlob, downloadFiles, fmtBytes } from '../../lib/files';
  import { downloadBlob } from '../../lib/download';
  import { iDownload } from '../../lib/icons';
  import { renderPage, destroy, errorMessage, pageSize, type Opened, type PdfDoc } from '../pdf-viewer/pdfjs';
  import { parsePageRange, dpiScale, pageFileName } from '../pdf-viewer/logic';
  import { FORMATS, asFormat, outputSize, validateDpi, MIN_DPI, MAX_DPI } from './logic';

  let { slug, format = 'png', initial = [] }: { slug: string; format?: string; initial?: File[] } = $props();
  const s = toolState(slug, { format: asFormat(format), dpi: '150', quality: 85, range: '' });

  let doc = $state.raw<PdfDoc | null>(null);
  let name = $state('');
  let first = $state<{ width: number; height: number } | null>(null);
  type Out = { name: string; blob: Blob; w: number; h: number };
  let outs = $state.raw<Out[]>([]);
  let doneKey = $state('');
  let progress = $state<{ done: number; total: number } | null>(null);
  let error = $state('');
  let stop = false;

  const fmt = $derived(FORMATS[asFormat(s.format)]);
  const dpi = $derived(parseNum(s.dpi));
  const dpiError = $derived(validateDpi(dpi));
  const range = $derived(doc ? parsePageRange(s.range, doc.numPages) : null);
  const size = $derived(first && !dpiError ? outputSize(first.width, first.height, dpi) : null);
  const key = $derived(`${s.format}|${s.dpi}|${s.quality}|${s.range}|${name}`);
  const total = $derived(outs.reduce((a, o) => a + o.blob.size, 0));

  function onclear() {
    stop = true; destroy(doc); doc = null; name = ''; outs = []; error = ''; progress = null; first = null;
  }
  async function onopen(o: Opened) {
    stop = true;
    await destroy(doc);
    doc = o.doc; name = o.file.name; outs = []; error = ''; progress = null;
    first = await pageSize(o.doc, 1);
  }

  async function convert() {
    if (!doc || !range?.pages || dpiError) return;
    const pages = range.pages, d = doc, f = fmt, scale = dpiScale(dpi), q = s.quality / 100, k = key;
    stop = false; error = ''; outs = [];
    progress = { done: 0, total: pages.length };
    const list: Out[] = [];
    try {
      for (const n of pages) {
        if (stop) break;
        const canvas = await renderPage(d, n, scale);
        const blob = await canvasToBlob(canvas, f.mime, f.lossy ? q : undefined);
        list.push({ name: pageFileName(name, n, d.numPages, f.ext), blob, w: canvas.width, h: canvas.height });
        canvas.width = canvas.height = 0; // free the pixels now, not at the next GC
        progress = { done: list.length, total: pages.length };
      }
      if (!stop) { outs = list; doneKey = k; }
    } catch (e) {
      error = errorMessage(e);
    } finally {
      progress = null;
    }
  }

  const PREVIEWS = 24;
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <PdfOpen {initial} {onopen} {onclear} />
    <Segmented label="Image format" bind:value={s.format}
      options={Object.entries(FORMATS).map(([value, f]) => ({ value, label: f.label }))} />
    <NumberInput label="Resolution (DPI)" bind:value={s.dpi} min={MIN_DPI} max={MAX_DPI} suffix="dpi"
      hint={size ? `Page 1 becomes ${size.width} × ${size.height} px${size.capped ? ' (reduced to stay under 40 megapixels)' : ''}. 150 suits screens, 300 suits print.` : '72 is screen size, 150 suits screens, 300 suits print.'} />
    {#if fmt.lossy}
      <Range label="Quality" bind:value={s.quality} min={10} max={100} suffix="%" hint="Lower is smaller with more blur around text." />
    {/if}
    <TextField label="Pages" bind:value={s.range} placeholder="All pages" error={range?.error ?? ''}
      hint="Leave empty for all pages, or e.g. 1-3, 5, 8-, odd, even." />
    <div class="flex flex-wrap gap-2">
      <button type="button" class="btn btn-primary" disabled={!doc || !!dpiError || !range?.pages || !!progress} onclick={convert}>Convert pages</button>
      {#if progress}<button type="button" class="btn btn-secondary" onclick={() => (stop = true)}>Stop</button>{/if}
    </div>
  </div>

  <div class="grid gap-4 min-w-0">
    {#if progress}
      <div class="card p-5 grid gap-2" role="status">
        <p class="text-sm">Rendering page {progress.done + 1} of {progress.total}…</p>
        <progress class="w-full accent-primary" max={progress.total} value={progress.done} aria-label="Conversion progress"></progress>
      </div>
    {:else if error}
      <div class="card p-5 text-fg-2" role="alert">{error}</div>
    {:else if outs.length}
      <div class="card p-5 grid gap-3" aria-live="polite">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <p class="text-sm"><span class="font-semibold">{outs.length} image{outs.length === 1 ? '' : 's'}</span> · {fmtBytes(total)}</p>
          <button type="button" class="btn btn-primary btn-sm" onclick={() => downloadFiles(outs.map((o) => ({ name: o.name, data: o.blob })), `${name.replace(/\.pdf$/i, '') || 'document'}-images.zip`)}>
            <span class="text-[16px] flex">{@html iDownload}</span>{outs.length === 1 ? 'Download' : 'Download all (ZIP)'}
          </button>
        </div>
        {#if doneKey !== key}<p class="hint">Options changed. Convert again to apply them.</p>{/if}
        <ul class="grid gap-3 grid-cols-2 sm:grid-cols-3">
          {#each outs as o, i (o.name)}
            <li class="grid gap-1.5 min-w-0">
              {#if i < PREVIEWS}
                <BlobImg blob={o.blob} alt="Page image {o.name}" class="w-full h-auto rounded-md border border-line bg-white" />
              {/if}
              <div class="flex items-start justify-between gap-1">
                <div class="min-w-0 text-xs">
                  <p class="font-medium break-all">{o.name}</p>
                  <p class="text-fg-3 tabular">{o.w} × {o.h} · {fmtBytes(o.blob.size)}</p>
                </div>
                <button type="button" class="btn btn-ghost btn-icon btn-sm shrink-0" aria-label="Download {o.name}" onclick={() => downloadBlob(o.blob, o.name)}>
                  <span class="text-[16px] flex">{@html iDownload}</span>
                </button>
              </div>
            </li>
          {/each}
        </ul>
        {#if outs.length > PREVIEWS}<p class="hint">Previews show the first {PREVIEWS} pages; all {outs.length} are in the download.</p>{/if}
      </div>
    {:else}
      <div class="card p-5 grid gap-2 text-sm text-fg-2">
        <p class="font-medium text-fg">{doc ? 'Ready.' : 'Turn PDF pages into images.'}</p>
        <p>{doc ? `Choose the pages and options, then press Convert pages.` : `Choose a PDF. Each page is drawn in your browser and saved as a ${fmt.label} image; nothing is uploaded.`}</p>
        <p>Several pages download together as a ZIP.</p>
      </div>
    {/if}
  </div>
</div>
