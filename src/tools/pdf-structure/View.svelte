<script lang="ts">
  import { onMount } from 'svelte';
  import type { Snippet } from 'svelte';
  import FileDrop from '../../components/FileDrop.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import DataTable from '../../components/DataTable.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import PdfOpen from '../pdf-viewer/PdfOpen.svelte';
  import { openPdf, destroy, errorMessage, PdfError, type Opened, type PdfDoc } from '../pdf-viewer/pdfjs';
  import { toolState } from '../../lib/tool-state.svelte';
  import { fmtBytes } from '../../lib/files';
  import { downloadBlob } from '../../lib/download';
  import { iDownload } from '../../lib/icons';
  import Tree from './Tree.svelte';
  import { inspect, type Report, type Section, type Attachment } from './inspect';
  import { paperName, groupSizes, pageList, ptToMm, ptToIn, num, printSummary, sizeBreakdown, type ColorModel } from './logic';

  let { slug, focus = '', initial = [] }: { slug: string; focus?: string; initial?: File[] } = $props();
  const s = toolState(slug, { unit: 'mm' });

  const ALL: Section[] = ['overview', 'pages', 'version', 'fonts', 'colors', 'attachments', 'size', 'objects'];
  const sections = $derived<Section[]>(focus && focus !== 'count' ? [focus as Section] : ALL);
  const all = $derived(sections.length > 1);

  let current: PdfDoc | null = null;
  let file = $state<{ name: string; size: number; pages: number } | null>(null);
  let report = $state<Report | null>(null);
  let busy = $state('');
  let error = $state('');
  let seq = 0;

  function onclear() {
    seq++; destroy(current); current = null; file = null; report = null; error = ''; busy = '';
  }
  async function onopen(o: Opened) {
    const id = ++seq;
    await destroy(current);
    current = o.doc;
    file = { name: o.file.name, size: o.file.size, pages: o.doc.numPages };
    report = null; error = ''; busy = 'Inspecting…';
    try {
      const r = await inspect(o, new Set(sections), (m) => { if (id === seq) busy = m; });
      if (id === seq) report = r;
    } catch (e) {
      if (id === seq) error = `This PDF could not be fully inspected: ${errorMessage(e)}`;
    } finally { if (id === seq) busy = ''; }
  }

  /* ---------- page counter (several files) ---------- */
  type CountRow = { key: string; name: string; size: number; pages: number | null; note: string };
  let counts = $state<CountRow[]>([]);
  let counting = $state(false);
  onMount(() => { if (focus === 'count' && initial.length) countFiles(initial); });

  async function countFiles(files: File[]) {
    const id = ++seq;
    counting = true;
    counts = files.map((f, i) => ({ key: `${i}-${f.name}`, name: f.name, size: f.size, pages: null, note: 'Waiting…' }));
    for (let i = 0; i < files.length; i++) {
      if (id !== seq) return;
      try {
        const doc = await openPdf(await files[i].arrayBuffer());
        counts[i] = { ...counts[i], pages: doc.numPages, note: '' };
        await destroy(doc);
      } catch (e) {
        counts[i] = { ...counts[i], note: e instanceof PdfError && e.code === 'password' ? 'Password-protected: open it in the PDF Inspector to count' : errorMessage(e) };
      }
    }
    if (id === seq) counting = false;
  }
  const total = $derived(counts.reduce((a, r) => a + (r.pages ?? 0), 0));
  const counted = $derived(counts.filter((r) => r.pages !== null).length);

  /* ---------- formatting ---------- */
  const plural = (n: number, w: string) => `${n.toLocaleString('en-US')} ${w}${n === 1 ? '' : 's'}`;
  const date = (d: Date | null) => (d ? new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(d) : '—');
  const yesNo = (b: boolean) => (b ? 'Yes' : 'No');
  const dims = (w: number, h: number) => (s.unit === 'in' ? `${num(ptToIn(w))} × ${num(ptToIn(h))} in` : `${num(ptToMm(w), 1)} × ${num(ptToMm(h), 1)} mm`);
  const MODEL: Record<ColorModel, string> = { gray: 'Grey', rgb: 'RGB', cmyk: 'CMYK', spot: 'Spot colour', lab: 'Lab', pattern: 'Pattern', other: 'Other' };

  const groups = $derived(report?.pages ? groupSizes(report.pages) : []);
  const sizeRows = $derived(report?.size && file ? sizeBreakdown(report.size.parts, file.size) : []);
  const unembedded = $derived(report?.fonts?.filter((f) => f.embedded === 'No') ?? []);

  function save(a: Attachment) {
    try { downloadBlob(new Blob([a.data() as Uint8Array<ArrayBuffer>]), a.name); }
    catch { error = `${a.name} could not be extracted (its compression is not supported here).`; }
  }
</script>

