<script lang="ts">
  import NumberInput from '../../components/NumberInput.svelte';
  import Select from '../../components/Select.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import ColorField from '../color-tools/ColorField.svelte';
  import CodeOut from '../color-tools/CodeOut.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum } from '../../lib/num';
  import { parseColor, toHex } from '../color-tools/logic';
  import { cssBlock, styleAttr } from '../css-pattern-generator/logic';
  import { neumorphism, validateNeu, type Light, type Shape } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, {
    color: '#e0e5ec', size: '200', radius: '40', distance: '18', intensity: '15', blur: '36', shape: 'flat', light: 'top-left',
  });

  const base = $derived(parseColor(s.color));
  const input = $derived(base ? {
    base, size: parseNum(s.size), radius: parseNum(s.radius), distance: parseNum(s.distance),
    intensity: parseNum(s.intensity), blur: parseNum(s.blur), shape: s.shape as Shape, light: s.light as Light,
  } : null);
  const error = $derived(!input ? 'Enter a valid base colour.' : validateNeu(input));
  const r = $derived(input && !error ? neumorphism(input) : null);
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <ColorField label="Base colour" bind:value={s.color} alpha={false} hint="The element and the surface behind it share this colour." />
    <Segmented label="Shape" bind:value={s.shape} options={[
      { value: 'flat', label: 'Flat' }, { value: 'concave', label: 'Concave' }, { value: 'convex', label: 'Convex' }, { value: 'pressed', label: 'Pressed' },
    ]} />
    <Select label="Light from" bind:value={s.light} options={[
      { value: 'top-left', label: 'Top left' }, { value: 'top-right', label: 'Top right' },
      { value: 'bottom-right', label: 'Bottom right' }, { value: 'bottom-left', label: 'Bottom left' },
    ]} />
    <div class="grid grid-cols-2 gap-3">
      <NumberInput label="Size" bind:value={s.size} suffix="px" min={10} max={600} />
      <NumberInput label="Radius" bind:value={s.radius} suffix="px" min={0} max={300} />
      <NumberInput label="Distance" bind:value={s.distance} suffix="px" min={0} max={100} />
      <NumberInput label="Blur" bind:value={s.blur} suffix="px" min={0} max={200} hint="About twice the distance looks soft." />
      <NumberInput label="Intensity" bind:value={s.intensity} suffix="%" min={1} max={60} hint="Shadow depth." />
    </div>
  </div>

  <div class="grid gap-4 min-w-0">
    {#if error || !r || !input}
      <div class="card p-5 text-fg-2" role="status">{error}</div>
    {:else}
      <div class="card grid min-h-80 place-items-center overflow-hidden p-10" style:background-color={toHex(input.base)}>
        <div class="aspect-square" role="img" aria-label="{s.shape} soft UI preview" style={styleAttr(r.decls)} style:width="min({input.size}px, 100%)"></div>
      </div>
      <div class="grid grid-cols-2 gap-3 text-sm">
        <p class="card flex items-center gap-2 p-3"><span class="size-5 shrink-0 rounded-full border border-line" style:background-color={r.dark}></span>Shadow <code class="font-mono">{r.dark}</code></p>
        <p class="card flex items-center gap-2 p-3"><span class="size-5 shrink-0 rounded-full border border-line" style:background-color={r.light}></span>Highlight <code class="font-mono">{r.light}</code></p>
      </div>
      <CodeOut code={cssBlock('.soft', [['width', `${input.size}px`], ['height', `${input.size}px`], ...r.decls])} />
    {/if}
  </div>
</div>
