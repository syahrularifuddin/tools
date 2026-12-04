<script lang="ts">
  import PdfOpen from '../pdf-viewer/PdfOpen.svelte';
  import Output from '../pdf-organizer/Output.svelte';
  import TextField from '../../components/TextField.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { fmtBytes } from '../../lib/files';
  import { destroy, errorMessage, pageSize, type Opened, type PdfDoc } from '../pdf-viewer/pdfjs';
  import { loadPdf, savePdf, pdfBlob } from '../pdf-organizer/pages';
  import { stem, type OutPdf } from '../pdf-organizer/logic';
  import { ptToMm, paperName } from '../pdf-n-up/logic';
  import { TEXT_FIELDS, DATE_FIELDS, LABELS, parsePdfDate, toLocalInput, fromLocalInput, readInfo, pdfVersion, type TextField as TF } from './logic';
  import { writeInfo, stripMetadata } from './pdf';

  let { slug, mode = 'edit', initial = [] }: { slug: string; mode?: string; initial?: File[] } = $props();
  // Every value here comes from the file, so none of it is tool state (never in links or storage). Reset re-reads the file.
  toolState(slug, {}, () => { if (facts) fill(); });

  type Facts = { info: Record<string, string>; version: string; pages: number; size: string; encrypted: boolean; xmp: boolean; form: boolean };
  let src = $state.raw<Opened | null>(null);
  let doc = $state.raw<PdfDoc | null>(null);
  let facts = $state.raw<Facts | null>(null);
  let vals = $state<Record<string, string>>({});
  let out = $state.raw<{ files: OutPdf[]; note: string } | null>(null);
  let busy = $state(false);
  let error = $state('');

  const strip = $derived(mode === 'strip');
  const action = $derived(strip ? 'Remove metadata' : 'Save changes');
  const dateErrors = $derived(Object.fromEntries(DATE_FIELDS.map((k) => [k, vals[k] && !fromLocalInput(vals[k]) ? 'Enter a full date and time.' : ''])));
  const invalid = $derived(Object.values(dateErrors).some(Boolean));
  const found = $derived(facts ? [
    ...TEXT_FIELDS.filter((k) => facts!.info[k]).map((k) => ({ k: LABELS[k], v: facts!.info[k] })),
    ...DATE_FIELDS.filter((k) => facts!.info[k]).map((k) => ({ k: LABELS[k], v: parsePdfDate(facts!.info[k])?.toLocaleString() ?? facts!.info[k] })),
    ...(facts.xmp ? [{ k: 'XMP metadata', v: 'present (may repeat the fields above, plus editing history)' }] : []),
  ] : []);

  function fill() {
    const f = facts!;
    vals = Object.fromEntries([
      ...TEXT_FIELDS.map((k) => [k, f.info[k]]),
      ...DATE_FIELDS.map((k) => [k, toLocalInput(parsePdfDate(f.info[k]))]),
    ]);
    out = null;
  }

  function onclear() {
    destroy(doc); doc = null; src = null; out = null; error = ''; facts = null;
  }
  async function onopen(o: Opened) {
    await destroy(doc);
    doc = o.doc; src = o; out = null; error = ''; facts = null;
    try {
      const { info, metadata } = await o.doc.getMetadata();
      const raw = info as Record<string, unknown>;
      const p = await pageSize(o.doc, 1);
      const paper = paperName(p.width, p.height);
      facts = {
        info: readInfo(raw), version: pdfVersion(raw), pages: o.doc.numPages,
        size: `${Math.round(ptToMm(p.width))} × ${Math.round(ptToMm(p.height))} mm${paper ? ` (${paper})` : ''} · ${Math.round(p.width)} × ${Math.round(p.height)} pt`,
        encrypted: typeof raw.EncryptFilterName === 'string', xmp: !!metadata, form: raw.IsAcroFormPresent === true,
      };
      fill();
    } catch (e) { error = errorMessage(e); }
  }

  async function run() {
    if (!src || !facts || invalid) return;
    const o = src;
    busy = true; error = ''; out = null;
    try {
      const pdf = await loadPdf(o.bytes, o.password);
      let note: string, suffix: string;
      if (strip) {
        const r = await stripMetadata(pdf);
        const parts = [...r.info, ...(r.xmp ? ['XMP'] : []), ...(r.pageXmp ? [`page XMP (${r.pageXmp})`] : []), ...(r.pieceInfo ? ['app data'] : [])];
        note = parts.length ? `Removed: ${parts.join(', ')}. No metadata left.` : 'This PDF carried no document metadata. No metadata left.';
        suffix = 'no-metadata';
      } else {
        const text = Object.fromEntries(TEXT_FIELDS.map((k) => [k, vals[k] ?? ''])) as Record<TF, string>;
        const r = await writeInfo(pdf, text, fromLocalInput(vals.CreationDate ?? ''), fromLocalInput(vals.ModDate ?? ''));
        note = `Title: ${text.Title.trim() || '(none)'}. ${r.xmpRemoved ? 'The old XMP copy of the metadata was removed so viewers show these values.' : ''}`;
        suffix = 'edited';
      }
      const bytes = await savePdf(pdf);
      if (src === o) out = { files: [{ name: `${stem(o.file.name)}-${suffix}.pdf`, blob: pdfBlob(bytes), pages: pdf.getPageCount() }], note };
    } catch (e) {
      error = errorMessage(e);
    } finally { busy = false; }
  }
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <PdfOpen {initial} {onopen} {onclear} />
    {#if facts && !strip}
      {#each TEXT_FIELDS as k (k)}
        <TextField label={LABELS[k]} bind:value={vals[k]} placeholder="Empty" />
      {/each}
      <div class="grid gap-3 sm:grid-cols-2">
        {#each DATE_FIELDS as k (k)}
          <TextField label={LABELS[k]} type="datetime-local" bind:value={vals[k]} error={dateErrors[k]} />
        {/each}
      </div>
      <p class="hint">Leave a field empty to remove it. Keywords are saved as you type them.</p>
    {:else if strip}
      <p class="hint">Removes the document information (title, author, subject, keywords, software, dates), XMP metadata for the document and its pages, and private app data. Page content, images and their own embedded details are not changed.</p>
    {/if}
    <button type="button" class="btn btn-primary justify-self-start" disabled={!facts || busy || invalid} onclick={run}>{action}</button>
  </div>

  <div class="grid gap-4 min-w-0">
    {#if busy}
      <div class="card p-5 text-sm text-fg-2" role="status">Saving…</div>
    {:else if error}
      <div class="card p-5 text-fg-2" role="alert">{error}</div>
    {:else if out && src}
      <Output files={out.files} from={{ pages: facts?.pages ?? 0, size: src.file.size }} note={out.note} />
      {#if src.password}<p class="hint">The new copy has no password.</p>{/if}
    {/if}
    {#if facts && src}
      <div class="card p-5 grid gap-3 text-sm">
        <h2 class="font-semibold">{strip ? 'Metadata found' : 'About this file'}</h2>
        <dl class="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1.5">
          {#if strip}
            {#each found as f (f.k)}
              <dt class="text-fg-2">{f.k}</dt><dd class="break-words">{f.v}</dd>
            {:else}
              <dt class="text-fg-2">Metadata</dt><dd>None found</dd>
            {/each}
          {:else}
            <dt class="text-fg-2">Pages</dt><dd class="tabular">{facts.pages}</dd>
            <dt class="text-fg-2">Page 1 size</dt><dd class="tabular">{facts.size}</dd>
            <dt class="text-fg-2">PDF version</dt><dd>{facts.version || 'Unknown'}</dd>
            <dt class="text-fg-2">File size</dt><dd class="tabular">{fmtBytes(src.file.size)}</dd>
            <dt class="text-fg-2">Password</dt><dd>{facts.encrypted ? 'Encrypted' : 'None'}</dd>
            <dt class="text-fg-2">Form fields</dt><dd>{facts.form ? 'Yes' : 'No'}</dd>
            <dt class="text-fg-2">XMP metadata</dt><dd>{facts.xmp ? 'Yes (replaced by your values when you save)' : 'No'}</dd>
          {/if}
        </dl>
      </div>
    {:else if !src}
      <div class="card p-5 text-sm text-fg-2">Choose a PDF to start. It is read in this tab and never uploaded.</div>
    {/if}
  </div>
</div>
