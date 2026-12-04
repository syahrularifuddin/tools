<script lang="ts">
  // One engine, three pages: plain text (pdf-to-text), semantic HTML (pdf-to-html) and word counts
  // (pdf-word-counter). All pages are read once when the file opens; options only re-derive.
  import { onDestroy } from 'svelte';
  import TextField from '../../components/TextField.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import CopyButton from '../../components/CopyButton.svelte';
  import DataTable from '../../components/DataTable.svelte';
  import PdfOpen from '../pdf-viewer/PdfOpen.svelte';
  import { destroy, errorMessage, type Opened, type PdfDoc } from '../pdf-viewer/pdfjs';
  import { parsePageRange } from '../pdf-viewer/logic';
  import { analyze, words, fmtDuration } from '../text-analyzer/logic';
  import { toolState } from '../../lib/tool-state.svelte';
  import { downloadText } from '../../lib/download';
  import { baseName } from '../../lib/files';
  import { fmt } from '../../lib/num';
  import { iDownload } from '../../lib/icons';
  import { toItem, groupLines, paragraphs, pageText, joinPages, toHtml, htmlDocument, type Block } from './logic';

  let { slug, output = 'text', initial = [] }: { slug: string; output?: 'text' | 'html' | 'count'; initial?: File[] } = $props();
  const s = toolState(slug, { pages: '', separators: true, headings: true });

  let doc: PdfDoc | null = null;
  let name = $state('');
  let read = $state<{ n: number; blocks: Block[] }[]>([]);
  let total = $state(0);
  let progress = $state(0);
  let busy = $state(false);
  let failure = $state('');
  let seq = 0;

  function onclear() {
    seq++; destroy(doc); doc = null; name = ''; total = 0; read = []; failure = ''; busy = false; progress = 0;
  }
  async function onopen(o: Opened) {
    const id = ++seq;
    await destroy(doc);
    doc = o.doc; name = o.file.name; total = o.doc.numPages;
    read = []; failure = ''; busy = true; progress = 0;
    try {
      const out: { n: number; blocks: Block[] }[] = [];
      for (let n = 1; n <= total; n++) {
        const page = await o.doc.getPage(n);
        const tc = await page.getTextContent();
        if (id !== seq) return;
        const items = tc.items.flatMap((i) => ('str' in i ? [toItem(i)] : []));
        out.push({ n, blocks: paragraphs(groupLines(items)) });
        page.cleanup();
        progress = n;
      }
      read = out;
    } catch (e) {
      if (id === seq) failure = errorMessage(e);
    } finally { if (id === seq) busy = false; }
  }
  onDestroy(() => { seq++; destroy(doc); });

  const range = $derived(read.length ? parsePageRange(s.pages, read.length) : null);
  const selected = $derived(range?.pages ? range.pages.map((n) => read[n - 1]) : []);
  const texts = $derived(selected.map((p) => ({ n: p.n, text: pageText(p.blocks) })));
  const plain = $derived(joinPages(texts, false));
  const text = $derived(output === 'text' ? joinPages(texts, s.separators) : plain);
  const empty = $derived(read.length > 0 && !!range?.pages && !plain.trim());
  const PREVIEW = 200_000;

  // HTML: built from the text layer, then sanitised with DOMPurify before it touches the DOM.
  let html = $state('');
  let previewHtml = $state('');
  $effect(() => {
    if (output !== 'html' || !selected.length) { html = ''; previewHtml = ''; return; }
    const raw = toHtml(selected, s.headings);
    const rawPreview = toHtml(selected, s.headings, 1);
    let live = true;
    import('dompurify').then(({ default: purify }) => {
      if (!live) return;
      const cfg = { USE_PROFILES: { html: true }, FORBID_ATTR: ['style'] };
      html = purify.sanitize(raw, cfg);
      previewHtml = purify.sanitize(rawPreview, cfg);
    });
    return () => { live = false; };
  });

  const stats = $derived(output === 'count' && !empty && plain ? analyze(plain) : null);
  const perPage = $derived(output === 'count' ? texts.map((t) => ({ n: t.n, words: words(t.text).length, chars: [...t.text.replace(/\s/g, '')].length })) : []);

  const outName = (ext: string) => `${baseName(name || 'document.pdf')}.${ext}`;
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <PdfOpen {initial} {onopen} {onclear} />
    <TextField label="Pages" bind:value={s.pages} placeholder="All pages"
      hint="e.g. 1-3, 5, 8- or odd/even. Leave empty for every page." error={range?.error ?? ''} />
    {#if output === 'text'}
      <Toggle label="Page separators" bind:checked={s.separators} hint="Adds a “--- Page N ---” line before each page." />
    {:else if output === 'html'}
      <Toggle label="Detect headings" bind:checked={s.headings} hint="Lines in a clearly larger font become headings." />
    {/if}
  </div>

  <div class="grid gap-4 min-w-0">
    {#if busy}
      <div class="card p-5 grid gap-2" role="status">
        <p class="text-sm">Reading page {progress} of {total}…</p>
        <progress class="w-full accent-primary" max={total} value={progress} aria-label="Reading pages"></progress>
      </div>
    {:else if failure}
      <div class="card p-5 text-fg-2" role="status">{failure}</div>
    {:else if !read.length}
      <div class="card p-5 grid gap-2 text-fg-2" role="status">
        {#if output === 'html'}
          <p>Choose a PDF to turn its text into clean HTML: headings, paragraphs and one section per page.</p>
        {:else if output === 'count'}
          <p>Choose a PDF to count its words and characters, page by page, with an estimated reading time.</p>
        {:else}
          <p>Choose a PDF to pull out its text, line by line, ready to copy or save as a .txt file.</p>
        {/if}
        <p class="text-sm text-fg-3">The PDF is read in this tab; nothing is uploaded. Scanned pages (pictures of text) have no text layer to read.</p>
      </div>
    {:else if range?.error}
      <div class="card p-5 text-fg-2" role="status">{range.error}</div>
    {:else if empty}
      <div class="card p-5 text-fg-2" role="status">No text found on {selected.length === 1 ? 'this page' : `these ${selected.length} pages`}. The PDF may be scanned images; text recognition (OCR) is not available here.</div>
    {:else if output === 'count' && stats}
      <ResultCard label="Words" tone="primary" value={fmt(stats.words)}
        sub="{fmt(selected.length)} of {fmt(read.length)} pages · {fmt(stats.chars)} characters" />
      <div class="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <ResultCard size="sm" label="Characters without spaces" value={fmt(stats.charsNoSpaces)} copy={null} />
        <ResultCard size="sm" label="Sentences" value={fmt(stats.sentences)} copy={null} />
        <ResultCard size="sm" label="Reading time" value={fmtDuration(stats.readingSec)} sub="At 238 words per minute" copy={null} />
        <ResultCard size="sm" label="Words per page" value={fmt(stats.words / selected.length, { max: 1 })} copy={null} />
        <ResultCard size="sm" label="Speaking time" value={fmtDuration(stats.speakingSec)} sub="At 150 words per minute" copy={null} />
        <ResultCard size="sm" label="Unique words" value={fmt(new Set(words(plain).map((w) => w.toLocaleLowerCase())).size)} copy={null} />
      </div>
      <DataTable caption="Words per page" filename="{baseName(name)}-word-count.csv"
        columns={[{ key: 'page', label: 'Page' }, { key: 'words', label: 'Words', align: 'right' }, { key: 'chars', label: 'Characters (no spaces)', align: 'right' }]}
        rows={perPage.map((p) => ({ page: String(p.n), words: fmt(p.words), chars: fmt(p.chars) }))}
        csvRows={perPage.map((p) => ({ page: p.n, words: p.words, chars: p.chars }))} maxHeight="22rem" />
    {:else if output === 'html'}
      <div class="card p-4 flex flex-wrap items-center gap-2">
        <p class="text-sm text-fg-2 mr-auto">{fmt(selected.length)} page{selected.length === 1 ? '' : 's'} · {fmt(html.length)} characters of HTML</p>
        <CopyButton text={html} label="Copy HTML" small />
        <button type="button" class="btn btn-secondary btn-sm" disabled={!html} onclick={() => downloadText(htmlDocument(baseName(name), html), outName('html'), 'text/html')}>
          <span class="text-[15px] flex">{@html iDownload}</span>Download .html
        </button>
      </div>
      <!-- eslint-disable-next-line no-restricted-syntax -- previewHtml is DOMPurify output -->
      <div class="card p-5 pdf-html overflow-auto max-h-[36rem]" role="region" aria-label="HTML preview" tabindex="0">{@html previewHtml}</div>
    {:else}
      <div class="card p-4 flex flex-wrap items-center gap-2">
        <p class="text-sm text-fg-2 mr-auto">{fmt(selected.length)} page{selected.length === 1 ? '' : 's'} · {fmt(words(plain).length)} words · {fmt(text.length)} characters</p>
        <CopyButton text={text} label="Copy text" small />
        <button type="button" class="btn btn-secondary btn-sm" onclick={() => downloadText(text, outName('txt'))}>
          <span class="text-[15px] flex">{@html iDownload}</span>Download .txt
        </button>
      </div>
      <pre class="card p-4 text-sm whitespace-pre-wrap [overflow-wrap:anywhere] overflow-auto max-h-[36rem] font-mono" role="region" aria-label="Extracted text" tabindex="0">{text.length > PREVIEW ? text.slice(0, PREVIEW) : text}</pre>
      {#if text.length > PREVIEW}<p class="hint">The preview shows the first {fmt(PREVIEW)} characters; copy and download include all of it.</p>{/if}
    {/if}
  </div>
</div>

<style>
  .pdf-html { line-height: 1.65; overflow-wrap: anywhere; font-size: 15px; }
  .pdf-html :global(:is(h2, h3, h4)) { font-weight: 700; line-height: 1.25; letter-spacing: -0.01em; margin: 1.2em 0 0.5em; }
  .pdf-html :global(h2) { font-size: 1.6rem; }
  .pdf-html :global(h3) { font-size: 1.3rem; }
  .pdf-html :global(h4) { font-size: 1.1rem; }
  .pdf-html :global(p) { margin: 0.6em 0; }
  .pdf-html :global(section > :first-child) { margin-top: 0; }
  .pdf-html :global(hr) { border: 0; border-top: 1px solid var(--color-line); margin: 1.5em 0; }
</style>
