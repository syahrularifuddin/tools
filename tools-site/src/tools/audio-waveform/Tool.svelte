<script lang="ts">
  import NumberInput from '../../components/NumberInput.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import Field from '../../components/Field.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum, fmtInt } from '../../lib/num';
  import { baseName, canvasToBlob, fmtBytes, makeCanvas } from '../../lib/files';
  import { downloadBlob } from '../../lib/download';
  import { blobImage } from '../../lib/media';
  import { iDownload } from '../../lib/icons';
  import Opener from '../audio-editor/Opener.svelte';
  import { peaks, type Audio } from '../audio-editor/logic';
  import { LIMITS, columns, safeColor, validate, waveformSvg, type Style } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, {
    style: 'bars', width: '1200', height: '240', bar: '3', gap: '1',
    color: '#1d5cf0', background: '#ffffff', transparent: true, normalize: true,
  });

  let audio = $state.raw<Audio | null>(null);
  let name = $state('audio');
  let pngErr = $state('');

  const o = $derived({
    width: parseNum(s.width), height: parseNum(s.height), bar: parseNum(s.bar), gap: parseNum(s.gap), style: s.style as Style,
    color: safeColor(s.color, '#1d5cf0'), background: s.transparent ? null : safeColor(s.background, '#ffffff'), normalize: s.normalize,
  });
  const error = $derived(validate(o));
  const svg = $derived(audio && !error ? waveformSvg(peaks(audio, columns(o)), o) : '');
  const svgBlob = $derived(svg ? new Blob([svg], { type: 'image/svg+xml' }) : null);
  const base = $derived(`${baseName(name)}-waveform`);

  async function savePng() {
    if (!svgBlob) return;
    pngErr = '';
    try {
      const img = await blobImage(svgBlob);
      const { canvas, ctx } = makeCanvas(o.width, o.height);
      ctx.drawImage(img, 0, 0, o.width, o.height);
      downloadBlob(await canvasToBlob(canvas, 'image/png'), `${base}.png`);
    } catch (e) {
      pngErr = e instanceof Error ? e.message : 'The PNG could not be made.';
    }
  }
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4 min-w-0">
    <Opener onopen={(a, f) => { audio = a; name = f.name; }} />
    <Segmented label="Style" bind:value={s.style} options={[{ value: 'bars', label: 'Bars' }, { value: 'wave', label: 'Filled' }, { value: 'line', label: 'Outline' }]} />
    <div class="grid grid-cols-2 gap-3">
      <NumberInput label="Width" bind:value={s.width} suffix="px" integer min={LIMITS.width[0]} max={LIMITS.width[1]} />
      <NumberInput label="Height" bind:value={s.height} suffix="px" integer min={LIMITS.height[0]} max={LIMITS.height[1]} />
      {#if s.style === 'bars'}
        <NumberInput label="Bar width" bind:value={s.bar} suffix="px" integer min={LIMITS.bar[0]} max={LIMITS.bar[1]} />
        <NumberInput label="Gap" bind:value={s.gap} suffix="px" integer min={LIMITS.gap[0]} max={LIMITS.gap[1]} />
      {/if}
    </div>
    <div class="grid grid-cols-2 gap-3">
      <Field label="Wave colour">
        {#snippet children({ id })}<input {id} type="color" bind:value={s.color} class="h-11 w-20 rounded-sm border border-line-strong bg-surface p-1" />{/snippet}
      </Field>
      {#if !s.transparent}
        <Field label="Background">
          {#snippet children({ id })}<input {id} type="color" bind:value={s.background} class="h-11 w-20 rounded-sm border border-line-strong bg-surface p-1" />{/snippet}
        </Field>
      {/if}
    </div>
    <Toggle label="Transparent background" bind:checked={s.transparent} />
    <Toggle label="Fill the height" bind:checked={s.normalize} hint="Scale so the loudest peak reaches the edges." />
  </div>

  <div class="card p-5 grid gap-4 min-w-0">
    {#if error}
      <p class="text-fg-2" role="status">{error}</p>
    {:else if svg && svgBlob}
      <div class="rounded-md border border-line bg-subtle p-2 overflow-hidden [&>svg]:block [&>svg]:max-w-full [&>svg]:h-auto [&>svg]:mx-auto" role="img" aria-label="Waveform preview">
        {@html svg}
      </div>
      <p class="text-[13px] text-fg-2 tabular" aria-live="polite">{base}.svg · {fmtInt(o.width)} × {fmtInt(o.height)} px · {fmtBytes(svgBlob.size)}</p>
      <div class="flex flex-wrap gap-3">
        <button type="button" class="btn btn-primary" onclick={() => downloadBlob(svgBlob, `${base}.svg`)}><span class="text-[18px] flex">{@html iDownload}</span>Download SVG</button>
        <button type="button" class="btn btn-secondary" onclick={savePng}><span class="text-[18px] flex">{@html iDownload}</span>Download PNG</button>
      </div>
      {#if pngErr}<p class="hint-error" role="status">{pngErr}</p>{/if}
      <p class="hint">SVG stays sharp at any size and is easy to recolour; PNG is a fixed {fmtInt(o.width)} × {fmtInt(o.height)} picture{o.background ? '' : ' with a transparent background'}.</p>
    {:else}
      <p class="text-sm text-fg-2">Open an audio file to draw its waveform as an image for a podcast cover, video or website. Pick the style, size and colours, then save it as SVG or PNG.</p>
    {/if}
  </div>
</div>
