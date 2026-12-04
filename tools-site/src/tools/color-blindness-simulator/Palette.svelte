<script lang="ts">
  // The palette checker, loaded right after the page so its colour maths stays out of the first bundle.
  import TextField from '../../components/TextField.svelte';
  import { parseColor, toHex } from '../color-tools/logic';
  import { TYPES, simulateColor, splitColors, confusable } from './logic';
  import type { RGB } from '../image-effects/ops';

  let { s }: { s: { colors: string } } = $props();

  const parsed = $derived(splitColors(s.colors).map((t) => ({ t, c: parseColor(t) })));
  const bad = $derived(parsed.filter((p) => !p.c).map((p) => p.t));
  const colors = $derived(parsed.flatMap((p) => (p.c ? [[p.c.r, p.c.g, p.c.b] as RGB] : [])));
  const hex = ([r, g, b]: RGB) => toHex({ r, g, b, a: 1 });
  const rows = $derived(TYPES.map((t) => ({
    ...t, sims: colors.map((c) => simulateColor(c, t.value)),
    pairs: confusable(colors, t.value).map(([i, j]) => `${hex(colors[i])} and ${hex(colors[j])}`),
  })));
</script>

{#snippet strip(list: RGB[])}
<ul class="flex flex-wrap gap-2">
  {#each list as c, i (i)}
    <li class="grid gap-1 justify-items-center">
      <span class="block size-12 rounded-md border border-line" style="background:{hex(c)}"></span>
      <span class="text-[11px] text-fg-3 tabular">{hex(c)}</span>
    </li>
  {/each}
</ul>
{/snippet}

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <TextField label="Palette colours" rows={4} mono bind:value={s.colors}
      hint="Hex, rgb(), hsl() or CSS names, separated by commas, spaces or new lines (up to 24)."
      error={bad.length ? `Not a colour: ${bad.slice(0, 3).join(', ')}` : ''} />
    <p class="hint">Pairs that look different to you but close under a type are flagged, so you can add labels, patterns or more lightness contrast.</p>
  </div>
  <div class="card p-5 grid gap-5 min-w-0" aria-live="polite">
    {#if !colors.length}
      <p class="text-fg-2" role="status">Enter at least one colour.</p>
    {:else}
      <div class="grid gap-2">
        <p class="text-sm font-semibold">Normal vision</p>
        {@render strip(colors)}
      </div>
      {#each rows as r (r.value)}
        <div class="grid gap-2 border-t border-line pt-4">
          <p class="text-sm"><span class="font-semibold">{r.label}</span> <span class="text-fg-3">· {r.note}</span></p>
          {@render strip(r.sims)}
          {#if r.pairs.length}
            <p class="text-[13px] text-warn">Hard to tell apart: {r.pairs.join('; ')}</p>
          {/if}
        </div>
      {/each}
    {/if}
  </div>
</div>
