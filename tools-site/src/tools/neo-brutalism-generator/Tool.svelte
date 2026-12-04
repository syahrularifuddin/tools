<script lang="ts">
  import NumberInput from '../../components/NumberInput.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import ColorField from '../color-tools/ColorField.svelte';
  import CodeOut from '../color-tools/CodeOut.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum } from '../../lib/num';
  import { parseColor } from '../color-tools/logic';
  import { px, styleAttr } from '../css-pattern-generator/logic';
  import { brutalCss, brutalDecls, brutalShadow, validateBrutal } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, {
    element: 'card', fill: '#ffde59', border: '#000000', shadow: '#000000', borderWidth: '3', offsetX: '6', offsetY: '6', radius: '8',
  });

  const cols = $derived({ fill: parseColor(s.fill), border: parseColor(s.border), shadow: parseColor(s.shadow) });
  const input = $derived(cols.fill && cols.border && cols.shadow ? {
    fill: cols.fill, border: cols.border, shadow: cols.shadow, borderWidth: parseNum(s.borderWidth),
    offsetX: parseNum(s.offsetX), offsetY: parseNum(s.offsetY), radius: parseNum(s.radius), element: s.element as 'card' | 'button',
  } : null);
  const error = $derived(!input ? 'Enter valid colours.' : validateBrutal(input));
  // Shadow and transform go through custom properties so :active can override them (inline styles would win).
  const style = $derived(input && !error
    ? `${styleAttr(brutalDecls(input).filter(([p]) => p !== 'box-shadow'))}; --sh: ${brutalShadow(input)}; --press: translate(${px(input.offsetX)}, ${px(input.offsetY)})`
    : '');
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <Segmented label="Element" bind:value={s.element} options={[{ value: 'card', label: 'Card' }, { value: 'button', label: 'Button' }]} />
    <ColorField label="Fill colour" bind:value={s.fill} alpha={false} hint="Text turns black or white to stay readable." />
    <ColorField label="Border colour" bind:value={s.border} />
    <ColorField label="Shadow colour" bind:value={s.shadow} />
    <div class="grid grid-cols-2 gap-3">
      <NumberInput label="Border width" bind:value={s.borderWidth} suffix="px" min={0} max={20} />
      <NumberInput label="Radius" bind:value={s.radius} suffix="px" min={0} max={100} />
      <NumberInput label="Shadow X" bind:value={s.offsetX} suffix="px" min={-40} max={40} />
      <NumberInput label="Shadow Y" bind:value={s.offsetY} suffix="px" min={-40} max={40} />
    </div>
  </div>

  <div class="grid gap-4 min-w-0">
    {#if error || !input}
      <div class="card p-5 text-fg-2" role="status">{error}</div>
    {:else}
      <div class="card grid min-h-64 place-items-center bg-subtle p-8">
        {#if input.element === 'card'}
          <div class="w-full max-w-xs p-6 [box-shadow:var(--sh)]" {style}>
            <p class="text-lg font-bold">Loud and clear</p>
            <p class="mt-1 text-sm">Flat colour, a thick outline and a hard shadow with no blur.</p>
          </div>
        {:else}
          <button type="button" class="px-6 py-3 [box-shadow:var(--sh)] active:[box-shadow:none] active:[transform:var(--press)]" {style}>Press me</button>
        {/if}
      </div>
      <CodeOut code={brutalCss(input)} />
    {/if}
  </div>
</div>
