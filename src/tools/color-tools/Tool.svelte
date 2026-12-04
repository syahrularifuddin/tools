<script lang="ts">
  import ResultCard from '../../components/ResultCard.svelte';
  import CopyButton from '../../components/CopyButton.svelte';
  import TextField from '../../components/TextField.svelte';
  import ColorField from './ColorField.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import {
    parseColor, toHex, rgbString, hslString, hwbString, hsvString, cmykString, oklabString, oklchString,
    nearestName, contrastRatio, textOn, namedColors, num, over,
  } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, { color: '#1d5cf0', q: '' });

  const c = $derived(parseColor(s.color));
  const solid = $derived(c ? over(c, { r: 255, g: 255, b: 255, a: 1 }) : null);
  const rows = $derived(c ? [
    ['HEX', toHex(c)], ['RGB', rgbString(c)], ['HSL', hslString(c)], ['HWB', hwbString(c)], ['HSV', hsvString(c)],
    ['CMYK', cmykString(c)], ['OKLab', oklabString(c)], ['OKLCH', oklchString(c)],
  ] : []);
  const near = $derived(c ? nearestName(c) : null);
  const white = { r: 255, g: 255, b: 255, a: 1 }, black = { r: 0, g: 0, b: 0, a: 1 };
  const names = $derived([...namedColors()].filter(([n, h]) => !s.q.trim() || n.includes(s.q.trim().toLowerCase().replace(/\s+/g, '')) || h.includes(s.q.trim().toLowerCase())));
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <ColorField label="Colour" bind:value={s.color} hint="Any CSS colour: hex, rgb(), hsl(), hwb(), oklch(), oklab() or a name." />
    {#if c && solid}
      <div class="rounded-lg border border-line h-40 p-4 flex items-end font-mono text-lg font-semibold" style:background-color={toHex(solid)} style:color={textOn(solid)}>
        {toHex(c)}
      </div>
      <div class="grid grid-cols-2 gap-3">
        <ResultCard size="sm" label="Contrast on white" value="{num(contrastRatio(c, white), 2)}:1" copy={null} />
        <ResultCard size="sm" label="Contrast on black" value="{num(contrastRatio(c, black), 2)}:1" copy={null} />
      </div>
    {/if}
  </div>

  <div class="grid gap-4 min-w-0">
    {#if c && near}
      <ResultCard tone="primary" label="HEX" value={toHex(c)} sub={near.distance < 1e-6 ? `CSS name: ${near.name}` : `Nearest CSS name: ${near.name} (${near.hex})`} />
      <dl class="card divide-y divide-line">
        {#each rows as [k, v] (k)}
          <div class="flex items-center gap-3 pl-4 pr-2 py-1.5">
            <dt class="w-14 shrink-0 text-[13px] font-medium text-fg-3">{k}</dt>
            <dd class="flex-1 min-w-0 font-mono text-sm break-all">{v}</dd>
            <dd><CopyButton text={v} iconOnly label="Copy {k}" /></dd>
          </div>
        {/each}
      </dl>
    {:else}
      <div class="card p-5 text-fg-2" role="status">Enter a colour such as #1d5cf0, rgb(29 92 240) or tomato.</div>
    {/if}

    <section class="card p-4 grid gap-3" aria-labelledby="named-h">
      <h2 id="named-h" class="text-sm font-semibold">CSS named colours</h2>
      <TextField label="Filter names" bind:value={s.q} placeholder="e.g. blue or #ff" />
      <ul class="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-80 overflow-auto p-1" aria-label="Named colours">
        {#each names as [n, h] (n)}
          <li>
            <button type="button" class="w-full flex items-center gap-2 rounded-md border border-line px-2 py-1.5 pointer-coarse:min-h-11 text-left text-[13px] hover:bg-subtle" onclick={() => (s.color = n)}>
              <span class="size-5 shrink-0 rounded-sm border border-line" style:background-color={h}></span>
              <span class="truncate">{n}</span>
            </button>
          </li>
        {:else}
          <li class="col-span-full text-fg-2 text-sm">No named colour matches.</li>
        {/each}
      </ul>
    </section>
  </div>
</div>
