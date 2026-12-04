<script lang="ts">
  import NumberInput from '../../components/NumberInput.svelte';
  import TextField from '../../components/TextField.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import ColorField from '../color-tools/ColorField.svelte';
  import CodeOut from '../color-tools/CodeOut.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum } from '../../lib/num';
  import { iRefresh } from '../../lib/icons';
  import { parseColor } from '../color-tools/color';
  import { cssBlock } from '../css-pattern-generator/logic';
  import { blobDecls, parseShape, randomShape, shapeText, validateBlob } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, {
    shape: '58% 42% 33% 67% / 55% 31% 69% 45%', wobble: '25', width: '280', height: '280',
    color: '#1d5cf0', gradient: true, color2: '#14b8a6',
  });

  const shape = $derived(parseShape(s.shape));
  const color = $derived(parseColor(s.color));
  const color2 = $derived(s.gradient ? parseColor(s.color2) : null);
  const wobble = $derived(parseNum(s.wobble));
  const input = $derived(shape && color && (!s.gradient || color2) ? { shape, width: parseNum(s.width), height: parseNum(s.height), color, color2 } : null);
  const error = $derived(!shape ? 'Shape needs 8 percentages like "60% 40% 30% 70% / 60% 30% 70% 40%".' : !input ? 'Enter valid colours.' : validateBlob(input));
  const decls = $derived(input && !error ? blobDecls(input) : []);

  async function randomize() {
    const rng = await import('../../lib/random');
    if (Number.isFinite(wobble)) s.shape = shapeText(randomShape(wobble, rng));
  }
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <NumberInput label="Wobble" bind:value={s.wobble} suffix="%" min={0} max={45} hint="0 is a circle; higher is more irregular." />
    <button type="button" class="btn btn-primary" onclick={randomize} disabled={!Number.isFinite(wobble) || wobble < 0 || wobble > 45}>
      <span class="text-[18px] flex">{@html iRefresh}</span><span>New blob</span>
    </button>
    <TextField label="Shape" bind:value={s.shape} mono hint="border-radius values; edit by hand or press New blob." />
    <div class="grid grid-cols-2 gap-3">
      <NumberInput label="Width" bind:value={s.width} suffix="px" min={10} max={1000} />
      <NumberInput label="Height" bind:value={s.height} suffix="px" min={10} max={1000} />
    </div>
    <ColorField label="Colour" bind:value={s.color} />
    <Toggle label="Gradient" bind:checked={s.gradient} />
    {#if s.gradient}<ColorField label="Second colour" bind:value={s.color2} />{/if}
  </div>

  <div class="grid gap-4 min-w-0">
    {#if error || !input}
      <div class="card p-5 text-fg-2" role="status">{error}</div>
    {:else}
      <div class="card grid min-h-80 place-items-center overflow-hidden bg-subtle p-8">
        <div role="img" aria-label="Blob preview" class="transition-[border-radius] duration-500 motion-reduce:transition-none"
          style:width="min({input.width}px, 100%)" style:aspect-ratio="{input.width} / {input.height}"
          style:border-radius={shapeText(input.shape)} style:background={decls[3][1]}></div>
      </div>
      <CodeOut code={cssBlock('.blob', decls)} />
    {/if}
  </div>
</div>
