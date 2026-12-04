<script lang="ts">
  // Finds the images a PDF paints (from each page's operator list), decodes them with pdf.js and
  // saves each as PNG at its stored pixel size. Everything stays in this tab.
  import { onDestroy } from 'svelte';
  import TextField from '../../components/TextField.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import BlobImg from '../../components/BlobImg.svelte';
  import PdfOpen from '../pdf-viewer/PdfOpen.svelte';
  import { destroy, errorMessage, pdfjs, type Opened, type PdfDoc } from '../pdf-viewer/pdfjs';
  import { parsePageRange } from '../pdf-viewer/logic';
  import { toolState } from '../../lib/tool-state.svelte';
  import { makeCanvas, canvasToBlob, downloadFiles, fmtBytes, baseName } from '../../lib/files';
  import { downloadBlob } from '../../lib/download';
  import { fmt } from '../../lib/num';
  import { iDownload } from '../../lib/icons';
  import { toRGBA, imageName, isTiny } from './logic';

  let { slug, initial = [] }: { slug: string; initial?: File[] } = $props();
  const s = toolState(slug, { pages: '', tiny: false });

  const MAX_IMAGES = 400;
  type Found = { key: string; page: number; index: number; width: number; height: number; blob: Blob; mask: boolean; name: string };
  type ImgObj = { width: number; height: number; bitmap?: ImageBitmap; data?: Uint8Array | Uint8ClampedArray | string; kind?: number };

  let doc: PdfDoc | null = null;
  let name = $state('');
  let total = $state(0);
  let progress = $state(0);
  let busy = $state(false);
  let failure = $state('');
  let found = $state<Found[]>([]);
  let scanned = $state(0);
  let capped = $state(false);
  let seq = 0;

  type Page = Awaited<ReturnType<PdfDoc['getPage']>>;
  /** Resolve a pdf.js object id (page objects, or common objects for ids starting with g_). */
  function getObj(page: Page, id: string): Promise<ImgObj | null> {
    const store = id.startsWith('g_') ? page.commonObjs : page.objs;
    return new Promise((resolve) => {
      const t = setTimeout(() => resolve(null), 5000);
      store.get(id, (v: ImgObj) => { clearTimeout(t); resolve(v ?? null); }, () => { clearTimeout(t); resolve(null); });
    });
  }

  async function toPng(img: ImgObj, mask: boolean): Promise<Blob | null> {
    const { width, height } = img;
    if (!(width > 0 && height > 0) || width * height > 50_000_000) return null;
    const { canvas, ctx } = makeCanvas(width, height);
    try {
      if (img.bitmap) ctx.drawImage(img.bitmap, 0, 0);
      else if (img.data && typeof img.data !== 'string') {
        const px = toRGBA(img.data, width, height, mask ? 1 : (img.kind ?? 0), mask);
        if (!px) return null;
        ctx.putImageData(new ImageData(px as Uint8ClampedArray<ArrayBuffer>, width, height), 0, 0);
      } else return null;
      return await canvasToBlob(canvas, 'image/png');
    } finally {
      canvas.width = canvas.height = 0;
    }
  }

  function onclear() {
    seq++; destroy(doc); doc = null; name = ''; total = 0; found = []; scanned = 0; failure = ''; capped = false; busy = false; progress = 0;
  }
  async function onopen(o: Opened) {
    const id = ++seq;
    await destroy(doc);
    doc = o.doc; name = o.file.name; total = o.doc.numPages;
    found = []; scanned = 0; failure = ''; capped = false; busy = true; progress = 0;
    try {
      const { OPS } = await pdfjs();
      const seen = new Set<string>();
      const out: Found[] = [];
      for (let n = 1; n <= total && !capped; n++) {
        const page = await o.doc.getPage(n);
        try {
          const ops = await page.getOperatorList();
          let index = 0;
          for (let i = 0; i < ops.fnArray.length; i++) {
            const fn = ops.fnArray[i];
            const args = ops.argsArray[i];
            let img: ImgObj | null = null, key = '', mask = false;
            if (fn === OPS.paintImageXObject || fn === OPS.paintImageXObjectRepeat) {
              key = String(args[0]);
              if (seen.has(key)) continue;
              img = await getObj(page, key);
            } else if (fn === OPS.paintInlineImageXObject) {
              key = `inline-${n}-${i}`; img = args[0];
            } else if (fn === OPS.paintImageMaskXObject) {
              mask = true; img = args[0];
              key = typeof img?.data === 'string' ? img.data : `mask-${n}-${i}`;
              if (seen.has(key)) continue;
              if (img && typeof img.data === 'string') img = await getObj(page, img.data);
            } else continue;
            seen.add(key);
            if (!img) continue;
            const blob = await toPng(img, mask).catch(() => null);
            if (id !== seq) return;
            if (!blob) continue;
            // pdf.js gives a reused image a new id on each page; identical pixels give identical PNG bytes.
            const digest = [...new Uint8Array(await crypto.subtle.digest('SHA-256', await blob.arrayBuffer()))].join(',');
            if (id !== seq) return;
            if (seen.has(digest)) continue;
            seen.add(digest);
            index++;
            out.push({ key, page: n, index, width: img.width, height: img.height, blob, mask, name: imageName(name, n, total, index) });
            if (out.length >= MAX_IMAGES) { capped = true; break; }
          }
        } finally {
          page.cleanup();
        }
        if (id !== seq) return;
        progress = n; scanned = n;
      }
      found = out;
    } catch (e) {
      if (id === seq) failure = errorMessage(e);
    } finally { if (id === seq) busy = false; }
  }
  onDestroy(() => { seq++; destroy(doc); });

  const range = $derived(total ? parsePageRange(s.pages, total) : null);
  const inRange = $derived(new Set(range?.pages ?? []));
  const shown = $derived(found.filter((f) => inRange.has(f.page) && (s.tiny || !isTiny(f.width, f.height))));
  const hiddenTiny = $derived(found.filter((f) => inRange.has(f.page) && isTiny(f.width, f.height)).length);
  const totalBytes = $derived(shown.reduce((a, f) => a + f.blob.size, 0));

  let zipping = $state(false);
  async function downloadAll() {
    zipping = true;
    try { await downloadFiles(shown.map((f) => ({ name: f.name, data: f.blob })), `${baseName(name)}-images.zip`); }
    finally { zipping = false; }
  }
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <PdfOpen {initial} {onopen} {onclear} />
    <TextField label="Pages" bind:value={s.pages} placeholder="All pages"
      hint="e.g. 1-3, 5, 8- or odd/even. Leave empty for every page." error={range?.error ?? ''} />
    <Toggle label="Include tiny images" bind:checked={s.tiny} hint="Images under 8 px on a side are usually spacers or pattern tiles." />
  </div>

  <div class="grid gap-4 min-w-0">
    {#if busy}
      <div class="card p-5 grid gap-2" role="status">
        <p class="text-sm">Checking page {progress} of {total}…</p>
        <progress class="w-full accent-primary" max={total} value={progress} aria-label="Checking pages"></progress>
      </div>
    {:else if failure}
      <div class="card p-5 text-fg-2" role="status">{failure}</div>
    {:else if !scanned}
      <div class="card p-5 grid gap-2 text-fg-2" role="status">
        <p>Choose a PDF to find the pictures inside it: photos, logos, scanned pages. Each is saved as a PNG at the pixel size stored in the file.</p>
        <p class="text-sm text-fg-3">The PDF is read in this tab; nothing is uploaded. Vector drawings (charts, shapes) are not images, so they aren't listed.</p>
      </div>
    {:else if range?.error}
      <div class="card p-5 text-fg-2" role="status">{range.error}</div>
    {:else}
      <div class="card p-4 flex flex-wrap items-center gap-3" role="status">
        <p class="text-sm mr-auto">
          {#if shown.length}
            <span class="font-semibold">{fmt(shown.length)} image{shown.length === 1 ? '' : 's'}</span> · {fmtBytes(totalBytes)} as PNG ·
          {:else}
            <span class="font-semibold">No embedded images found.</span>
          {/if}
          {fmt(scanned)} page{scanned === 1 ? '' : 's'} checked{#if !s.tiny && hiddenTiny} · {fmt(hiddenTiny)} tiny hidden{/if}
        </p>
        {#if shown.length}
          <button type="button" class="btn btn-primary btn-sm" disabled={zipping} onclick={downloadAll}>
            <span class="text-[15px] flex">{@html iDownload}</span>{shown.length === 1 ? 'Download PNG' : 'Download all as ZIP'}
          </button>
        {/if}
      </div>
      {#if capped}<p class="hint">Stopped after {MAX_IMAGES} images to keep this tab responsive.</p>{/if}
      {#if shown.length}
        <ul class="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {#each shown as f (f.key)}
            <li class="card p-2 grid gap-2 min-w-0">
              <div class="checker flex items-center justify-center rounded-md aspect-square overflow-hidden">
                <BlobImg blob={f.blob} alt="Image {f.index} from page {f.page}" class="max-w-full max-h-full object-contain" />
              </div>
              <div class="flex items-start justify-between gap-2 px-1">
                <p class="text-xs text-fg-2 min-w-0 tabular">
                  <span class="block font-medium text-fg">{f.width} × {f.height} px</span>
                  Page {f.page} · {fmtBytes(f.blob.size)}{f.mask ? ' · mask' : ''}
                </p>
                <button type="button" class="btn btn-ghost btn-icon btn-sm shrink-0" aria-label="Download image {f.index} from page {f.page}"
                  onclick={() => downloadBlob(f.blob, f.name)}><span class="text-[16px] flex">{@html iDownload}</span></button>
              </div>
            </li>
          {/each}
        </ul>
      {/if}
    {/if}
  </div>
</div>

<style>
  .checker { background: repeating-conic-gradient(var(--color-subtle) 0 25%, var(--color-surface) 0 50%) 50% / 16px 16px; }
</style>
