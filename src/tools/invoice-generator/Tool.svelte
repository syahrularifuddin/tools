<script lang="ts">
  import { onMount } from 'svelte';
  import NumberInput from '../../components/NumberInput.svelte';
  import TextField from '../../components/TextField.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import FileDrop from '../../components/FileDrop.svelte';
  import type BlobImgT from '../../components/BlobImg.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum, fmt, locale } from '../../lib/num';
  import { fmtMoney, currencySymbol, currencyDigits, roundTo } from '../../lib/money';
  import { iPlus, iTrash, iDownload, iX } from '../../lib/icons';
  import iPrint from 'lucide-static/icons/printer.svg?raw';
  import { kinds, sample, totals, validate, lineError, fmtDate, fileName, type Kind, type TaxMode, type DiscountType } from './logic';
  import type { DocView } from './pdf';

  let { slug, kind = 'invoice' }: { slug: string; kind?: Kind } = $props();
  const k = kinds[kind] ?? kinds.invoice;
  const d = new Date();
  const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

  // The logo is not tool state: it stays in this tab's memory and never reaches storage or links.
  let logo = $state<Blob | null>(null);
  let logoPng: Uint8Array | undefined;
  let logoErr = $state('');
  // The logo preview component (and lib/media behind it) loads with the first logo.
  let BlobImg = $state.raw<typeof BlobImgT | null>(null);
  const s = toolState(slug, sample(kind, today), () => { logo = null; logoPng = undefined; logoErr = ''; });

  const prices = k.prices;
  const digits = currencyDigits();
  const cur = currencySymbol();
  const loc = locale();
  const money = (n: number) => fmtMoney(n);
  /** Unit prices may carry more decimals than the currency (0.335); show up to 4. */
  const price = (n: number) => {
    let dg = digits;
    while (dg < 4 && roundTo(n, dg) !== n) dg++;
    return fmtMoney(n, { digits: dg });
  };

  const lines = $derived(s.items.map((it) => ({ q: parseNum(it.q), p: prices ? parseNum(it.p) : 0 })));
  const lineErrs = $derived(lines.map(lineError));
  const input = $derived({
    lines, discount: s.discount.trim() ? parseNum(s.discount) : 0, discountType: s.discountType as DiscountType,
    tax: s.tax.trim() ? parseNum(s.tax) : 0, taxMode: s.taxMode as TaxMode, digits,
  });
  const docErr = $derived(prices ? validate(input) : null);
  const error = $derived(lineErrs.some(Boolean) ? 'Fix the highlighted items to see the totals.' : docErr);
  const r = $derived(error ? null : totals(input));

  const view: DocView | null = $derived.by(() => {
    if (!r) return null;
    const meta: [string, string][] = [];
    if (s.date) meta.push(['Date', fmtDate(s.date, loc)]);
    if (k.due && s.due) meta.push([k.due, fmtDate(s.due, loc)]);
    if (s.ref.trim()) meta.push([k.ref, s.ref.trim()]);
    const totalsRows: DocView['totals'] = [];
    if (!prices) totalsRows.push({ label: 'Total quantity', value: fmt(r.qty), strong: true });
    else {
      const pct = (n: number) => `${fmt(n, { max: 4 })}%`;
      if (r.discount || input.tax) totalsRows.push({ label: 'Subtotal', value: money(r.subtotal) });
      if (r.discount) totalsRows.push({ label: input.discountType === 'percent' ? `Discount (${pct(input.discount)})` : 'Discount', value: money(-r.discount) });
      if (input.tax && input.taxMode === 'exclusive') totalsRows.push({ label: `Tax (${pct(input.tax)})`, value: money(r.tax) });
      totalsRows.push({ label: k.total, value: money(r.total), strong: true });
      if (input.tax && input.taxMode === 'inclusive') totalsRows.push({ label: `Includes tax (${pct(input.tax)})`, value: money(r.tax) });
    }
    return {
      title: k.title, number: s.number.trim(), meta,
      parties: [{ label: k.from, text: s.from }, { label: k.to, text: s.to }],
      columns: [{ label: 'Description', right: false }, { label: k.qty, right: true }, ...(prices ? [{ label: k.price, right: true }, { label: 'Amount', right: true }] : [])],
      rows: s.items.map((it, i) => (prices ? [it.d, fmt(lines[i].q), price(lines[i].p), money(r.amounts[i])] : [it.d, fmt(lines[i].q)])),
      totals: totalsRows, notes: s.notes,
    };
  });

  function addItem() { s.items.push({ d: '', q: '1', p: prices ? '0' : '' }); }

  async function onLogo(files: File[]) {
    const f = files[0];
    logoErr = '';
    if (f.size > 10e6) { logoErr = 'Choose an image under 10 MB.'; return; }
    try {
      // Re-encode as a small PNG: it previews, prints and embeds in the PDF the same way.
      // The helpers load on first use to keep the page's up-front JS small.
      const [{ blobImage }, { makeCanvas, canvasToBlob }, img0] = await Promise.all([import('../../lib/media'), import('../../lib/files'), import('../../components/BlobImg.svelte')]);
      BlobImg = img0.default;
      const img = await blobImage(f);
      const w = img.naturalWidth || 300, h = img.naturalHeight || 150;
      const sc = Math.min(1, 600 / Math.max(w, h));
      const { canvas, ctx } = makeCanvas(w * sc, h * sc);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const png = await canvasToBlob(canvas, 'image/png');
      logoPng = new Uint8Array(await png.arrayBuffer());
      logo = png;
    } catch {
      logoErr = 'That file could not be read as an image.';
    }
  }

  let busy = $state(false);
  let pdfErr = $state('');
  async function downloadPdf() {
    if (!view) return;
    busy = true;
    pdfErr = '';
    try {
      const [{ makePdf }, { downloadBlob }] = await Promise.all([import('./pdf'), import('../../lib/download')]);
      const bytes = await makePdf(view, logoPng);
      downloadBlob(new Blob([bytes], { type: 'application/pdf' }), fileName(s.number, kind));
    } catch (e) {
      pdfErr = `The PDF could not be made: ${(e as Error).message}`;
    } finally {
      busy = false;
    }
  }

  // Printing shows only a copy of the preview (see the print stylesheet below). Ctrl+P works too.
  let paper = $state<HTMLElement>();
  onMount(() => {
    let copy: HTMLElement | null = null;
    const before = () => {
      if (!paper) return;
      copy = paper.cloneNode(true) as HTMLElement;
      copy.classList.add('print-copy');
      copy.removeAttribute('aria-label');
      document.body.append(copy);
    };
    const after = () => { copy?.remove(); copy = null; };
    window.addEventListener('beforeprint', before);
    window.addEventListener('afterprint', after);
    return () => { after(); window.removeEventListener('beforeprint', before); window.removeEventListener('afterprint', after); };
  });
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <div class="grid sm:grid-cols-2 gap-3">
      <TextField label={k.from} bind:value={s.from} rows={3} />
      <TextField label={k.to} bind:value={s.to} rows={3} />
    </div>
    <div class="grid grid-cols-2 gap-3">
      <TextField label="{k.title} number" bind:value={s.number} />
      <TextField label={k.ref} bind:value={s.ref} placeholder="Optional" />
      <TextField label="Date" type="date" bind:value={s.date} />
      {#if k.due}<TextField label={k.due} type="date" bind:value={s.due} />{/if}
    </div>

    <fieldset class="grid gap-2 min-w-0">
      <legend class="label">Items</legend>
      <div aria-hidden="true" class="hidden sm:grid gap-2 text-[13px] text-fg-3 {prices ? 'sm:grid-cols-[minmax(0,3fr)_minmax(0,1fr)_minmax(0,1.6fr)_2.75rem]' : 'sm:grid-cols-[minmax(0,3fr)_minmax(0,1fr)_2.75rem]'}">
        <span>Description</span><span class="text-right">{k.qty}</span>{#if prices}<span class="text-right">{k.price} ({cur})</span>{/if}<span></span>
      </div>
      {#each s.items as it, i (i)}
        <div class="grid gap-2 items-start {prices ? 'grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)_2.75rem] sm:grid-cols-[minmax(0,3fr)_minmax(0,1fr)_minmax(0,1.6fr)_2.75rem]' : 'grid-cols-[minmax(0,1fr)_2.75rem] sm:grid-cols-[minmax(0,3fr)_minmax(0,1fr)_2.75rem]'}">
          <input class="input {prices ? 'col-span-3' : 'col-span-2'} sm:col-span-1" aria-label="Item {i + 1} description" placeholder="Description" bind:value={it.d} autocomplete="off" />
          <!-- Below sm the column header is hidden, so qty and price get their own small labels. -->
          <span aria-hidden="true" class="sm:hidden -mb-1 text-right text-[13px] text-fg-3">{k.qty}</span>
          {#if prices}<span aria-hidden="true" class="sm:hidden -mb-1 text-right text-[13px] text-fg-3">{k.price} ({cur})</span>{/if}
          <span aria-hidden="true" class="sm:hidden"></span>
          <input class="input tabular text-right" aria-label="Item {i + 1} {k.qty.toLowerCase()}" placeholder={k.qty} inputmode="decimal" bind:value={it.q}
            aria-invalid={!Number.isFinite(lines[i]?.q)} autocomplete="off" />
          {#if prices}
            <input class="input tabular text-right" aria-label="Item {i + 1} {k.price.toLowerCase()}" placeholder={k.price} inputmode="decimal" bind:value={it.p}
              aria-invalid={!Number.isFinite(lines[i]?.p)} autocomplete="off" />
          {/if}
          <button type="button" class="btn btn-icon btn-ghost" aria-label="Remove item {i + 1}" onclick={() => s.items.splice(i, 1)}>
            <span class="text-[18px] flex">{@html iTrash}</span>
          </button>
        </div>
        {#if lineErrs[i]}<p class="hint-error -mt-1" role="status">Item {i + 1}: {lineErrs[i]}</p>{/if}
      {/each}
      <div>
        <button type="button" class="btn btn-secondary btn-sm" onclick={addItem} disabled={s.items.length >= 200}>
          <span class="text-[16px] flex">{@html iPlus}</span> Add item
        </button>
      </div>
    </fieldset>

    {#if prices}
      <div class="grid sm:grid-cols-2 gap-3">
        <div class="grid gap-2 content-start">
          <NumberInput label="Discount" bind:value={s.discount} allowEmpty min={0} suffix={s.discountType === 'percent' ? '%' : ''} prefix={s.discountType === 'amount' ? cur : ''} />
          <Segmented label="Discount type" hideLabel bind:value={s.discountType} options={[{ value: 'percent', label: 'Percent' }, { value: 'amount', label: 'Amount' }]} />
        </div>
        <div class="grid gap-2 content-start">
          <NumberInput label="Tax rate" bind:value={s.tax} allowEmpty min={0} max={100} suffix="%" />
          <Segmented label="Prices are" hideLabel bind:value={s.taxMode} options={[{ value: 'exclusive', label: 'Tax extra' }, { value: 'inclusive', label: 'Tax included' }]} />
        </div>
      </div>
    {/if}

    <TextField label="Notes" bind:value={s.notes} rows={3} hint="Payment details, terms or a thank-you." />

    <div class="grid gap-2">
      <FileDrop label="Logo" accept="image/*" compact onfiles={onLogo} hint="PNG, JPEG, WebP or SVG. Kept in this tab's memory only: never saved, remembered or put in links." />
      {#if logoErr}<p class="hint-error" role="status">{logoErr}</p>{/if}
      {#if logo}
        <div><button type="button" class="btn btn-ghost btn-sm" onclick={() => { logo = null; logoPng = undefined; }}>
          <span class="text-[16px] flex">{@html iX}</span> Remove logo
        </button></div>
      {/if}
    </div>
  </div>

  <div class="grid gap-4 min-w-0">
    {#if view && r}
      <div class="flex flex-wrap gap-2">
        <button type="button" class="btn btn-primary" onclick={downloadPdf} disabled={busy}>
          <span class="text-[18px] flex">{@html iDownload}</span> {busy ? 'Making PDF…' : 'Download PDF'}
        </button>
        <button type="button" class="btn btn-secondary" onclick={() => window.print()}>
          <span class="text-[18px] flex">{@html iPrint}</span> Print
        </button>
      </div>
      {#if pdfErr}<p class="hint-error" role="status">{pdfErr}</p>{/if}

      <article bind:this={paper} class="card p-5 sm:p-8 grid gap-6 min-w-0 text-sm" aria-label="Preview">
        <div class="flex flex-wrap items-start justify-between gap-4">
          <div class="min-h-1">{#if logo && BlobImg}<BlobImg blob={logo} alt="Logo" class="max-h-14 max-w-40 object-contain" />{/if}</div>
          <div class="ml-auto text-right">
            <h2 class="text-2xl font-bold tracking-tight">{view.title}</h2>
            {#if view.number}<p class="font-semibold mt-1">{view.number}</p>{/if}
            <dl class="mt-1 grid grid-cols-[auto_auto] justify-end gap-x-3 gap-y-0.5">
              {#each view.meta as [label, value] (label)}<dt class="text-fg-3">{label}</dt><dd>{value}</dd>{/each}
            </dl>
          </div>
        </div>
        <div class="grid sm:grid-cols-2 gap-4">
          {#each view.parties as p (p.label)}
            <div class="min-w-0">
              <p class="text-xs font-semibold uppercase tracking-wide text-fg-3">{p.label}</p>
              <p class="mt-1 whitespace-pre-line [overflow-wrap:anywhere]">{p.text}</p>
            </div>
          {/each}
        </div>
        <!-- svelte-ignore a11y_no_noninteractive_tabindex (keyboard users must be able to scroll it) -->
        <div class="overflow-x-auto -mx-1 px-1" tabindex="0" role="region" aria-label="{k.title} items">
          <table class="w-full tabular">
            <thead>
              <tr class="border-b border-line-strong text-fg-3 text-xs">
                {#each view.columns as c, ci (ci)}<th scope="col" class="py-2 font-semibold {c.right ? 'text-right pl-3 whitespace-nowrap' : 'text-left'}">{c.label}</th>{/each}
              </tr>
            </thead>
            <tbody>
              {#each view.rows as row, i (i)}
                <tr class="border-b border-line align-top">
                  {#each row as cell, j (j)}<td class="py-2 {j ? 'text-right pl-3 whitespace-nowrap' : '[overflow-wrap:anywhere] min-w-32'}">{cell}</td>{/each}
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
        <dl class="ml-auto w-full max-w-xs grid grid-cols-[1fr_auto] gap-x-4 gap-y-1.5 tabular">
          {#each view.totals as t (t.label)}
            <dt class={t.strong ? 'font-bold border-t border-line-strong pt-2' : 'text-fg-2'}>{t.label}</dt>
            <dd class="text-right {t.strong ? 'font-bold text-base border-t border-line-strong pt-2' : ''}">{t.value}</dd>
          {/each}
        </dl>
        {#if view.notes.trim()}
          <div>
            <p class="text-xs font-semibold uppercase tracking-wide text-fg-3">Notes</p>
            <p class="mt-1 whitespace-pre-line [overflow-wrap:anywhere]">{view.notes}</p>
          </div>
        {/if}
      </article>
      {#if prices}<p class="text-[13px] text-fg-3">Each line is rounded to the nearest {digits ? `0.${'0'.repeat(digits - 1)}1` : '1'} (halves away from zero); discount and tax are rounded once on the total, so the lines always add up.</p>{/if}
    {:else}
      <div class="card p-5 text-fg-2" role="status">{error}</div>
    {/if}
  </div>
</div>

<style>
  @media screen {
    :global(.print-copy) { display: none; }
  }
  /* Print only the document. Paper is white whatever the theme, so the tokens are pinned to ink-on-white here. */
  @media print {
    :global(body > *:not(.print-copy)) { display: none !important; }
    :global(.print-copy) {
      border: 0 !important; box-shadow: none !important; padding: 0 !important; background: white !important;
      --color-fg: black; --color-fg-2: #333; --color-fg-3: #555; --color-line: #bbb; --color-line-strong: #777; --color-surface: white;
      color: black;
    }
  }
</style>
