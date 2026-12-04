<script lang="ts">
  import PdfOpen from '../pdf-viewer/PdfOpen.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import NumberInput from '../../components/NumberInput.svelte';
  import TextField from '../../components/TextField.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import Output from '../pdf-organizer/Output.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum } from '../../lib/num';
  import { renderPage, destroy, errorMessage, type Opened } from '../pdf-viewer/pdfjs';
  import { inkRatio, plural, stem, type OutPdf } from '../pdf-organizer/logic';
  import { buildFromPlan, loadPdf, savePdf, pdfBlob } from '../pdf-organizer/pages';
  import { BLANK_LIMITS, asOp, compactRanges, outputsFor, MAX_COPIES, type OpInput } from './logic';

  let { slug, op: opProp = 'extract', initial = [] }: { slug: string; op?: string; initial?: File[] } = $props();
  const op = asOp(opProp);
  const s = toolState(slug, {
    pages: op === 'extract' ? '1' : '', angle: '90', copies: '1', where: 'after', rest: true,
    which: 'odd', mode: 'each', every: '2', ranges: '1-2, 3-', blank: 'strict',
  }, () => { out = null; error = ''; scan = ''; });

  const BUTTON = {
    extract: 'Extract pages', delete: 'Delete pages', reorder: 'Reorder pages', rotate: 'Rotate pages', duplicate: 'Duplicate pages',
    reverse: 'Reverse order', 'odd-even': 'Extract pages', 'delete-blank': 'Remove pages', split: 'Split',
  }[op];
  const FIELD: Partial<Record<typeof op, { label: string; hint: string; placeholder: string }>> = {
    extract: { label: 'Pages to extract', hint: 'In the order you want them, e.g. 1-3, 5, 8-, odd, even.', placeholder: 'e.g. 1-3, 5' },
    delete: { label: 'Pages to delete', hint: 'e.g. 2, 4-6, 9- (to the end), odd, even.', placeholder: 'e.g. 2, 4-6' },
    'delete-blank': { label: 'Pages to remove', hint: 'Type them, or press Find blank pages to fill this in.', placeholder: 'e.g. 2, 7' },
    reorder: { label: 'New page order', hint: 'e.g. 3, 1, 2 or 5-1 for backwards.', placeholder: 'e.g. 3, 1, 2' },
    rotate: { label: 'Pages to rotate', hint: 'Leave empty for every page, or e.g. 1, 3-4, even.', placeholder: 'All pages' },
    duplicate: { label: 'Pages to duplicate', hint: 'Leave empty for every page, or e.g. 1, 3-4.', placeholder: 'All pages' },
  };
  const field = FIELD[op];

  let src = $state.raw<Opened | null>(null);
  let out = $state.raw<{ files: OutPdf[]; key: string } | null>(null);
  let busy = $state(false);
  let progress = $state<{ done: number; total: number; what: string } | null>(null);
  let error = $state('');
  let scan = $state('');
  let stop = false;

  const input = $derived<OpInput>({
    pages: s.pages, angle: Number(s.angle), copies: parseNum(s.copies), where: s.where === 'end' ? 'end' : 'after', rest: s.rest,
    which: s.which === 'even' ? 'even' : 'odd', mode: s.mode === 'every' || s.mode === 'ranges' ? s.mode : 'each', every: parseNum(s.every), ranges: s.ranges,
  });
  const total = $derived(src?.doc.numPages ?? 0);
  const res = $derived(src ? outputsFor(op, total, stem(src.file.name), input) : null);
  const key = $derived(JSON.stringify(input));
  // Errors show on the input they are about; an empty required field just keeps the button disabled.
  const errOn = (f: string) => (src && res?.field === f && !(f === 'pages' && !s.pages.trim()) ? res.error ?? '' : '');

  function onclear() {
    stop = true; destroy(src?.doc); src = null; out = null; error = ''; scan = '';
  }
  async function onopen(o: Opened) {
    stop = true;
    await destroy(src?.doc);
    src = o; out = null; error = ''; scan = '';
  }

  async function run() {
    if (!src || !res?.outputs) return;
    const o = src, k = key, outputs = res.outputs;
    busy = true; error = ''; out = null; stop = false;
    try {
      const pdf = await loadPdf(o.bytes, o.password);
      const files: OutPdf[] = [];
      for (const x of outputs) {
        if (outputs.length > 1) progress = { done: files.length, total: outputs.length, what: 'Writing file' };
        const doc = await buildFromPlan([pdf], x.plan);
        files.push({ name: x.name, blob: pdfBlob(await savePdf(doc)), pages: x.plan.length });
      }
      if (src === o) out = { files, key: k };
    } catch (e) {
      error = errorMessage(e);
    } finally {
      busy = false; progress = null;
    }
  }

  async function findBlank() {
    if (!src) return;
    const d = src.doc, limit = BLANK_LIMITS[s.blank === 'scan' ? 'scan' : 'strict'];
    const blank: number[] = [];
    stop = false; scan = ''; error = '';
    try {
      for (let n = 1; n <= d.numPages; n++) {
        if (stop) return;
        progress = { done: n - 1, total: d.numPages, what: 'Checking page' };
        const canvas = await renderPage(d, n, 0.5);
        const px = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height).data;
        canvas.width = canvas.height = 0;
        if (inkRatio(px) <= limit) blank.push(n);
      }
      s.pages = compactRanges(blank);
      scan = blank.length ? `Found ${plural(blank.length, 'blank page')}: ${s.pages}.` : 'No blank pages found.';
    } catch (e) {
      error = errorMessage(e);
    } finally {
      progress = null;
    }
  }
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <PdfOpen {initial} {onopen} {onclear} />
    {#if op === 'split'}
      <Segmented label="Split into" bind:value={s.mode}
        options={[{ value: 'each', label: 'Single pages' }, { value: 'every', label: 'Every N pages' }, { value: 'ranges', label: 'Ranges' }]} />
      {#if s.mode === 'every'}
        <NumberInput label="Pages per file" bind:value={s.every} min={1} integer error={errOn('every')} />
      {:else if s.mode === 'ranges'}
        <TextField label="Ranges" bind:value={s.ranges} placeholder="e.g. 1-3, 4-6, 7-"
          hint="Each comma-separated range becomes its own file." error={errOn('ranges')} />
      {/if}
    {:else if op === 'odd-even'}
      <Segmented label="Keep" bind:value={s.which} options={[{ value: 'odd', label: 'Odd pages (1, 3, 5…)' }, { value: 'even', label: 'Even pages (2, 4, 6…)' }]} />
    {:else if field}
      <TextField label={field.label} bind:value={s.pages} placeholder={field.placeholder} hint={field.hint} error={errOn('pages')} />
    {/if}
    {#if op === 'reorder'}
      <Toggle label="Add pages I didn't list at the end" bind:checked={s.rest} hint="Off: pages you leave out are dropped." />
    {:else if op === 'rotate'}
      <Segmented label="Rotate by" bind:value={s.angle}
        options={[{ value: '90', label: '90° right' }, { value: '180', label: '180°' }, { value: '270', label: '90° left' }]} />
    {:else if op === 'duplicate'}
      <NumberInput label="Copies of each page" bind:value={s.copies} min={1} max={MAX_COPIES} integer error={errOn('copies')} />
      <Segmented label="Put copies" bind:value={s.where} options={[{ value: 'after', label: 'Right after the page' }, { value: 'end', label: 'At the end' }]} />
    {:else if op === 'delete-blank'}
      <Segmented label="Blank means" bind:value={s.blank} options={[{ value: 'strict', label: 'No marks at all' }, { value: 'scan', label: 'Nearly white (scans)' }]} />
      <div class="flex flex-wrap items-center gap-2">
        <button type="button" class="btn btn-secondary btn-sm" disabled={!src || !!progress || busy} onclick={findBlank}>Find blank pages</button>
        {#if scan}<p class="text-sm text-fg-2" role="status">{scan}</p>{/if}
      </div>
    {/if}
    <div class="flex flex-wrap gap-2">
      <button type="button" class="btn btn-primary" disabled={!src || !res?.outputs || busy || !!progress} onclick={run}>{BUTTON}</button>
      {#if progress}<button type="button" class="btn btn-secondary" onclick={() => (stop = true)}>Stop</button>{/if}
    </div>
    {#if src && res?.error && !res.field}<p class="hint-error" role="alert">{res.error}</p>{/if}
  </div>

  <div class="grid gap-4 min-w-0">
    {#if progress}
      <div class="card p-5 grid gap-2" role="status">
        <p class="text-sm">{progress.what} {Math.min(progress.done + 1, progress.total)} of {progress.total}…</p>
        <progress class="w-full accent-primary" max={progress.total} value={progress.done} aria-label="Progress"></progress>
      </div>
    {:else if busy}
      <div class="card p-5 text-sm text-fg-2" role="status">Working…</div>
    {:else if error}
      <div class="card p-5 text-fg-2" role="alert">{error}</div>
    {:else if out && src}
      <Output files={out.files} from={{ pages: total, size: src.file.size }} zipName="{stem(src.file.name)}-split.zip"
        stale={out.key !== key ? `Press ${BUTTON} again to apply them.` : ''}
        note={src.password ? 'The new file has no password.' : ''} />
    {:else}
      <div class="card p-5 grid gap-2 text-sm text-fg-2">
        {#if src && res?.outputs}
          <p class="font-medium text-fg">Ready.</p>
          <p>{res.outputs.length > 1 ? `This makes ${res.outputs.length} files.` : `The new PDF will have ${plural(res.outputs[0].plan.length, 'page')} (now ${total}).`} Press {BUTTON}.</p>
        {:else}
          <p class="font-medium text-fg">{src ? 'Choose the pages.' : 'Open a PDF to start.'}</p>
          <p>Page numbers are as they appear in the file: page 1 is the first page.</p>
        {/if}
        <p>Everything runs in this tab; the file is never uploaded.</p>
      </div>
    {/if}
  </div>
</div>
