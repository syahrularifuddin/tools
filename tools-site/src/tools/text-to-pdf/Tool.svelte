<script lang="ts">
  import FileDrop from '../../components/FileDrop.svelte';
  import TextField from '../../components/TextField.svelte';
  import NumberInput from '../../components/NumberInput.svelte';
  import Select from '../../components/Select.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import type { Component } from 'svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum } from '../../lib/num';
  import { baseName, readText } from '../../lib/files';
  import { PAPER, asPaper, paperSize, validate } from './logic';
  import type { OutPdf } from '../pdf-organizer/logic';

  let { slug }: { slug: string } = $props();
  const SAMPLE = `Meeting notes

Agenda
1. Review last week's actions.
2. Plan the next release.
3. Any other business.

Long lines are wrapped at the right margin, and blank lines are kept, so paragraphs look the way you typed them. Paste your own text here or open a .txt file.`;
  const MAX_CHARS = 2_000_000;

  const s = toolState(slug, { font: 'helvetica', size: '11', lineHeight: '1.4', margin: '20', paper: 'a4', orientation: 'portrait' }, () => {
    text = SAMPLE; fileName = ''; out = null; error = '';
  });
  let text = $state(SAMPLE);
  let fileName = $state('');
  let out = $state.raw<{ file: OutPdf; key: string; replaced: number } | null>(null);
  let busy = $state(false);
  // the result panel loads with the first document (keeps the page under the JS budget)
  let Output = $state.raw<Component<{ files: OutPdf[]; stale?: string; note?: string }> | null>(null);
  let error = $state('');

  const page = $derived(paperSize(asPaper(s.paper), s.orientation === 'landscape' ? 'landscape' : 'portrait'));
  const opts = $derived({ size: parseNum(s.size), lineHeight: parseNum(s.lineHeight), margin: (parseNum(s.margin) * 72) / 25.4, page });
  const invalid = $derived(validate(opts) ?? (text.length > MAX_CHARS ? 'This text is too long (over 2 million characters).' : !text.trim() ? 'Type or paste some text first.' : null));
  const key = $derived(JSON.stringify([s.font, s.size, s.lineHeight, s.margin, s.paper, s.orientation, text.length, text.slice(0, 200)]));

  async function open(files: File[]) {
    const f = files[0];
    if (!f) return;
    error = '';
    if (f.size > MAX_CHARS * 4) { error = `${f.name} is too large for this tool.`; return; }
    const t = await readText(f);
    if (/\u0000/.test(t.slice(0, 4000))) { error = `${f.name} does not look like a text file.`; return; }
    text = t; fileName = f.name; out = null;
  }

  async function create() {
    if (invalid) return;
    busy = true; error = '';
    const k = key;
    try {
      const [{ textToPdf }, panel] = await Promise.all([import('./make'), import('../pdf-organizer/Output.svelte')]);
      Output = panel.default;
      const name = fileName ? baseName(fileName) : 'text';
      const r = await textToPdf(text, { ...opts, font: s.font === 'times' || s.font === 'courier' ? s.font : 'helvetica', title: name });
      out = { file: { name: `${name}.pdf`, blob: new Blob([r.bytes as Uint8Array<ArrayBuffer>], { type: 'application/pdf' }), pages: r.pages }, key: k, replaced: r.replaced };
    } catch (e) {
      error = e instanceof Error ? e.message : 'The document could not be made.';
    } finally {
      busy = false;
    }
  }
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <FileDrop label="Text file" accept=".txt,.md,.csv,.log,.json,text/*" onfiles={open} compact hint="Optional: fills the text box. Plain text, UTF-8." />
    <TextField label="Text" rows={12} bind:value={text} hint={fileName ? `From ${fileName} · ${text.length.toLocaleString('en-US')} characters` : `${text.length.toLocaleString('en-US')} characters`} />
    <div class="grid grid-cols-2 gap-3">
      <Select label="Font" bind:value={s.font} options={[{ value: 'helvetica', label: 'Helvetica' }, { value: 'times', label: 'Times' }, { value: 'courier', label: 'Courier (monospace)' }]} />
      <NumberInput label="Font size" bind:value={s.size} min={4} max={72} suffix="pt" />
      <NumberInput label="Line spacing" bind:value={s.lineHeight} min={1} max={3} suffix="×" />
      <NumberInput label="Margins" bind:value={s.margin} min={0} suffix="mm" />
    </div>
    <Segmented label="Page size" bind:value={s.paper} options={Object.entries(PAPER).map(([value, p]) => ({ value, label: p.label }))} />
    <Segmented label="Orientation" bind:value={s.orientation} options={[{ value: 'portrait', label: 'Portrait' }, { value: 'landscape', label: 'Landscape' }]} />
    <button type="button" class="btn btn-primary justify-self-start" disabled={busy || !!invalid} onclick={create}>Create document</button>
    {#if invalid}<p class="hint-error" role="alert">{invalid}</p>{/if}
  </div>

  <div class="grid gap-4 min-w-0">
    {#if busy}
      <div class="card p-5 text-sm text-fg-2" role="status">Laying out the pages…</div>
    {:else if error}
      <div class="card p-5 text-fg-2" role="alert">{error}</div>
    {:else if out && Output}
      <Output files={[out.file]} stale={out.key !== key ? 'Press Create document again to apply them.' : ''}
        note={out.replaced ? `${out.replaced.toLocaleString('en-US')} characters outside the standard PDF fonts (Western European letters) were replaced with ?.` : ''} />
    {:else}
      <div class="card p-5 grid gap-2 text-sm text-fg-2">
        <p class="font-medium text-fg">Turn plain text into a PDF.</p>
        <p>Type or paste text, or open a .txt file, choose the font and page, then press Create document. Lines wrap at the margins and new pages start as needed.</p>
        <p>The standard PDF fonts cover Western European letters; other characters become ?. Everything happens in this tab; nothing is uploaded.</p>
      </div>
    {/if}
  </div>
</div>
