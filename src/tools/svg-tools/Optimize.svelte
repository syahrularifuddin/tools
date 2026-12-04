<script lang="ts">
  // Optimise panel: the cleaned-up SVG, its size, preview, copy and download. Loaded when the panel is shown.
  import Select from '../../components/Select.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import CopyButton from '../../components/CopyButton.svelte';
  import { setLocalSrc } from '../../lib/media';
  import { baseName, fmtBytes } from '../../lib/files';
  import { downloadText } from '../../lib/download';
  import { fmtPercent } from '../../lib/num';
  import { iDownload } from '../../lib/icons';
  import { optimize, svgDataUrl } from './logic';

  let { source, bytes, fileName, s, checker }: {
    source: string; bytes: number; fileName: string; s: { precision: string; keepTitle: boolean }; checker: string;
  } = $props();
  const base = $derived(fileName ? baseName(fileName) : 'image');
  const uid = $props.id();

  const opt = $derived(optimize(source, { precision: Number(s.precision), keepTitle: s.keepTitle }));
  const optOut = $derived('output' in opt ? opt.output : '');
  const optBytes = $derived(new TextEncoder().encode(optOut).length);
  const optUrl = $derived(optOut ? svgDataUrl(optOut) : '');
  const optName = $derived(`${base}.min.svg`);
  let optImg = $state<HTMLImageElement | null>(null);
  $effect(() => { if (optImg) setLocalSrc(optImg, optUrl || null); });
</script>

<div class="grid gap-4 min-w-0">
  <div class="card p-5 grid gap-4 sm:grid-cols-2 items-end">
    <Select label="Decimals" bind:value={s.precision} options={[{ value: '-1', label: 'Keep numbers as they are' }, ...['0', '1', '2', '3', '4'].map((v) => ({ value: v, label: `${v} ${v === '1' ? 'decimal' : 'decimals'}` }))]} />
    <Toggle label="Keep title (accessible name)" bind:checked={s.keepTitle} />
  </div>
  {#if 'error' in opt}
    <div class="card p-5 text-fg-2" role="status">{opt.error}</div>
  {:else}
    <ResultCard tone="primary" label={optName} value={fmtBytes(optBytes)} copy={null}
      sub={optBytes < bytes ? `${fmtPercent(1 - optBytes / bytes, 1)} smaller than ${fmtBytes(bytes)}` : `Already compact (${fmtBytes(bytes)})`}>
      <div class="flex flex-wrap gap-2 mt-3">
        <button type="button" class="btn btn-primary" onclick={() => downloadText(optOut, optName, 'image/svg+xml')}><span class="text-[18px] flex">{@html iDownload}</span>Download SVG</button>
        <CopyButton text={optOut} label="Copy SVG" />
      </div>
    </ResultCard>
    <div class="card p-3 grid place-items-center min-h-32" style:background={checker}>
      {#if optUrl}<img bind:this={optImg} alt="Preview of the optimised SVG" class="max-w-full max-h-64 h-auto" />{/if}
    </div>
    <div>
      <label class="label" for="{uid}-out">Optimised SVG</label>
      <textarea id="{uid}-out" class="input font-mono text-xs" rows="6" readonly spellcheck="false" value={optOut}></textarea>
    </div>
    <p class="hint">Removed: comments, metadata, descriptions{s.keepTitle ? '' : ', titles'}, editor data (Inkscape, Sodipodi, Sketch), empty groups, extra whitespace{Number(s.precision) >= 0 ? ', extra decimals' : ''}, and anything that could run code.</p>
  {/if}
</div>
