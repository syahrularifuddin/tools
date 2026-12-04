<script lang="ts">
  import PdfOpen from '../pdf-viewer/PdfOpen.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import Range from '../../components/Range.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { canvasToBlob, fmtBytes } from '../../lib/files';
  import { downloadBlob } from '../../lib/download';
  import { iDownload } from '../../lib/icons';
  import { renderPage, pageSize, destroy, errorMessage, type Opened, type PdfDoc } from '../pdf-viewer/pdfjs';
  import { dpiScale } from '../pdf-viewer/logic';
  import { loadForEdit, dropUnreachable, deflateRawStreams, addImagePage, blobBytes, pdfBlob, pdfLib } from './pdflib';
  import { saving } from './logic';

  let { slug, initial = [] }: { slug: string; initial?: File[] } = $props();
  const s = toolState(slug, { mode: 'resave', dpi: '120', quality: 70 });

  let src = $state.raw<Opened | null>(null);
  let doc: PdfDoc | null = null;
  let out = $state.raw<{ blob: Blob; name: string; key: string } | null>(null);
  let progress = $state<{ done: number; total: number } | null>(null);
  let busy = $state(false);
  let error = $state('');
  let stop = false;

  const key = $derived(`${s.mode}|${s.dpi}|${s.quality}`);
  const result = $derived(src && out ? saving(src.file.size, out.blob.size) : null);
  const outName = (n: string) => `${n.replace(/\.pdf$/i, '') || 'document'}-compressed.pdf`;

  function onclear() {
    stop = true; destroy(doc); doc = null; src = null; out = null; error = '';
  }
  async function onopen(o: Opened) {
    stop = true;
    await destroy(doc);
    doc = o.doc; src = o; out = null; error = '';
  }

  async function compress() {
    if (!src || !doc) return;
    const o = src, d = doc, k = key;
    busy = true; stop = false; error = ''; out = null;
    try {
      let bytes: Uint8Array;
      if (s.mode === 'raster') {
        const { PDFDocument } = await pdfLib();
        const pdf = await PDFDocument.create();
        const scale = dpiScale(Number(s.dpi)), q = s.quality / 100;
        progress = { done: 0, total: d.numPages };
        for (let n = 1; n <= d.numPages; n++) {
          if (stop) return;
          const { width: w, height: h } = await pageSize(d, n); // points, rotation applied
          const canvas = await renderPage(d, n, scale);
          const jpg = await blobBytes(await canvasToBlob(canvas, 'image/jpeg', q));
          canvas.width = canvas.height = 0;
          await addImagePage(pdf, jpg, true, w, h);
          progress = { done: n, total: d.numPages };
        }
        bytes = await pdf.save({ useObjectStreams: true });
      } else {
        const pdf = await loadForEdit(o.bytes, o.password);
        await dropUnreachable(pdf);
        await deflateRawStreams(pdf);
        bytes = await pdf.save({ useObjectStreams: true, updateFieldAppearances: false });
      }
      if (src === o) out = { blob: pdfBlob(bytes), name: outName(o.file.name), key: k };
    } catch (e) {
      error = errorMessage(e);
    } finally {
      busy = false; progress = null;
    }
  }
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <PdfOpen {initial} {onopen} {onclear} />
    <Segmented label="Method" bind:value={s.mode}
      options={[{ value: 'resave', label: 'Re-save (keeps text)' }, { value: 'raster', label: 'Rasterise pages' }]} />
    {#if s.mode === 'raster'}
      <div class="rounded-lg border border-warn bg-warn-soft p-3 text-sm" role="note">
        <p class="font-semibold">Text becomes images.</p>
        <p class="mt-1">Every page is turned into a JPEG picture. Text can no longer be selected, searched, copied or read aloud, and links, bookmarks and form fields are lost. Use it for scans and image-heavy files, and keep the original.</p>
      </div>
      <Segmented label="Resolution" bind:value={s.dpi}
        options={[{ value: '72', label: '72 dpi' }, { value: '96', label: '96' }, { value: '120', label: '120' }, { value: '150', label: '150' }, { value: '200', label: '200' }]} />
      <Range label="JPEG quality" bind:value={s.quality} min={20} max={95} suffix="%" hint="60–75 is a good balance for scans." />
    {:else}
      <p class="hint">Rewrites the file with compressed object streams, packs unfiltered streams and drops unused objects. Text, links and forms stay as they are. Already-optimised PDFs may not get smaller.</p>
    {/if}
    <button type="button" class="btn btn-primary justify-self-start" disabled={!src || busy} onclick={compress}>Compress</button>
  </div>

  <div class="grid gap-4 min-w-0">
    {#if progress}
      <div class="card p-5 grid gap-2" role="status">
        <p class="text-sm">Rasterising page {Math.min(progress.done + 1, progress.total)} of {progress.total}…</p>
        <progress class="w-full accent-primary" max={progress.total} value={progress.done} aria-label="Compression progress"></progress>
        <button type="button" class="btn btn-secondary btn-sm justify-self-start" onclick={() => (stop = true)}>Stop</button>
      </div>
    {:else if busy}
      <div class="card p-5 text-sm text-fg-2" role="status">Compressing…</div>
    {:else if error}
      <div class="card p-5 text-fg-2" role="alert">{error}</div>
    {:else if out && src && result}
      <ResultCard tone="primary" label="New size" value={fmtBytes(out.blob.size)} sub="{result.summary} · original {fmtBytes(src.file.size)}" copy={null} />
      <div class="card p-5 grid gap-3">
        <p class="text-sm font-medium break-all">{out.name}</p>
        {#if !result.smaller}
          <p class="text-sm text-fg-2">This file is already compact; the new copy is not smaller, so keep the original{s.mode === 'resave' ? ' or try Rasterise pages for scans' : ''}.</p>
        {/if}
        {#if src.password}<p class="hint">The new copy has no password.</p>{/if}
        {#if out.key !== key}<p class="hint">Options changed. Press Compress again to apply them.</p>{/if}
        <button type="button" class="btn btn-secondary justify-self-start" onclick={() => out && downloadBlob(out.blob, out.name)}>
          <span class="text-[16px] flex">{@html iDownload}</span>Download compressed PDF
        </button>
      </div>
    {:else}
      <div class="card p-5 grid gap-2 text-sm text-fg-2">
        <p class="font-medium text-fg">{src ? 'Ready. Press Compress.' : 'Make a PDF smaller.'}</p>
        <p>Re-save keeps everything selectable and is safe for any PDF. Rasterise pages shrinks scans and image-heavy files by redrawing each page as a JPEG at the resolution you pick.</p>
        <p>The file is processed in this tab and never uploaded.</p>
      </div>
    {/if}
  </div>
</div>