{#snippet section(title: string, open: boolean, body: Snippet)}
  {#if all}
    <details class="card group" {open}>
      <summary class="cursor-pointer select-none px-5 py-4 text-base font-semibold rounded-lg hover:bg-subtle">{title}</summary>
      <div class="grid gap-4 px-5 pb-5">{@render body()}</div>
    </details>
  {:else}
    <div class="grid gap-4">{@render body()}</div>
  {/if}
{/snippet}

{#if focus === 'count'}
  <div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
    <div class="card p-5 grid gap-3">
      <FileDrop label="PDF files" accept="application/pdf,.pdf" multiple onfiles={countFiles} hint="One or many PDFs, up to 500 pages each." />
      <p class="hint">Files are opened in this tab only to count their pages.</p>
    </div>
    <div class="grid gap-4 min-w-0">
      {#if counts.length}
        <ResultCard tone="primary" label="Total pages" value={plural(total, 'page')}
          sub={counting ? `Counting… ${counted} of ${counts.length} files` : `in ${plural(counted, 'file')}${counted < counts.length ? ` (${counts.length - counted} could not be read)` : ''}`} copy={String(total)} />
        <DataTable caption="Pages per file" filename="pdf-page-counts.csv"
          columns={[{ key: 'name', label: 'File' }, { key: 'pages', label: 'Pages', align: 'right' }, { key: 'size', label: 'Size', align: 'right' }, { key: 'note', label: 'Note' }]}
          rows={counts.map((r) => ({ name: r.name, pages: r.pages === null ? '—' : r.pages.toLocaleString('en-US'), size: fmtBytes(r.size), note: r.note }))}
          csvRows={counts.map((r) => ({ name: r.name, pages: r.pages ?? '', size: r.size, note: r.note }))} />
      {:else}
        <div class="card p-5 text-fg-2">Choose one or more PDFs to see how many pages each has and the total across all of them.</div>
      {/if}
    </div>
  </div>
{:else}
  <div class="grid gap-6">
    <div class="card p-5 grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-start">
      <PdfOpen {initial} {onopen} {onclear} />
      {#if focus === 'pages' || all}
        <Segmented label="Show sizes in" bind:value={s.unit} options={[{ value: 'mm', label: 'Millimetres' }, { value: 'in', label: 'Inches' }]} />
      {/if}
    </div>

    {#if busy}<p class="text-sm text-fg-2" role="status">{busy}</p>{/if}
    {#if error}<p class="hint-error" role="alert">{error}</p>{/if}

    {#if !report && !busy}
      <div class="card p-5 text-fg-2">
        {#if focus === 'pages'}Choose a PDF to list every page's size in points, millimetres and inches, with the paper name (A4, Letter…) and rotation.
        {:else if focus === 'version'}Choose a PDF to see its PDF version, the PDF/A or PDF/X standard it claims, and how it is saved (linearized, encrypted, object streams).
        {:else if focus === 'fonts'}Choose a PDF to list its fonts: name, type, whether each is embedded or a subset, its encoding and the pages it is used on.
        {:else if focus === 'attachments'}Choose a PDF to list the files attached inside it and save any of them.
        {:else if focus === 'colors'}Choose a PDF to see which colour spaces it uses (RGB, CMYK, grey, spot colours, ICC profiles) on each page.
        {:else if focus === 'size'}Choose a PDF to see what takes up its file size: images, fonts, page content, forms, metadata and the largest objects.
        {:else}Choose a PDF to inspect it: document info, page sizes, version, fonts, colour spaces, attachments, what takes up space, and its object tree.{/if}
      </div>
    {/if}

    {#if report && file}
      {#if report.overview}
        {@const o = report.overview}
        {#snippet ov()}
          <div class="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <ResultCard size="sm" label="Pages" value={plural(o.pages, 'page')} copy={null} />
            <ResultCard size="sm" label="File size" value={fmtBytes(file!.size)} copy={null} />
            <ResultCard size="sm" label="Form fields" value={String(o.formFields)} copy={null} />
            <ResultCard size="sm" label="Bookmarks" value={String(o.outline)} copy={null} />
          </div>
          <dl class="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-[max-content_minmax(0,1fr)]">
            {#each [['Title', o.title], ['Author', o.author], ['Subject', o.subject], ['Keywords', o.keywords], ['Created with', o.creator], ['Produced by', o.producer], ['Created', date(o.created)], ['Modified', date(o.modified)], ['Encrypted', yesNo(o.encrypted)], ['Tagged (accessible structure)', yesNo(o.tagged)], ['Page labels', o.pageLabels ? `${o.pageLabels.slice(0, 8).join(', ')}${o.pageLabels.length > 8 ? '…' : ''}` : 'None (plain numbers)']] as [k, v] (k)}
              <dt class="text-fg-2">{k}</dt><dd class="[overflow-wrap:anywhere]">{v || '—'}</dd>
            {/each}
          </dl>
        {/snippet}
        {@render section('Overview', true, ov)}
      {/if}

      {#if report.pages}
        {@const pages = report.pages}
        {#snippet pg()}
          {@const g0 = groups[0]}
          <div class="grid gap-3 sm:grid-cols-2">
            <ResultCard tone="primary" label={groups.length === 1 ? 'Every page' : 'Most common size'}
              value={paperName(g0.width, g0.height) ?? `${num(g0.width)} × ${num(g0.height)} pt`}
              sub={`${num(g0.width)} × ${num(g0.height)} pt · ${dims(g0.width, g0.height)} · ${plural(g0.pages.length, 'page')}`} />
            <ResultCard label="Pages" value={plural(pages.length, 'page')} copy={String(pages.length)}
              sub={groups.length === 1 ? 'All the same size' : `${groups.length} different sizes`} />
          </div>
          {#if groups.length > 1}
            <DataTable caption="Page sizes" columns={[{ key: 'paper', label: 'Paper' }, { key: 'pt', label: 'Points' }, { key: 'u', label: s.unit === 'in' ? 'Inches' : 'Millimetres' }, { key: 'pages', label: 'Pages' }]}
              rows={groups.map((g) => ({ paper: paperName(g.width, g.height) ?? 'Custom', pt: `${num(g.width)} × ${num(g.height)}`, u: dims(g.width, g.height), pages: pageList(g.pages) }))} />
          {/if}
          <DataTable caption="Each page" filename="pdf-page-sizes.csv" maxHeight="24rem"
            columns={[{ key: 'page', label: 'Page', align: 'right' }, { key: 'pt', label: 'Points' }, { key: 'u', label: s.unit === 'in' ? 'Inches' : 'Millimetres' }, { key: 'rot', label: 'Rotation', align: 'right' }, { key: 'paper', label: 'Paper' }]}
            rows={pages.map((p) => ({ page: p.page, pt: `${num(p.width)} × ${num(p.height)}`, u: dims(p.width, p.height), rot: `${p.rotation}°`, paper: paperName(p.width, p.height) ?? 'Custom' }))}
            csvRows={pages.map((p) => ({ page: p.page, pt: `${num(p.width)} x ${num(p.height)}`, u: dims(p.width, p.height), rot: p.rotation, paper: paperName(p.width, p.height) ?? 'Custom' }))} />
          <p class="hint">Sizes are as displayed, after the page's rotation. 72 points = 1 inch = 25.4 mm.</p>
        {/snippet}
        {@render section('Page sizes', true, pg)}
      {/if}

      {#if report.version}
        {@const v = report.version}
        {#snippet ver()}
          <ResultCard tone="primary" label="PDF version" value={v.effective ? `PDF ${v.effective}` : 'Unknown'}
            sub={v.standards.length ? `Claims ${v.standards.join(', ')}` : 'No PDF/A, PDF/X or PDF/UA claim in its metadata'} copy={v.effective ?? null} />
          <div class="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <ResultCard size="sm" label="File header" value={v.header ? `%PDF-${v.header}` : 'Missing'} copy={null} />
            <ResultCard size="sm" label="Catalog /Version" value={v.catalog ?? 'Not set'} copy={null} />
            <ResultCard size="sm" label="Linearized (fast web view)" value={yesNo(v.linearized)} copy={null} />
            <ResultCard size="sm" label="Encrypted" value={yesNo(v.encrypted)} copy={null} />
            <ResultCard size="sm" label="Object streams" value={yesNo(v.objectStreams)} sub={v.xrefStream ? 'Cross-reference stream (PDF 1.5+)' : 'Classic xref table'} copy={null} />
            <ResultCard size="sm" label="Objects" value={v.objects.toLocaleString('en-US')} copy={null} />
          </div>
          <p class="hint">The version in the header can be raised by a /Version entry in the catalog; the newer one applies.</p>
        {/snippet}
        {@render section('Version and format', all ? false : true, ver)}
      {/if}

      {#if report.fonts}
        {@const fonts = report.fonts}
        {#snippet fn()}
          <ResultCard tone="primary" label="Fonts" value={plural(fonts.length, 'font')} copy={null}
            sub={fonts.length ? `${fonts.filter((f) => f.embedded.startsWith('Yes')).length} embedded, ${fonts.filter((f) => f.subset).length} subset` : 'Text may be drawn as shapes or images, or there is no text.'} />
          {#if unembedded.length}
            <p class="hint">{unembedded.map((f) => f.name).join(', ')} {unembedded.length === 1 ? 'is' : 'are'} not embedded: other computers will substitute a similar font, so the layout can change.</p>
          {/if}
          {#if fonts.length}
            <DataTable caption="Fonts used" filename="pdf-fonts.csv"
              columns={[{ key: 'name', label: 'Font' }, { key: 'type', label: 'Type' }, { key: 'embedded', label: 'Embedded' }, { key: 'subset', label: 'Subset' }, { key: 'encoding', label: 'Encoding' }, { key: 'pages', label: 'Pages' }]}
              rows={fonts.map((f) => ({ ...f, subset: yesNo(f.subset), pages: pageList(f.pages) }))} />
          {/if}
        {/snippet}
        {@render section('Fonts', false, fn)}
      {/if}

      {#if report.colors}
        {@const colors = report.colors}
        {#snippet cs()}
          <ResultCard tone="primary" label="Colour" value={[...new Set(colors.map((c) => MODEL[c.model]))].join(' + ') || 'None found'} copy={null}
            sub={`${printSummary(new Set(colors.map((c) => c.model)))} ${plural(colors.length, 'colour space')} found.`} />
          {#if colors.length}
            <DataTable caption="Colour spaces" filename="pdf-colour-spaces.csv"
              columns={[{ key: 'label', label: 'Colour space' }, { key: 'model', label: 'Model' }, { key: 'sources', label: 'Used by' }, { key: 'pages', label: 'Pages' }]}
              rows={colors.map((c) => ({ label: c.label, model: MODEL[c.model], sources: c.sources.join(', '), pages: pageList(c.pages) }))} />
          {/if}
          <p class="hint">Found from colour operators in each page's drawing instructions, named colour spaces and images. Text drawn in the default colour is black (DeviceGray) without an operator.</p>
        {/snippet}
        {@render section('Colour spaces', false, cs)}
      {/if}

      {#if report.attachments}
        {@const att = report.attachments}
        {#snippet at()}
          <ResultCard tone="primary" label="Attached files" value={plural(att.length, 'attachment')} copy={null}
            sub={`Checked the document's file list and the notes on ${plural(file!.pages, 'page')}.`} />
          {#if att.length}
            <ul class="grid gap-2">
              {#each att as a, i (i)}
                <li class="flex flex-wrap items-center gap-3 rounded-lg border border-line p-3">
                  <div class="min-w-0 flex-1">
                    <p class="font-medium [overflow-wrap:anywhere]">{a.name}</p>
                    <p class="text-[13px] text-fg-2">{a.size === null ? 'Size unknown' : fmtBytes(a.size)} · {a.where}{a.description ? ` · ${a.description}` : ''}</p>
                  </div>
                  <button type="button" class="btn btn-secondary btn-sm" onclick={() => save(a)} aria-label="Download {a.name}">
                    <span class="text-[15px] flex">{@html iDownload}</span><span>Download</span>
                  </button>
                </li>
              {/each}
            </ul>
          {:else}
            <p class="text-sm text-fg-2">No attached files in this PDF.</p>
          {/if}
        {/snippet}
        {@render section('Attachments', false, at)}
      {/if}

      {#if report.size}
        {@const sz = report.size}
        {#snippet si()}
          <ResultCard tone="primary" label="File size" value={fmtBytes(file!.size)} sub={`${file!.size.toLocaleString('en-US')} bytes`} copy={null} />
          <div class="card p-4 grid gap-2.5">
            {#each sizeRows as r (r.label)}
              <div class="grid gap-1">
                <div class="flex justify-between gap-3 text-sm"><span>{r.label}</span><span class="tabular text-fg-2">{fmtBytes(r.bytes)} · {r.percent}%</span></div>
                <div class="h-2 rounded-full bg-subtle overflow-hidden" aria-hidden="true"><div class="h-full rounded-full bg-primary" style:width="{r.percent}%"></div></div>
              </div>
            {/each}
          </div>
          <DataTable caption="Largest objects" columns={[{ key: 'ref', label: 'Object' }, { key: 'kind', label: 'Kind' }, { key: 'size', label: 'Size', align: 'right' }]}
            rows={sz.top.map((t) => ({ ref: t.ref, kind: t.kind, size: fmtBytes(t.bytes) }))} />
          <p class="hint">Streams are measured as stored (compressed).{sz.estimated ? ' Small objects packed together in object streams are estimated from their share of those streams.' : ''}</p>
        {/snippet}
        {@render section('What takes up space', false, si)}
      {/if}

      {#if report.tree}
        {@const tree = report.tree}
        {#snippet tr()}
          <p class="hint">Open a branch to look inside. The catalog is the document's root; streams show their stored size.</p>
          <div class="overflow-auto max-h-[32rem] rounded-lg border border-line p-2 text-sm">
            {#each tree as n (n.key)}<Tree node={n} />{/each}
          </div>
        {/snippet}
        {@render section('Object tree', false, tr)}
      {/if}
    {/if}
  </div>
{/if}
