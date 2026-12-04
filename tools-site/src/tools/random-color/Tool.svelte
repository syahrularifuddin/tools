<script lang="ts">
  import { onMount } from 'svelte';
  import NumberInput from '../../components/NumberInput.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import CopyButton from '../../components/CopyButton.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum } from '../../lib/num';
  import { iRefresh } from '../../lib/icons';
  import { randomColor, validate, presets, hex, rgbText, hslText, textOn, MAX_COLORS, type Ranges, type Rgb } from './logic';

  let { slug }: { slug: string } = $props();

  const s = toolState(slug, {
    count: '5', style: 'any',
    hueFrom: '0', hueTo: '360', satFrom: '40', satTo: '90', lightFrom: '35', lightTo: '75',
  });

  const custom = $derived<Ranges>({
    hue: [parseNum(s.hueFrom), parseNum(s.hueTo)],
    sat: [parseNum(s.satFrom), parseNum(s.satTo)],
    light: [parseNum(s.lightFrom), parseNum(s.lightTo)],
  });
  const ranges = $derived(s.style === 'pastel' || s.style === 'vivid' ? presets[s.style] : s.style === 'custom' ? custom : null);
  const count = $derived(parseNum(s.count));
  const error = $derived(validate(ranges ?? presets.vivid, count));

  let nextId = 0;
  const draw = () => Array.from({ length: count }, () => ({ id: nextId++, c: randomColor(ranges) }));
  // Drawn once at render too, so the prerendered page already holds the cards and nothing below
  // them moves when the browser's own draw (onMount, after linked/remembered inputs) replaces it.
  let colors = $state<{ id: number; c: Rgb }[]>(error ? [] : draw());
  function run() {
    if (error) return;
    colors = draw();
  }
  onMount(run);

  const allHex = $derived(colors.map((x) => hex(x.c)).join('\n'));
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <NumberInput label="Colours" bind:value={s.count} integer min={1} max={MAX_COLORS} />
    <Segmented label="Style" bind:value={s.style} options={[
      { value: 'any', label: 'Any' }, { value: 'pastel', label: 'Pastel' }, { value: 'vivid', label: 'Vivid' }, { value: 'custom', label: 'Custom' },
    ]} />
    {#if s.style === 'custom'}
      <div class="grid grid-cols-2 gap-3">
        <NumberInput label="Hue from" bind:value={s.hueFrom} integer min={0} max={360} suffix="°" />
        <NumberInput label="Hue to" bind:value={s.hueTo} integer min={0} max={360} suffix="°" />
      </div>
      <p class="hint -mt-2">0 red · 120 green · 240 blue. "From" above "to" wraps through red.</p>
      <div class="grid grid-cols-2 gap-3">
        <NumberInput label="Saturation from" bind:value={s.satFrom} integer min={0} max={100} suffix="%" />
        <NumberInput label="Saturation to" bind:value={s.satTo} integer min={0} max={100} suffix="%" />
        <NumberInput label="Lightness from" bind:value={s.lightFrom} integer min={0} max={100} suffix="%" />
        <NumberInput label="Lightness to" bind:value={s.lightTo} integer min={0} max={100} suffix="%" />
      </div>
    {/if}
    <button type="button" class="btn btn-primary" onclick={run} disabled={!!error}>
      <span class="text-[18px] flex">{@html iRefresh}</span><span>Generate</span>
    </button>
  </div>

  <div class="grid gap-4 min-w-0">
    {#if error}
      <div class="card p-5 text-fg-2" role="status">{error}</div>
    {/if}
    <div class="flex items-center justify-between gap-3">
      <p class="text-sm font-semibold" aria-live="polite">{colors.length ? `${colors.length} ${colors.length === 1 ? 'colour' : 'colours'}` : 'Press Generate'}</p>
      {#if colors.length}<CopyButton text={allHex} small label="Copy all HEX" />{/if}
    </div>
    <ul class="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {#each colors as { id, c } (id)}
        {@const h = hex(c)}
        <li class="card overflow-hidden">
          <div class="h-24 p-3 flex items-end font-mono font-semibold text-lg" style:background-color={h} style:color={textOn(c)}>{h}</div>
          <dl class="divide-y divide-line">
            {#each [['HEX', h], ['RGB', rgbText(c)], ['HSL', hslText(c)]] as [k, v] (k)}
              <div class="flex items-center gap-2 pl-3 pr-1 py-1">
                <dt class="w-9 text-[12px] font-medium text-fg-3">{k}</dt>
                <dd class="flex-1 min-w-0 font-mono text-sm truncate">{v}</dd>
                <dd><CopyButton text={v} iconOnly label="Copy {k} {v}" /></dd>
              </div>
            {/each}
          </dl>
        </li>
      {/each}
    </ul>
  </div>
</div>
