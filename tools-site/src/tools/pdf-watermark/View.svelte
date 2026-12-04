<script lang="ts">
  import PdfOpen from '../pdf-viewer/PdfOpen.svelte';
  import TextField from '../../components/TextField.svelte';
  import NumberInput from '../../components/NumberInput.svelte';
  import Select from '../../components/Select.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import BlobImg from '../../components/BlobImg.svelte';
  import Range from '../image-convert/Range.svelte';
  import Output from '../pdf-organizer/Output.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum } from '../../lib/num';
  import { canvasToBlob } from '../../lib/files';
  import { destroy, errorMessage, openPdf, renderPage, type Opened, type PdfDoc } from '../pdf-viewer/pdfjs';
  import { parsePageRange } from '../pdf-viewer/logic';
  import { loadPdf, savePdf, pdfBlob } from '../pdf-organizer/pages';
  import { stem, type OutPdf } from '../pdf-organizer/logic';
  import {
    POSITIONS, FONTS, DATE_FORMATS, asFont, batesLabel, fillTemplate, formatDate, mmToPt, pageVars, todayIso, toWinAnsi,
    type Kind, type Pos, type Stamp,
  } from './logic';
  import { applyStamps } from './stamp';

  let { slug, kind: kindProp = 'watermark', initial = [] }: { slug: string; kind?: string; initial?: File[] } = $props();
  const kind = (['watermark', 'page-numbers', 'header-footer', 'date', 'bates'].includes(kindProp) ? kindProp : 'watermark') as Kind;

  const LOOK: Record<Kind, { pos: Pos; size: string; font: string; color: string; button: string; suffix: string }> = {
    watermark: { pos: 'mc', size: '60', font: 'helvetica-bold', color: '#9e9e9e', button: 'Add watermark', suffix: 'watermarked' },
    'page-numbers': { pos: 'bc', size: '10', font: 'helvetica', color: '#000000', button: 'Add page numbers', suffix: 'numbered' },
    'header-footer': { pos: 'tc', size: '9', font: 'helvetica', color: '#000000', button: 'Add header and footer', suffix: 'header-footer' },
    date: { pos: 'tr', size: '10', font: 'helvetica', color: '#000000', button: 'Add date', suffix: 'dated' },
    bates: { pos: 'br', size: '10', font: 'helvetica-bold', color: '#000000', button: 'Add Bates numbers', suffix: 'bates' },
  };
  const look = LOOK[kind];
  const TEMPLATES = ['{n}', 'Page {n}', 'Page {n} of {total}', '{n} / {total}', '- {n} -', '{name} - {n}'];

  const s = toolState(slug, {
    range: '', margin: '12', size: look.size, font: look.font, color: look.color, pos: look.pos as string,
    text: 'CONFIDENTIAL', opacity: 25, angle: 45,
    template: 'Page {n} of {total}', custom: 'Page {n}', start: '1',
    header: '{name}', headerAlign: 'c', footer: 'Page {n} of {total}', footerAlign: 'c',
    date: todayIso(), dateFmt: 'long', prefix: 'Date: ',
    batesPrefix: 'DOC', batesStart: '1', digits: '6', batesSuffix: '',
  }, () => { out = null; preview = null; });

  let src = $state.raw<Opened | null>(null);
  let doc: PdfDoc | null = null;
  let out = $state.raw<{ file: OutPdf; key: string; replaced: number } | null>(null);
  let preview = $state.raw<Blob | null>(null);
  let busy = $state(false);
  let error = $state('');

  const total = $derived(src?.doc.numPages ?? 0);
  const range = $derived(src ? parsePageRange(s.range, total) : null);
  const size = $derived(parseNum(s.size));
  const margin = $derived(parseNum(s.margin));
  const start = $derived(parseNum(s.start));
  const batesStart = $derived(parseNum(s.batesStart));
  const digits = $derived(parseNum(s.digits));
  const dateText = $derived(formatDate(s.date, s.dateFmt));
  const template = $derived(s.template === 'custom' ? s.custom : s.template);

  const stamps = $derived.by((): Stamp[] => {
    const base = { size, angle: 0, opacity: 1, color: s.color, font: asFont(s.font), pos: s.pos as Pos };
    switch (kind) {
      case 'watermark': return [{ ...base, text: s.text, angle: s.angle, opacity: s.opacity / 100 }];
      case 'page-numbers': return [{ ...base, text: template }];
      case 'header-footer': return [
        { ...base, text: s.header, pos: `t${s.headerAlign}` as Pos },
        { ...base, text: s.footer, pos: `b${s.footerAlign}` as Pos },
      ];
      case 'date': return [{ ...base, text: `${s.prefix}{date}` }];
      default: return [{ ...base, text: '{bates}' }];
    }
  });

  const invalid = $derived.by(() => {
    if (!(size >= 4 && size <= 300)) return 'Text size must be between 4 and 300 points.';
    if (!(margin >= 0 && margin <= 100)) return 'Margin must be between 0 and 100 mm.';
    if (stamps.every((st) => !st.text.trim())) return kind === 'header-footer' ? 'Enter a header or a footer.' : 'Enter the text to add.';
    if (kind === 'page-numbers' && !(Number.isInteger(start) && start >= 0)) return 'Start number must be a whole number, 0 or more.';
    if (kind === 'date' && !dateText) return 'Enter a valid date.';
    if (kind === 'bates' && !(Number.isInteger(batesStart) && batesStart >= 0)) return 'Start number must be a whole number, 0 or more.';
    if (kind === 'bates' && !(Number.isInteger(digits) && digits >= 1 && digits <= 12)) return 'Digits must be a whole number from 1 to 12.';
    return range?.error ?? '';
  });
  const odd = $derived(stamps.some((st) => toWinAnsi(st.text).replaced > 0) || (kind === 'bates' && toWinAnsi(s.batesPrefix + s.batesSuffix).replaced > 0));
  const key = $derived(JSON.stringify([stamps, s.range, s.margin, s.start, s.date, s.dateFmt, s.batesPrefix, s.batesStart, s.digits, s.batesSuffix]));
  const sample = $derived(range?.pages && !invalid ? stamps.map((st) => toWinAnsi(fillTemplate(st.text, vars(0, range.pages!.length))).text).filter((t) => t.trim()).join('  ·  ') : '');

  function vars(k: number, count: number): Record<string, string | number> {
    return {
      ...pageVars(k, count, kind === 'page-numbers' ? start : 1),
      date: dateText,
      name: src ? stem(src.file.name) : 'document',
      bates: batesLabel(s.batesPrefix, batesStart, k, digits, s.batesSuffix),
    };
  }

  async function onopen(o: Opened) {
    await destroy(doc);
    doc = o.doc; src = o; out = null; preview = null; error = '';
  }

  async function apply() {
    if (!src || !range?.pages || invalid) return;
    const o = src, pages = range.pages, k = key;
    busy = true; error = ''; out = null; preview = null;
    try {
      const pdf = await loadPdf(o.bytes, o.password);
      const replaced = await applyStamps(pdf, pages, stamps, mmToPt(margin), (i) => vars(i, pages.length));
      const bytes = await savePdf(pdf);
      if (src !== o) return;
      out = { file: { name: `${stem(o.file.name)}-${look.suffix}.pdf`, blob: pdfBlob(bytes), pages: pdf.getPageCount() }, key: k, replaced };
      // preview the first stamped page as it will look
      const shown = await openPdf(bytes);
      try {
        const canvas = await renderPage(shown, pages[0], 1.2);
        preview = await canvasToBlob(canvas);
        canvas.width = canvas.height = 0;
      } finally { await destroy(shown); }
    } catch (e) {
      error = errorMessage(e);
    } finally {
      busy = false;
    }
  }
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <PdfOpen {initial} {onopen} />

    {#if kind === 'watermark'}
      <TextField label="Watermark text" bind:value={s.text} hint="Tokens: {'{n}'} page, {'{total}'} pages, {'{name}'} file name." />
      <Range label="Opacity" bind:value={s.opacity} min={5} max={100} suffix="%" />
      <Range label="Angle" bind:value={s.angle} min={-90} max={90} suffix="°" hint="45° runs corner to corner; 0° is level." />
    {:else if kind === 'page-numbers'}
      <Select label="Number format" bind:value={s.template} options={[...TEMPLATES.map((t) => ({ value: t, label: fillTemplate(t, { n: 3, total: 12, name: 'report' }) })), { value: 'custom', label: 'Custom…' }]} />
      {#if s.template === 'custom'}
        <TextField label="Custom format" bind:value={s.custom} hint="Tokens: {'{n}'} page number, {'{total}'} last number, {'{name}'} file name." />
      {/if}
      <NumberInput label="Start at" bind:value={s.start} min={0} integer hint="The first numbered page gets this number." />
    {:else if kind === 'header-footer'}
      <TextField label="Header" bind:value={s.header} />
      <Segmented label="Header alignment" bind:value={s.headerAlign} options={[{ value: 'l', label: 'Left' }, { value: 'c', label: 'Centre' }, { value: 'r', label: 'Right' }]} />
      <TextField label="Footer" bind:value={s.footer} />
      <Segmented label="Footer alignment" bind:value={s.footerAlign} options={[{ value: 'l', label: 'Left' }, { value: 'c', label: 'Centre' }, { value: 'r', label: 'Right' }]} />
      <p class="hint">Tokens: {'{n}'} page, {'{total}'} pages, {'{name}'} file name. Leave a line empty to skip it.</p>
    {:else if kind === 'date'}
      <TextField label="Date" type="date" bind:value={s.date} />
      <Select label="Date format" bind:value={s.dateFmt} options={DATE_FORMATS} />
      <TextField label="Text before the date" bind:value={s.prefix} hint="For example Date: or Received: (may be empty)." />
    {:else}
      <div class="grid grid-cols-2 gap-3">
        <TextField label="Prefix" bind:value={s.batesPrefix} />
        <TextField label="Suffix" bind:value={s.batesSuffix} />
        <NumberInput label="Start number" bind:value={s.batesStart} min={0} integer />
        <NumberInput label="Digits" bind:value={s.digits} min={1} max={12} integer />
      </div>
    {/if}

    {#if kind !== 'header-footer'}
      <Select label="Position" bind:value={s.pos} options={POSITIONS} />
    {/if}
    <div class="grid grid-cols-2 gap-3">
      <NumberInput label="Text size" bind:value={s.size} min={4} max={300} suffix="pt" />
      <NumberInput label="Margin" bind:value={s.margin} min={0} max={100} suffix="mm" hint="From the page edge." />
    </div>
    <div class="grid grid-cols-[minmax(0,1fr)_auto] gap-3 items-end">
      <Select label="Font" bind:value={s.font} options={Object.entries(FONTS).map(([value, label]) => ({ value, label }))} />
      <div class="grid gap-1.5">
        <label class="label" for="{slug}-colour">Colour</label>
        <input id="{slug}-colour" type="color" bind:value={s.color} class="h-11 w-16 cursor-pointer rounded-sm border border-line-strong bg-surface p-1" />
      </div>
    </div>
    <TextField label="Pages" bind:value={s.range} placeholder="All pages" error={range?.error ?? ''}
      hint="Leave empty for all pages, or e.g. 2-, 1-3, odd, even." />
    {#if odd}<p class="hint" role="note">The standard PDF fonts cover Western European letters only; other characters will show as ?.</p>{/if}
    <button type="button" class="btn btn-primary justify-self-start" disabled={!src || busy || !!invalid} onclick={apply}>{look.button}</button>
    {#if sample}<p class="text-sm text-fg-2" aria-live="polite">First page: <span class="font-medium text-fg break-words">{sample}</span></p>{/if}
    {#if src && invalid && !range?.error}<p class="hint-error" role="alert">{invalid}</p>{/if}
  </div>

  <div class="grid gap-4 min-w-0">
    {#if busy}
      <div class="card p-5 text-sm text-fg-2" role="status">Adding text to {range?.pages?.length ?? 0} pages…</div>
    {:else if error}
      <div class="card p-5 text-fg-2" role="alert">{error}</div>
    {:else if out && src}
      <Output files={[out.file]} from={{ pages: total, size: src.file.size }}
        stale={out.key !== key ? `Press ${look.button} again to apply them.` : ''}
        note={[out.replaced ? 'Some characters were replaced with ? (not in the standard fonts).' : '', src.password ? 'The new copy has no password.' : ''].filter(Boolean).join(' ')} />
      {#if preview}
        <figure class="card p-3 grid gap-2">
          <BlobImg blob={preview} alt="Preview of page {range?.pages?.[0] ?? 1} with the added text" class="w-full h-auto rounded-md border border-line bg-white" />
          <figcaption class="text-xs text-fg-3">Page {range?.pages?.[0] ?? 1} of the new file</figcaption>
        </figure>
      {/if}
    {:else}
      <div class="card p-5 grid gap-2 text-sm text-fg-2">
        <p class="font-medium text-fg">{src ? `Ready. Press ${look.button}.` : 'Choose a PDF.'}</p>
        <p>Text is drawn with the standard PDF fonts, so it stays sharp and selectable. The file is processed in this tab and never uploaded.</p>
      </div>
    {/if}
  </div>
</div>
