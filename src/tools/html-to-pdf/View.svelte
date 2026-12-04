<script lang="ts">
  import { tick, onMount } from 'svelte';
  import FileDrop from '../../components/FileDrop.svelte';
  import TextField from '../../components/TextField.svelte';
  import NumberInput from '../../components/NumberInput.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import Select from '../../components/Select.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum } from '../../lib/num';
  import { fmtBytes, extOf, readText } from '../../lib/files';
  import { downloadBlob } from '../../lib/download';
  import { iDownload, iX } from '../../lib/icons';
  import { PAGE_SIZES, mmToPt, validate, pdfName } from './logic';

  type Source = 'html' | 'markdown' | 'docx';
  let { slug, source = 'html', initial = [] }: { slug: string; source?: Source; initial?: File[] } = $props();

  const SAMPLES: Record<Source, string> = {
    html: `<h1>Meeting notes</h1>
<p>Paste <strong>HTML</strong> here, or open an .html file above. It is laid out as a real PDF with selectable text.</p>
<h2>Decisions</h2>
<ul>
  <li>Ship the <em>beta</em> on Friday</li>
  <li>Review open issues
    <ul><li>Login on slow networks</li><li>Dark mode contrast</li></ul>
  </li>
</ul>
<blockquote>Everything is converted in this tab. Nothing is uploaded.</blockquote>
<pre><code>npm run build</code></pre>`,
    markdown: `# Project notes

Write **Markdown** here, or open a .md file above. It becomes a PDF with real, selectable text.

## Next steps

1. Draft the outline
2. Collect *feedback*
   - from the team
   - from two users
3. Publish

> Nothing leaves this tab.

\`\`\`
pnpm install
\`\`\`
`,
    docx: '',
  };
  const LABEL: Record<Source, string> = { html: 'HTML file', markdown: 'Markdown file', docx: 'Word document' };
  const ACCEPT: Record<Source, string> = {
    html: '.html,.htm,text/html,.md,.markdown,.txt',
    markdown: '.md,.markdown,.txt,text/markdown,text/plain,.html,.htm',
    docx: '.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  };
  const MAX_CHARS = 2_000_000;
  const MAX_BYTES = 50_000_000;
  const PREVIEW_PAGES = 6;

  const s = toolState(slug, {
    text: SAMPLES[source], pageSize: 'a4', font: 'sans', fontSize: '11', margin: '20', spacing: '1.4', pageNumbers: true, links: true,
  });

  // The opened file stays in memory only (never in tool state).
  let file = $state<{ name: string; kind: Source; text: string; size: number; warnings: number } | null>(null);
  let fileError = $state('');
  let busy = $state(false);
  let error = $state('');
  let result = $state<{ blob: Blob; name: string; pages: number; replaced: number; images: number; warnings: number; title: string } | null>(null);
  let canvases = $state<HTMLCanvasElement[]>([]);
  let seq = 0;

  const opts = $derived.by(() => {
    const [w, h] = PAGE_SIZES[s.pageSize === 'letter' ? 'letter' : 'a4'];
    return { pageWidth: w, pageHeight: h, margin: mmToPt(parseNum(s.margin)), fontSize: parseNum(s.fontSize), lineHeight: Number(s.spacing) || 1.4, pageNumbers: s.pageNumbers, serif: s.font === 'serif' };
  });
  const optError = $derived(validate(opts));
  const hasInput = $derived(!!file || (source !== 'docx' && s.text.trim().length > 0));
  const previewCount = $derived(result ? Math.min(result.pages, PREVIEW_PAGES) : 0);

  function kindOf(name: string): Source {
    const ext = extOf(name);
    if (ext === 'docx') return 'docx';
    if (ext === 'html' || ext === 'htm') return 'html';
    if (ext === 'md' || ext === 'markdown') return 'markdown';
    return source === 'html' ? 'markdown' : source; // plain text reads fine as Markdown
  }

  onMount(() => { if (initial.length) onfiles(initial); });

  async function onfiles(files: File[]) {
    const f = files[0];
    if (!f) return;
    fileError = '';
    const kind = kindOf(f.name);
    if (source === 'docx' && kind !== 'docx') { fileError = `${f.name} is not a Word (.docx) document.`; return; }
    if (f.size > MAX_BYTES) { fileError = 'This file is over 50 MB. Split it into smaller files.'; return; }
    busy = true;
    try {
      if (kind === 'docx') {
        const { docxToHtml } = await import('./pdf');
        const r = await docxToHtml(await f.arrayBuffer());
        file = { name: f.name, kind, text: r.html, size: f.size, warnings: r.warnings };
      } else {
        const text = await readText(f);
        if (text.length > MAX_CHARS) throw new Error('This file is over 2 million characters. Split it into smaller files.');
        file = { name: f.name, kind, text, size: f.size, warnings: 0 };
      }
    } catch (e) {
      busy = false;
      fileError = kind === 'docx' ? `${f.name} could not be read as a Word document.` : e instanceof Error ? e.message : String(e);
      return;
    }
    busy = false;
    await create();
  }

  async function create() {
    if (optError || !hasInput) return;
    const id = ++seq;
    busy = true; error = '';
    try {
      const kind = file ? file.kind : source;
      const text = file ? file.text : s.text;
      if (text.length > MAX_CHARS) throw new Error('The text is over 2 million characters. Split it into smaller parts.');
      const { convert } = await import('./pdf');
      const out = await convert(kind, text, s.links, opts);
      if (id !== seq) return;
      result = {
        blob: new Blob([out.bytes as Uint8Array<ArrayBuffer>], { type: 'application/pdf' }), name: pdfName(file?.name),
        pages: out.pages, replaced: out.replaced, images: out.images, warnings: file?.warnings ?? 0, title: out.title,
      };
      await tick();
      await preview(id, out.bytes);
    } catch (e) {
      if (id === seq) { error = e instanceof Error ? e.message : 'The PDF could not be created.'; result = null; }
    } finally { if (id === seq) busy = false; }
  }

  async function preview(id: number, bytes: Uint8Array) {
    const { openPdf, renderPage, destroy } = await import('../pdf-viewer/pdfjs');
    const doc = await openPdf(bytes);
    try {
      for (let n = 1; n <= Math.min(doc.numPages, PREVIEW_PAGES); n++) {
        if (id !== seq || !canvases[n - 1]) break;
        await renderPage(doc, n, 1.25, { canvas: canvases[n - 1] });
      }
    } finally { await destroy(doc); }
  }

  function clearFile() { file = null; result = null; fileError = ''; }
  const plural = (n: number, w: string) => `${n.toLocaleString('en-US')} ${w}${n === 1 ? '' : 's'}`;
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4 min-w-0">
    <FileDrop label={LABEL[source]} accept={ACCEPT[source]} {onfiles} compact={source !== 'docx'}
      hint={source === 'docx' ? '.docx (Word 2007 or later). Text, headings, lists and tables are kept.' : ''} />
    {#if fileError}<p class="hint-error" role="alert">{fileError}</p>{/if}
    {#if file}
      <div class="flex items-center gap-3 rounded-lg border border-line p-3">
        <p class="min-w-0 flex-1 text-sm"><span class="font-medium break-all">{file.name}</span> <span class="text-fg-2">· {fmtBytes(file.size)}</span></p>
        {#if source !== 'docx'}
          <button type="button" class="btn btn-ghost btn-sm" onclick={clearFile}><span class="text-[16px] flex" aria-hidden="true">{@html iX}</span>Type instead</button>
        {/if}
      </div>
    {:else if source !== 'docx'}
      <TextField label={source === 'html' ? 'HTML' : 'Markdown'} rows={12} mono bind:value={s.text}
        hint={source === 'html' ? 'Scripts, styles and remote images are removed before layout.' : 'GitHub-flavoured Markdown: headings, lists, tables, quotes, code.'} />
    {/if}

    <div class="grid gap-4 sm:grid-cols-2">
      <Segmented label="Page size" bind:value={s.pageSize} options={[{ value: 'a4', label: 'A4' }, { value: 'letter', label: 'Letter' }]} />
      <Segmented label="Font" bind:value={s.font} options={[{ value: 'sans', label: 'Sans serif' }, { value: 'serif', label: 'Serif' }]} />
      <NumberInput label="Font size" bind:value={s.fontSize} suffix="pt" min={6} max={36} />
      <NumberInput label="Margins" bind:value={s.margin} suffix="mm" min={0} max={80} />
      <Select label="Line spacing" bind:value={s.spacing} options={[{ value: '1.2', label: 'Compact (1.2)' }, { value: '1.4', label: 'Normal (1.4)' }, { value: '1.6', label: 'Relaxed (1.6)' }]} />
    </div>
    <div class="grid gap-1 sm:grid-cols-2">
      <Toggle label="Page numbers" bind:checked={s.pageNumbers} />
      <Toggle label="Show link addresses" bind:checked={s.links} />
    </div>
    {#if optError}<p class="hint-error" role="alert">{optError}</p>{/if}
    <button type="button" class="btn btn-primary" disabled={busy || !!optError || !hasInput} onclick={create}>{busy ? 'Creating…' : 'Create'}</button>
  </div>

  <div class="grid gap-4 min-w-0">
    {#if error}
      <div class="card p-5 text-fg-2" role="status">{error}</div>
    {:else if result}
      <ResultCard tone="primary" label="PDF ready" value={result.name} copy={null}
        sub="{plural(result.pages, 'page')} · {fmtBytes(result.blob.size)}">
        <button type="button" class="btn btn-primary mt-3" onclick={() => result && downloadBlob(result.blob, result.name)}>
          <span class="text-[18px] flex" aria-hidden="true">{@html iDownload}</span>Download PDF
        </button>
      </ResultCard>
      <div class="card p-5 grid gap-2 text-sm">
        {#if result.title}<p><span class="text-fg-2">First line:</span> <span class="break-words">{result.title}</span></p>{/if}
        {#if result.replaced}<p class="text-fg-2">{plural(result.replaced, 'character')} could not be shown with standard fonts and became “?”.</p>{/if}
        {#if result.images}<p class="text-fg-2">{plural(result.images, 'image')} left out: only text is laid out.</p>{/if}
        {#if result.warnings}<p class="text-fg-2">Word reported {plural(result.warnings, 'formatting note')}; unusual styles may look plainer.</p>{/if}
        <p class="text-fg-3">Standard PDF fonts (Helvetica or Times, Courier for code) cover Western European text.</p>
      </div>
      <div class="grid gap-3" role="group" aria-label="Preview">
        {#each Array.from({ length: previewCount }, (_, i) => i) as i (i)}
          <canvas bind:this={canvases[i]} role="img" class="w-full h-auto rounded-md border border-line bg-white shadow-card" aria-label="Page {i + 1}"></canvas>
        {/each}
        {#if result.pages > previewCount}<p class="hint">Showing the first {previewCount} of {result.pages} pages.</p>{/if}
      </div>
    {:else}
      <div class="card p-5 grid gap-2 text-fg-2" role="status">
        {#if busy}
          <p>Creating the PDF…</p>
        {:else if source === 'docx'}
          <p>Choose a Word document. Its text, headings, lists and tables are laid out as a PDF here in your browser; the file is never uploaded.</p>
        {:else}
          <p>Edit the {source === 'html' ? 'HTML' : 'Markdown'} or open a file, then press <strong>Create</strong>. Text is wrapped and paginated with real, selectable PDF text.</p>
        {/if}
      </div>
    {/if}
  </div>
</div>
