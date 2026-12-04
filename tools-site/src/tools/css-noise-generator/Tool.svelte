<script lang="ts">
  import NumberInput from '../../components/NumberInput.svelte';
  import Select from '../../components/Select.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import ColorField from '../color-tools/ColorField.svelte';
  import CodeOut from '../color-tools/CodeOut.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum } from '../../lib/num';
  import { downloadText } from '../../lib/download';
  import { iDownload } from '../../lib/icons';
  import { parseColor } from '../color-tools/logic';
  import { cssBlock, styleAttr } from '../css-pattern-generator/logic';
  import { BLENDS, noiseDecls, noiseSvg, validateNoise, type Blend, type NoiseType } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, {
    color: '#1d5cf0', type: 'fractalNoise', frequency: '0.8', octaves: '4', opacity: '45', tile: '200', mono: true, blend: 'overlay',
  });

  const base = $derived(parseColor(s.color));
  const input = $derived(base ? {
    base, type: s.type as NoiseType, frequency: parseNum(s.frequency), octaves: parseNum(s.octaves),
    opacity: parseNum(s.opacity), tile: parseNum(s.tile), mono: s.mono, blend: s.blend as Blend,
  } : null);
  const error = $derived(!input ? 'Enter a valid base colour.' : validateNoise(input));
  const decls = $derived(input && !error ? noiseDecls(input) : []);
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <ColorField label="Base colour" bind:value={s.color} />
    <Segmented label="Noise type" bind:value={s.type} options={[{ value: 'fractalNoise', label: 'Fractal' }, { value: 'turbulence', label: 'Turbulence' }]} />
    <div class="grid grid-cols-2 gap-3">
      <NumberInput label="Base frequency" bind:value={s.frequency} min={0.01} max={2} hint="Higher is finer grain." />
      <NumberInput label="Octaves" bind:value={s.octaves} integer min={1} max={8} hint="More is more detail." />
      <NumberInput label="Opacity" bind:value={s.opacity} suffix="%" min={0} max={100} />
      <NumberInput label="Tile size" bind:value={s.tile} suffix="px" min={16} max={1000} />
    </div>
    <Select label="Blend mode" bind:value={s.blend} options={[...BLENDS]} />
    <Toggle label="Greyscale grain" bind:checked={s.mono} />
  </div>

  <div class="grid gap-4 min-w-0">
    {#if error || !input}
      <div class="card p-5 text-fg-2" role="status">{error}</div>
    {:else}
      <div class="card h-72 overflow-hidden" role="img" aria-label="Noise texture preview" style={styleAttr(decls)}></div>
      <CodeOut code={cssBlock('.noise', decls)} />
      <div class="flex justify-end">
        <button type="button" class="btn btn-secondary btn-sm" onclick={() => downloadText(noiseSvg(input), 'noise.svg', 'image/svg+xml')}>
          <span class="text-[18px] flex">{@html iDownload}</span><span>Download SVG tile</span>
        </button>
      </div>
    {/if}
  </div>
</div>
