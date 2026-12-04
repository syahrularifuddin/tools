<script lang="ts">
  import { onMount } from 'svelte';
  import TextField from '../../components/TextField.svelte';
  import Select from '../../components/Select.svelte';
  import NumberInput from '../../components/NumberInput.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import CopyButton from '../../components/CopyButton.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum } from '../../lib/num';
  import { downloadBlob, downloadText } from '../../lib/download';
  import { iDownload } from '../../lib/icons';
  import { formats, samples, hints, prepare, type Format } from './logic';

  // `format` set = preset page (ean-13-barcode, upc-a-barcode) locked to one symbology.
  let { slug, format: fixed = '' }: { slug: string; format?: string } = $props();
  const start = (fixed || 'CODE128') as Format;

  const s = toolState(slug, {
    format: start, text: samples[start], width: '2', height: '100', showText: true, margin: '10', fg: '#000000', bg: '#ffffff',
  });
  const format = $derived((fixed || s.format) as Format);
  const valid = $derived(formats.some((f) => f.value === format));

  // Switching symbology: swap in a sample if the current value cannot be encoded.
  let prev = s.format;
  $effect(() => {
    if (s.format === prev) return;
    prev = s.format;
    if (valid && prepare(format, s.text).error) s.text = samples[format];
  });

  type JsBarcode = typeof import('jsbarcode');
  let lib = $state<JsBarcode | null>(null);
  let loadError = $state('');
  onMount(() => {
    import('jsbarcode').then((m) => (lib = (m.default ?? m) as JsBarcode)).catch(() => (loadError = 'The barcode library failed to load. Reload the page.'));
  });

  const clampNum = (v: string, lo: number, hi: number, d: number) => {
    const n = parseNum(v);
    return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d;
  };
  // Colours can come from a shared link: only #rrggbb reaches the SVG markup.
  const hex = (v: string, d: string) => (/^#[0-9a-f]{6}$/i.test(v) ? v : d);
  const r = $derived(valid ? prepare(format, s.text) : { data: '', error: 'Choose a format.' });
  const opts = $derived({
    format, width: clampNum(s.width, 1, 6, 2), height: clampNum(s.height, 10, 300, 100), margin: clampNum(s.margin, 0, 60, 10),
    displayValue: s.showText, lineColor: hex(s.fg, '#000000'), background: hex(s.bg, '#ffffff'), fontSize: 18, textMargin: 2,
  });
  const sizeError = $derived({
    width: !(parseNum(s.width) >= 1 && parseNum(s.width) <= 6) ? 'Between 1 and 6' : '',
    height: !(parseNum(s.height) >= 10 && parseNum(s.height) <= 300) ? 'Between 10 and 300' : '',
    margin: !(parseNum(s.margin) >= 0 && parseNum(s.margin) <= 60) ? 'Between 0 and 60' : '',
  });

  const svg = $derived.by(() => {
    if (!lib || r.error) return '';
    const el = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    try {
      lib(el, r.data, opts);
      return el.outerHTML;
    } catch {
      return '';
    }
  });

  const name = $derived(`barcode-${format.toLowerCase()}-${r.data.replace(/[^\w-]+/g, '_').slice(0, 40)}`);
  function downloadSvg() { if (svg) downloadText(svg, `${name}.svg`, 'image/svg+xml'); }
  function downloadPng() {
    if (!lib || !svg) return;
    const k = 3; // 3× the on-screen size so prints stay sharp
    const c = document.createElement('canvas');
    lib(c, r.data, { ...opts, width: opts.width * k, height: opts.height * k, margin: opts.margin * k, fontSize: opts.fontSize * k, textMargin: opts.textMargin * k });
    c.toBlob((b) => b && downloadBlob(b, `${name}.png`), 'image/png');
  }
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    {#if !fixed}<Select label="Format" bind:value={s.format} options={formats} />{/if}
    <TextField label="Barcode value" bind:value={s.text} mono error={r.error} hint={hints[format]}
      inputmode={format === 'CODE128' || format === 'CODE39' ? 'text' : 'numeric'} />
    <div class="grid grid-cols-3 gap-4">
      <NumberInput label="Bar width" bind:value={s.width} suffix="px" error={sizeError.width} />
      <NumberInput label="Height" bind:value={s.height} suffix="px" error={sizeError.height} />
      <NumberInput label="Margin" bind:value={s.margin} suffix="px" error={sizeError.margin} />
    </div>
    <div class="grid grid-cols-2 gap-4">
      <label class="block"><span class="label">Bars</span><input type="color" bind:value={s.fg} class="h-11 w-full rounded-sm border border-line-strong bg-surface p-1 cursor-pointer" /></label>
      <label class="block"><span class="label">Background</span><input type="color" bind:value={s.bg} class="h-11 w-full rounded-sm border border-line-strong bg-surface p-1 cursor-pointer" /></label>
    </div>
    <Toggle label="Show text under the bars" bind:checked={s.showText} />
  </div>

  <div class="grid gap-4 min-w-0">
    <div class="card p-5 grid gap-4">
      <div class="min-h-40 rounded-md bg-subtle grid place-items-center p-4 overflow-x-auto" aria-live="polite">
        {#if svg}
          <!-- eslint-disable-next-line no-restricted-syntax -- JsBarcode SVG: value escaped as text, colours checked by hex() -->
          <div role="img" aria-label="{formats.find((f) => f.value === format)?.label} barcode for {r.data}" class="max-w-full [&>svg]:max-w-full [&>svg]:h-auto">{@html svg}</div>
        {:else}
          <p class="text-center text-sm text-fg-2">{loadError || r.error || 'Preparing…'}</p>
        {/if}
      </div>
      {#if r.check && !r.error}
        <dl class="grid grid-cols-2 gap-3 text-sm">
          <div class="rounded-md bg-tint p-3"><dt class="text-fg-2 text-[13px]">Full number</dt><dd class="font-mono font-semibold text-lg break-all">{r.data}</dd></div>
          <div class="rounded-md bg-tint p-3"><dt class="text-fg-2 text-[13px]">Check digit</dt><dd class="font-semibold text-lg">{r.check.digit} <span class="text-[13px] font-normal text-fg-2">{r.check.added ? 'calculated' : 'valid'}</span></dd></div>
        </dl>
      {/if}
      <div class="grid grid-cols-2 gap-2">
        <button type="button" class="btn btn-primary" onclick={downloadPng} disabled={!svg}><span class="text-[16px] flex">{@html iDownload}</span>PNG</button>
        <button type="button" class="btn btn-ghost" onclick={downloadSvg} disabled={!svg}><span class="text-[16px] flex">{@html iDownload}</span>SVG</button>
      </div>
      <CopyButton text={r.error ? '' : r.data} label="Copy value" small />
    </div>
  </div>
</div>
