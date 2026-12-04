<script lang="ts">
  import NumberInput from '../../components/NumberInput.svelte';
  import TextField from '../../components/TextField.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import ColorField from '../color-tools/ColorField.svelte';
  import CodeOut from '../color-tools/CodeOut.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum } from '../../lib/num';
  import { iPlus, iTrash } from '../../lib/icons';
  import { parseColor, css } from '../color-tools/color';
  import { shadowValue, shadowCode, validate, MAX_LAYERS, type ShadowKind } from './logic';

  // kind = 'text' on the text-shadow-generator preset.
  let { slug, kind = 'box' }: { slug: string; kind?: ShadowKind } = $props();
  const L = (x: string, y: string, blur: string, spread: string, color: string) => ({ x, y, blur, spread, color, inset: false });
  // svelte-ignore state_referenced_locally
  const isText = kind === 'text';
  const s = toolState(slug, {
    layers: isText
      ? [L('2', '2', '0', '0', '#94a3b8'), L('4', '4', '10', '0', 'rgb(15 23 42 / 0.25)')]
      : [L('0', '1', '2', '0', 'rgb(16 24 40 / 0.08)'), L('0', '12', '24', '-6', 'rgb(16 24 40 / 0.18)')],
    background: isText ? '#f8fafc' : '#eef2f7',
    fill: isText ? '#1e293b' : '#ffffff',
    radius: '16',
    fontSize: '56',
    text: 'Halo Tools',
  });

  const layers = $derived(s.layers.map((l) => ({
    x: parseNum(l.x), y: parseNum(l.y), blur: parseNum(l.blur), spread: parseNum(l.spread), color: parseColor(l.color), inset: l.inset,
  })));
  const bg = $derived(parseColor(s.background));
  const fill = $derived(parseColor(s.fill));
  const radius = $derived(parseNum(s.radius));
  const fontSize = $derived(parseNum(s.fontSize));
  const error = $derived(validate(layers, kind) ?? (!bg || !fill ? 'Fix the preview colours.' : null));
  const value = $derived(error ? '' : shadowValue(layers, kind));

  const add = () => (s.layers = [...s.layers, L('0', '4', '8', '0', 'rgb(0 0 0 / 0.2)')]);
  const remove = (i: number) => (s.layers = s.layers.filter((_, j) => j !== i));
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <h2 class="text-sm font-semibold">Shadow layers</h2>
    {#each s.layers as l, i (i)}
      <fieldset class="grid gap-2 rounded-md border border-line p-3">
        <legend class="px-1 text-[13px] font-semibold">Layer {i + 1}</legend>
        <div class="flex items-end gap-2">
          <ColorField label="Layer {i + 1} colour" bind:value={l.color} class="flex-1 min-w-0" />
          <button type="button" class="btn btn-icon btn-ghost" aria-label="Remove layer {i + 1}" disabled={s.layers.length <= 1} onclick={() => remove(i)}>
            <span class="text-[18px] flex">{@html iTrash}</span>
          </button>
        </div>
        <div class="grid grid-cols-2 gap-2 {isText ? 'sm:grid-cols-3' : 'sm:grid-cols-4'}">
          <NumberInput label="X offset" bind:value={l.x} suffix="px" />
          <NumberInput label="Y offset" bind:value={l.y} suffix="px" />
          <NumberInput label="Blur" bind:value={l.blur} suffix="px" min={0} />
          {#if !isText}<NumberInput label="Spread" bind:value={l.spread} suffix="px" />{/if}
        </div>
        {#if !isText}<Toggle label="Inset" bind:checked={l.inset} />{/if}
      </fieldset>
    {/each}
    <button type="button" class="btn btn-secondary btn-sm justify-self-start" disabled={s.layers.length >= MAX_LAYERS} onclick={add}>
      <span class="text-[16px] flex">{@html iPlus}</span>Add layer
    </button>

    <div class="border-t border-line pt-4 grid gap-3">
      <h2 class="text-sm font-semibold">Preview</h2>
      <ColorField label="Background" bind:value={s.background} alpha={false} />
      {#if isText}
        <TextField label="Preview text" bind:value={s.text} />
        <div class="grid grid-cols-2 gap-3">
          <ColorField label="Text colour" bind:value={s.fill} alpha={false} class="col-span-2" />
          <NumberInput label="Font size" bind:value={s.fontSize} suffix="px" min={8} max={200} />
        </div>
      {:else}
        <ColorField label="Box colour" bind:value={s.fill} />
        <NumberInput label="Corner radius" bind:value={s.radius} suffix="px" min={0} />
      {/if}
    </div>
  </div>

  <div class="grid gap-4 min-w-0">
    {#if error || !bg || !fill}
      <div class="card p-5 text-fg-2" role="status">{error}</div>
    {:else}
      <div class="card overflow-hidden grid place-items-center min-h-72 p-8 sm:p-12" style:background-color={css(bg)}>
        {#if isText}
          <p class="m-0 max-w-full text-center font-bold leading-tight break-words" style:color={css(fill)} style:text-shadow={value}
            style:font-size="{Number.isFinite(fontSize) && fontSize >= 8 && fontSize <= 200 ? fontSize : 56}px">{s.text || 'Halo Tools'}</p>
        {:else}
          <div class="h-40 w-56 max-w-full" style:background-color={css(fill)} style:box-shadow={value}
            style:border-radius="{Number.isFinite(radius) && radius >= 0 ? radius : 0}px" role="img" aria-label="Box with the shadow"></div>
        {/if}
      </div>
      <CodeOut code={shadowCode(layers, kind)} />
    {/if}
  </div>
</div>
