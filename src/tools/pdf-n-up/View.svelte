<script lang="ts">
  import PdfOpen from '../pdf-viewer/PdfOpen.svelte';
  import Output from '../pdf-organizer/Output.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import Select from '../../components/Select.svelte';
  import NumberInput from '../../components/NumberInput.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum } from '../../lib/num';
  import { renderPage, destroy, errorMessage, type Opened, type PdfDoc } from '../pdf-viewer/pdfjs';
  import { loadPdf, savePdf, pdfBlob } from '../pdf-organizer/pages';
  import { stem, plural, type OutPdf } from '../pdf-organizer/logic';
  import { PAPERS, NUP_COUNTS, asPaper, contentBox, marginsPt, mmToPt, ptToMm, visualSize, paperName, type Sides } from './logic';
  import { addMargins, cropPages, flattenForm, makeBooklet, makeNup, resizePages } from './pdf';

  let { slug, mode = 'nup', initial = [] }: { slug: string; mode?: string; initial?: File[] } = $props();
  const s = toolState(slug, {
    n: '2', paper: mode === 'resize' ? 'Letter' : 'A4', margin: '0', gap: '0', border: false, orient: 'auto',
    crop: 'manual', top: '10', right: '10', bottom: '10', left: '10', pad: '2',
  });

  const ACTION: Record<string, string> = { nup: 'Make N-up', booklet: 'Make booklet', crop: 'Crop pages', resize: 'Resize pages', margins: 'Add margins', flatten: 'Flatten form' };
  const SUFFIX: Record<string, string> = { booklet: 'booklet', crop: 'cropped', resize: 'resized', margins: 'margins', flatten: 'flattened' };
  const action = $derived(ACTION[mode] ?? ACTION.nup);

  let src = $state.raw<Opened | null>(null);
  let doc = $state.raw<PdfDoc | null>(null);
  let out = $state.raw<{ files: OutPdf[]; note: string; key: string } | null>(null);
  let progress = $state<{ done: number; total: number } | null>(null);
  let busy = $state(false);
  let error = $state('');
  let info = $state('');
  let stop = false;

  const papers = Object.keys(PAPERS).map((p) => ({ value: p, label: `${p} (${Math.round(ptToMm(PAPERS[p as keyof typeof PAPERS][0]))} × ${Math.round(ptToMm(PAPERS[p as keyof typeof PAPERS][1]))} mm)` }));
  const sides = ['top', 'right', 'bottom', 'left'] as const;
  const usesSides = $derived(mode === 'margins' || (mode === 'crop' && s.crop === 'manual'));
  const margins = $derived(marginsPt({ top: parseNum(s.top), right: parseNum(s.right), bottom: parseNum(s.bottom), left: parseNum(s.left) }));
  const num = (v: string, max: number) => { const n = parseNum(v); return Number.isFinite(n) && n >= 0 && n <= max ? n : NaN; };
  const invalid = $derived(
    (usesSides && !!margins.error) ||
    ((mode === 'nup' || mode === 'booklet') && !Number.isFinite(num(s.margin, 100))) ||
    (mode === 'nup' && !Number.isFinite(num(s.gap, 100))) ||
    (mode === 'crop' && s.crop === 'auto' && !Number.isFinite(num(s.pad, 100))),
  );
  const key = $derived(JSON.stringify(s));

  function onclear() {
    stop = true; destroy(doc); doc = null; src = null; out = null; error = ''; info = '';
  }
  async function onopen(o: Opened) {
    stop = true;
    await destroy(doc);
    doc = o.doc; src = o; out = null; error = ''; info = '';
  }

  /** Visual margins (points) of white space per page, from low-resolution renders. */
  async function autoMargins(d: PdfDoc, pad: number): Promise<(Sides | null)[]> {
    const scale = 0.5, list: (Sides | null)[] = [];
    progress = { done: 0, total: d.numPages };
    for (let n = 1; n <= d.numPages; n++) {
      if (stop) throw new Error('Stopped.');
      const c = await renderPage(d, n, scale);
      const px = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
      const m = contentBox(px, c.width, c.height);
      list.push(m && { top: Math.max(0, m.top / scale - pad), right: Math.max(0, m.right / scale - pad), bottom: Math.max(0, m.bottom / scale - pad), left: Math.max(0, m.left / scale - pad) });
      c.width = c.height = 0;
      progress = { done: n, total: d.numPages };
    }
    return list;
  }

  async function run() {
    if (!src || !doc || invalid) return;
    const o = src, d = doc, k = key, paper = PAPERS[asPaper(s.paper)];
    busy = true; stop = false; error = ''; info = ''; out = null;
    try {
      let pdf = await loadPdf(o.bytes, o.password);
      let note = '';
      let suffix = SUFFIX[mode] ?? `${s.n}-up`;
      if (mode === 'nup') {
        pdf = await makeNup(pdf, Number(s.n), paper, mmToPt(num(s.margin, 100)), mmToPt(num(s.gap, 100)), s.border);
      } else if (mode === 'booklet') {
        pdf = await makeBooklet(pdf, paper, mmToPt(num(s.margin, 100)), s.border);
        note = 'Print double-sided and flip on the short edge, then fold the stack in half.';
      } else if (mode === 'crop') {
        const per = s.crop === 'auto' ? await autoMargins(d, mmToPt(num(s.pad, 100))) : null;
        const bad = cropPages(pdf, (i) => (per ? per[i] : margins.m));
        if (bad.length) note = `${plural(bad.length, 'page')} left as they were: the margins are larger than the page.`;
        else if (per?.some((m) => !m)) note = 'Blank pages were left as they were.';
      } else if (mode === 'resize') {
        await resizePages(pdf, paper, s.orient as 'auto' | 'portrait' | 'landscape');
      } else if (mode === 'margins') {
        if (margins.m) addMargins(pdf, margins.m);
      } else {
        const n = flattenForm(pdf);
        if (!n) { info = 'This PDF has no form fields, so there is nothing to flatten.'; return; }
        note = `${plural(n, 'form field')} flattened. The values are now part of the page and can no longer be edited.`;
      }
      if (mode !== 'flatten' && mode !== 'booklet') {
        const p = pdf.getPage(0), c = p.getCropBox();
        const [w, h] = visualSize(c.width, c.height, p.getRotation().angle);
        const name = paperName(w, h);
        note = `${mode === 'nup' ? 'Sheets are' : 'Page 1 is now'} ${Math.round(ptToMm(w))} × ${Math.round(ptToMm(h))} mm${name ? ` (${name})` : ''}.${note ? ' ' + note : ''}`;
      }
      const bytes = await savePdf(pdf);
      if (src === o) out = { files: [{ name: `${stem(o.file.name)}-${suffix}.pdf`, blob: pdfBlob(bytes), pages: pdf.getPageCount() }], note, key: k };
    } catch (e) {
      if (!stop) error = errorMessage(e);
    } finally {
      busy = false; progress = null;
    }
  }
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <PdfOpen {initial} {onopen} {onclear} />
    {#if mode === 'nup'}
      <Segmented label="Pages per sheet" bind:value={s.n} options={NUP_COUNTS.map(String)} />
    {/if}
    {#if mode === 'nup' || mode === 'booklet' || mode === 'resize'}
      <Select label={mode === 'resize' ? 'New page size' : 'Sheet size'} bind:value={s.paper} options={papers} />
    {/if}
    {#if mode === 'resize'}
      <Segmented label="Orientation" bind:value={s.orient}
        options={[{ value: 'auto', label: 'As each page' }, { value: 'portrait', label: 'Portrait' }, { value: 'landscape', label: 'Landscape' }]} />
      <p class="hint">Content is scaled to fit and centred; proportions are kept, so a different shape leaves white bands.</p>
    {/if}
    {#if mode === 'nup' || mode === 'booklet'}
      <div class="grid grid-cols-2 gap-3">
        <NumberInput label="Outer margin" bind:value={s.margin} suffix="mm" min={0} max={100} />
        {#if mode === 'nup'}<NumberInput label="Gap" bind:value={s.gap} suffix="mm" min={0} max={100} />{/if}
      </div>
      <Toggle label="Draw a thin border around each page" bind:checked={s.border} />
    {/if}
    {#if mode === 'crop'}
      <Segmented label="Crop by" bind:value={s.crop} options={[{ value: 'manual', label: 'Margins' }, { value: 'auto', label: 'Trim white space' }]} />
      {#if s.crop === 'auto'}
        <NumberInput label="Padding" bind:value={s.pad} suffix="mm" min={0} max={100} hint="White space kept around the content. Each page is measured on its own." />
      {/if}
    {/if}
    {#if usesSides}
      <fieldset class="grid gap-2">
        <legend class="label">{mode === 'crop' ? 'Cut from each side' : 'Add to each side'}</legend>
        <div class="grid grid-cols-2 gap-3">
          {#each sides as side (side)}
            <NumberInput label={side[0].toUpperCase() + side.slice(1)} bind:value={s[side]} suffix="mm" min={0} max={500} />
          {/each}
        </div>
        {#if margins.error}<p class="hint-error">{margins.error}</p>{/if}
      </fieldset>
    {/if}
    {#if mode === 'crop'}
      <p class="hint">Cropping sets the visible area of each page. The trimmed content is hidden, not deleted from the file.</p>
    {:else if mode === 'flatten'}
      <p class="hint">Text boxes, check boxes and choices are drawn into the page with their current values, then the fields are removed.</p>
    {/if}
    <div class="flex flex-wrap gap-2">
      <button type="button" class="btn btn-primary" disabled={!src || busy || invalid} onclick={run}>{action}</button>
      {#if progress}<button type="button" class="btn btn-secondary" onclick={() => (stop = true)}>Stop</button>{/if}
    </div>
  </div>

  <div class="grid gap-4 min-w-0">
    {#if progress}
      <div class="card p-5 grid gap-2" role="status">
        <p class="text-sm">Measuring page {Math.min(progress.done + 1, progress.total)} of {progress.total}…</p>
        <progress class="w-full accent-primary" max={progress.total} value={progress.done} aria-label="Measuring progress"></progress>
      </div>
    {:else if busy}
      <div class="card p-5 text-sm text-fg-2" role="status">Working…</div>
    {:else if error}
      <div class="card p-5 text-fg-2" role="alert">{error}</div>
    {:else if info}
      <div class="card p-5 text-fg-2" role="status">{info}</div>
    {:else if out && src}
      <Output files={out.files} from={{ pages: doc?.numPages ?? 0, size: src.file.size }} note={out.note}
        stale={out.key !== key ? `Press ${action} again to apply them.` : ''} />
      {#if src.password}<p class="hint">The new copy has no password.</p>{/if}
    {:else}
      <div class="card p-5 grid gap-2 text-sm text-fg-2">
        <p class="font-medium text-fg">{src ? `Ready. Press ${action}.` : 'Choose a PDF to start.'}</p>
        <p>The file is processed in this tab and never uploaded.</p>
      </div>
    {/if}
  </div>
</div>
