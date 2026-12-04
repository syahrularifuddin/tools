<script lang="ts">
  import Select from '../../components/Select.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import TextField from '../../components/TextField.svelte';
  import ColorField from '../color-tools/ColorField.svelte';
  import CodeOut from '../color-tools/CodeOut.svelte';
  import { copyText, toast } from '../../lib/clipboard';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseColor, toHex, textOn, type Rgba } from '../color-tools/color';
  import { harmony, tintsShades, scale, exportScale, HARMONIES, type Harmony } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, { base: '#1d5cf0', harmony: 'complementary', name: 'brand', as: 'css' });

  const base = $derived.by(() => { const p = parseColor(s.base); return p && p.a === 1 ? p : null; });
  const steps = $derived(base ? scale(base) : []);
  const wheel = $derived(base ? harmony(base, s.harmony as Harmony) : []);
  const ts = $derived(base ? tintsShades(base) : null);
  const code = $derived(steps.length ? exportScale(steps, s.name, s.as as 'css' | 'json' | 'theme') : '');

  async function copyHex(c: Rgba) {
    const hex = toHex(c);
    toast((await copyText(hex)) ? `Copied ${hex}` : 'Copy failed');
  }
</script>

{#snippet chip(c: Rgba, label: string, tall = false)}
  {@const hex = toHex(c)}
  <li class="min-w-0">
    <button type="button" class="w-full rounded-md border border-line px-2 text-left font-mono text-[12px] {tall ? 'h-20 py-2 flex flex-col justify-end' : 'py-2'}"
      style:background-color={hex} style:color={textOn(c)} onclick={() => copyHex(c)} aria-label="Copy {label} {hex}">
      {#if label}<span class="block font-sans font-semibold">{label}</span>{/if}
      <span class="block truncate">{hex}</span>
    </button>
  </li>
{/snippet}

<div class="grid gap-6 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <ColorField label="Base colour" bind:value={s.base} alpha={false} />
    <Select label="Harmony" bind:value={s.harmony} options={HARMONIES} />
    <TextField label="Token name" bind:value={s.name} hint="Used in the exported variable names." />
    <Segmented label="Export as" bind:value={s.as} options={[{ value: 'css', label: 'CSS' }, { value: 'theme', label: '@theme' }, { value: 'json', label: 'JSON' }]} />
    <p class="hint">Click a swatch to copy its HEX.</p>
  </div>

  <div class="grid gap-4 min-w-0">
    {#if base && ts}
      <section class="card p-4 grid gap-3" aria-labelledby="scale-h">
        <h2 id="scale-h" class="text-sm font-semibold">Scale 50–950</h2>
        <ul class="grid grid-cols-3 sm:grid-cols-6 xl:grid-cols-11 gap-2">
          {#each steps as st (st.step)}{@render chip(st.color, st.isBase ? `${st.step} ●` : String(st.step), true)}{/each}
        </ul>
        <p class="hint">● marks your base colour.</p>
      </section>
      <section class="card p-4 grid gap-3" aria-labelledby="harm-h">
        <h2 id="harm-h" class="text-sm font-semibold">{HARMONIES.find((h) => h.value === s.harmony)?.label} harmony</h2>
        <ul class="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {#each wheel as c, i (i)}{@render chip(c, '', true)}{/each}
        </ul>
      </section>
      <section class="card p-4 grid gap-3" aria-labelledby="ts-h">
        <h2 id="ts-h" class="text-sm font-semibold">Tints and shades</h2>
        <ul class="grid grid-cols-3 sm:grid-cols-9 gap-2" aria-label="Tints, 10 to 90 percent white">
          {#each ts.tints as c, i (i)}{@render chip(c, `${(i + 1) * 10}%`)}{/each}
        </ul>
        <ul class="grid grid-cols-3 sm:grid-cols-9 gap-2" aria-label="Shades, 10 to 90 percent black">
          {#each ts.shades as c, i (i)}{@render chip(c, `${(i + 1) * 10}%`)}{/each}
        </ul>
      </section>
      <CodeOut title={s.as === 'json' ? 'JSON' : 'CSS'} {code} />
    {:else}
      <div class="card p-5 text-fg-2" role="status">Enter an opaque base colour such as #1d5cf0.</div>
    {/if}
  </div>
</div>
