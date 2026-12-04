<script lang="ts">
  import NumberInput from '../../components/NumberInput.svelte';
  import ColorField from '../color-tools/ColorField.svelte';
  import CodeOut from '../color-tools/CodeOut.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum } from '../../lib/num';
  import { randInt } from '../../lib/random';
  import { iPlus, iTrash, iRefresh } from '../../lib/icons';
  import { parseColor, css } from '../color-tools/logic';
  import { meshImage, meshCode, validate, MAX_POINTS } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, {
    base: '#1e1b4b',
    points: [
      { color: '#ff7ab6', x: '10', y: '15', size: '50' },
      { color: '#7c5cff', x: '85', y: '10', size: '55' },
      { color: '#22d3ee', x: '25', y: '90', size: '50' },
      { color: '#fbbf24', x: '90', y: '85', size: '45' },
    ],
  });

  const base = $derived(parseColor(s.base));
  const pts = $derived(s.points.map((p) => ({ color: parseColor(p.color), x: parseNum(p.x), y: parseNum(p.y), size: parseNum(p.size) })));
  const error = $derived(validate(base, pts));

  const add = () => (s.points = [...s.points, { color: '#34d399', x: String(randInt(0, 100)), y: String(randInt(0, 100)), size: '50' }]);
  const remove = (i: number) => (s.points = s.points.filter((_, j) => j !== i));
  const shuffle = () => (s.points = s.points.map((p) => ({ ...p, x: String(randInt(0, 100)), y: String(randInt(0, 100)) })));
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <ColorField label="Base colour" bind:value={s.base} hint="Shows wherever the points fade out." />
    <div class="border-t border-line pt-4 grid gap-4">
      <div class="flex items-center justify-between gap-2">
        <h2 class="text-sm font-semibold">Colour points</h2>
        <button type="button" class="btn btn-ghost btn-sm" onclick={shuffle}><span class="text-[16px] flex">{@html iRefresh}</span>Shuffle positions</button>
      </div>
      {#each s.points as p, i (i)}
        <fieldset class="grid gap-2 rounded-md border border-line p-3">
          <legend class="px-1 text-[13px] font-semibold">Point {i + 1}</legend>
          <div class="flex items-end gap-2">
            <ColorField label="Point {i + 1} colour" bind:value={p.color} class="flex-1 min-w-0" />
            <button type="button" class="btn btn-icon btn-ghost" aria-label="Remove point {i + 1}" disabled={s.points.length <= 1} onclick={() => remove(i)}>
              <span class="text-[18px] flex">{@html iTrash}</span>
            </button>
          </div>
          <div class="grid grid-cols-3 gap-2">
            <NumberInput label="X" bind:value={p.x} suffix="%" min={0} max={100} />
            <NumberInput label="Y" bind:value={p.y} suffix="%" min={0} max={100} />
            <NumberInput label="Size" bind:value={p.size} suffix="%" min={1} max={150} />
          </div>
        </fieldset>
      {/each}
      <button type="button" class="btn btn-secondary btn-sm justify-self-start" disabled={s.points.length >= MAX_POINTS} onclick={add}>
        <span class="text-[16px] flex">{@html iPlus}</span>Add point
      </button>
    </div>
  </div>

  <div class="grid gap-4 min-w-0">
    {#if error || !base}
      <div class="card p-5 text-fg-2" role="status">{error}</div>
    {:else}
      <div class="card h-64 sm:h-96" style:background-color={css(base)} style:background-image={meshImage(pts)} role="img" aria-label="Mesh gradient preview"></div>
      <CodeOut code={meshCode(base, pts)} />
    {/if}
  </div>
</div>
