<script lang="ts">
  import NumberInput from '../../components/NumberInput.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import ColorField from '../color-tools/ColorField.svelte';
  import CodeOut from '../color-tools/CodeOut.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum } from '../../lib/num';
  import { iPlus, iTrash, iSwap } from '../../lib/icons';
  import { parseColor, mix, css } from '../color-tools/color';
  import { gradientCss, gradientCode, validate, MAX_STOPS, type Gradient, type Kind } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, {
    kind: 'linear', angle: '135', shape: 'circle', x: '50', y: '50',
    stops: [{ color: '#ff5f6d', pos: '0' }, { color: '#ffc371', pos: '100' }],
  });

  const g = $derived<Gradient>({
    kind: s.kind as Kind, angle: parseNum(s.angle), shape: s.shape === 'ellipse' ? 'ellipse' : 'circle',
    x: parseNum(s.x), y: parseNum(s.y),
    stops: s.stops.map((t) => ({ color: parseColor(t.color), pos: parseNum(t.pos) })),
  });
  const error = $derived(validate(g));
  const bg = $derived(error ? '' : gradientCss(g));

  function add() {
    const a = parseColor(String(s.stops.at(-2)?.color ?? '#ffffff')), b = parseColor(String(s.stops.at(-1)?.color ?? '#000000'));
    const color = a && b ? css(mix(a, b, 0.5)) : '#ffffff';
    s.stops = [...s.stops, { color, pos: '50' }];
  }
  const remove = (i: number) => (s.stops = s.stops.filter((_, j) => j !== i));
  // Mirror positions so the gradient runs the other way.
  const reverse = () => (s.stops = s.stops.map((t) => ({ color: t.color, pos: String(100 - (parseNum(t.pos) || 0)) })));
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <Segmented label="Type" bind:value={s.kind} options={[{ value: 'linear', label: 'Linear' }, { value: 'radial', label: 'Radial' }, { value: 'conic', label: 'Conic' }]} />
    {#if s.kind !== 'radial'}
      <NumberInput label="Angle" bind:value={s.angle} suffix="deg" hint={s.kind === 'linear' ? '0 points up, 90 to the right.' : 'Where the sweep starts.'} />
    {/if}
    {#if s.kind === 'radial'}
      <Segmented label="Shape" bind:value={s.shape} options={[{ value: 'circle', label: 'Circle' }, { value: 'ellipse', label: 'Ellipse' }]} />
    {/if}
    {#if s.kind !== 'linear'}
      <div class="grid grid-cols-2 gap-3">
        <NumberInput label="Centre X" bind:value={s.x} suffix="%" min={0} max={100} />
        <NumberInput label="Centre Y" bind:value={s.y} suffix="%" min={0} max={100} />
      </div>
    {/if}

    <div class="border-t border-line pt-4 grid gap-3">
      <div class="flex items-center justify-between gap-2">
        <h2 class="text-sm font-semibold">Colour stops</h2>
        <button type="button" class="btn btn-ghost btn-sm" onclick={reverse}><span class="text-[16px] flex">{@html iSwap}</span>Reverse</button>
      </div>
      {#each s.stops as stop, i (i)}
        <div class="flex flex-wrap items-end gap-2">
          <ColorField label="Stop {i + 1} colour" bind:value={stop.color} class="flex-1 min-w-48" />
          <NumberInput label="Stop {i + 1} position" bind:value={stop.pos} suffix="%" min={0} max={100} class="w-28" />
          <button type="button" class="btn btn-icon btn-ghost" aria-label="Remove stop {i + 1}" disabled={s.stops.length <= 2} onclick={() => remove(i)}>
            <span class="text-[18px] flex">{@html iTrash}</span>
          </button>
        </div>
      {/each}
      <button type="button" class="btn btn-secondary btn-sm justify-self-start" disabled={s.stops.length >= MAX_STOPS} onclick={add}>
        <span class="text-[16px] flex">{@html iPlus}</span>Add stop
      </button>
    </div>
  </div>

  <div class="grid gap-4 min-w-0">
    {#if error}
      <div class="card p-5 text-fg-2" role="status">{error}</div>
    {:else}
      <div class="card h-64 sm:h-80" style:background-image={bg} role="img" aria-label="Gradient preview"></div>
      <CodeOut code={gradientCode(g)} />
    {/if}
  </div>
</div>
