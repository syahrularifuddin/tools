<script lang="ts">
  import NumberInput from '../../components/NumberInput.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import ColorField from '../color-tools/ColorField.svelte';
  import CodeOut from '../color-tools/CodeOut.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum } from '../../lib/num';
  import { parseColor, css } from '../color-tools/logic';
  import { glassCode, glassStyles, validate, BACKDROPS, type Glass } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, {
    tint: '#ffffff', opacity: '20', blur: '12', saturation: '160', border: '30', radius: '16', shadow: true,
    backdrop: 'sunset', text: '#ffffff',
  });

  const g = $derived<Glass>({
    tint: parseColor(s.tint), opacity: parseNum(s.opacity), blur: parseNum(s.blur), saturation: parseNum(s.saturation),
    border: parseNum(s.border), radius: parseNum(s.radius), shadow: s.shadow,
  });
  const text = $derived(parseColor(s.text));
  const error = $derived(validate(g) ?? (text ? null : 'The text colour is not a valid colour.'));
  const st = $derived(error ? null : glassStyles(g));
  const backdrop = $derived(BACKDROPS[s.backdrop] ?? BACKDROPS.sunset);
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <ColorField label="Glass colour" bind:value={s.tint} alpha={false} hint="Usually white for frosted glass, or a dark tint." />
    <div class="grid grid-cols-2 gap-3">
      <NumberInput label="Fill opacity" bind:value={s.opacity} suffix="%" min={0} max={100} />
      <NumberInput label="Blur" bind:value={s.blur} suffix="px" min={0} max={200} />
      <NumberInput label="Saturation" bind:value={s.saturation} suffix="%" min={0} max={400} />
      <NumberInput label="Border opacity" bind:value={s.border} suffix="%" min={0} max={100} />
      <NumberInput label="Corner radius" bind:value={s.radius} suffix="px" min={0} max={500} />
    </div>
    <Toggle label="Soft shadow" bind:checked={s.shadow} />
    <div class="border-t border-line pt-4 grid gap-3">
      <Segmented label="Preview backdrop" bind:value={s.backdrop} options={Object.entries(BACKDROPS).map(([value, b]) => ({ value, label: b.label }))} />
      <ColorField label="Preview text colour" bind:value={s.text} alpha={false} />
    </div>
  </div>

  <div class="grid gap-4 min-w-0">
    {#if error || !st || !text}
      <div class="card p-5 text-fg-2" role="status">{error}</div>
    {:else}
      <div class="card overflow-hidden grid place-items-center min-h-80 p-6 sm:p-10" style:background-image={backdrop.image}>
        <div class="w-full max-w-sm p-6 grid gap-2" style:background={st.background} style:backdrop-filter={st.filter}
          style:border={st.border} style:border-radius={st.radius} style:box-shadow={st.shadow} style:color={css(text)}>
          <p class="m-0 text-xl font-bold">Frosted glass</p>
          <p class="m-0 text-sm">The colours behind this card are blurred by backdrop-filter.</p>
        </div>
      </div>
      <CodeOut code={glassCode(g)} />
    {/if}
  </div>
</div>
