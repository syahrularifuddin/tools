<script lang="ts">
  import Select from '../../components/Select.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import TextField from '../../components/TextField.svelte';
  import Batch from '../image-convert/Batch.svelte';
  import Range from '../image-convert/Range.svelte';
  import ColorInput from '../social-image-maker/ColorInput.svelte';
  import { LOOKS } from '../social-image-maker/logic';
  import type { Chrome, State } from './logic';

  let { s, empty, initial = [] }: { s: State; empty: string; initial?: File[] } = $props();
  const windowed = $derived(s.chrome === 'macos' || s.chrome === 'windows' || s.chrome === 'browser');

  const process = $derived.by(() => {
    const look = LOOKS.find((l) => l.id === s.look);
    const o = {
      chrome: s.chrome as Chrome, dark: s.theme === 'dark', title: windowed ? s.title : '', corner: s.corner, padding: s.padding,
      shadow: s.shadow, bg: s.bg as 'gradient', bg1: look && s.bg === 'gradient' ? look.bg1 : s.bg1, bg2: look ? look.bg2 : s.bg2, angle: s.angle,
    };
    const suffix = o.chrome === 'phone' || o.chrome === 'laptop' ? '-mockup' : '-framed';
    return async (f: File) => {
      const [{ drawFile }, { studio }] = await Promise.all([import('../image-border/draw'), import('./paint')]);
      return drawFile(f, (src) => studio(src, o), { format: 'png', suffix });
    };
  });
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-start">
  <Batch {process} multiple zipName="framed-screenshots.zip" label="Screenshots" {empty} {initial} />

  <div class="card p-5 grid gap-4">
    <Select label="Frame" bind:value={s.chrome} options={[
      { value: 'none', label: 'No frame (rounded image)' }, { value: 'macos', label: 'Window, three dots' }, { value: 'windows', label: 'Window, buttons on the right' },
      { value: 'browser', label: 'Browser window' }, { value: 'phone', label: 'Phone' }, { value: 'laptop', label: 'Laptop' },
    ]} />
    {#if s.chrome !== 'none'}<Segmented label="Frame colour" bind:value={s.theme} options={[{ value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }]} />{/if}
    {#if windowed}
      <TextField label={s.chrome === 'browser' ? 'Address' : 'Window title'} bind:value={s.title} placeholder={s.chrome === 'browser' ? 'example.com' : 'Optional'} />
    {/if}
    {#if s.chrome !== 'phone' && s.chrome !== 'laptop'}<Range label="Corner radius" bind:value={s.corner} min={0} max={40} />{/if}
    <Segmented label="Background" bind:value={s.bg} options={[{ value: 'gradient', label: 'Gradient' }, { value: 'solid', label: 'Colour' }, { value: 'none', label: 'Transparent' }]} />
    {#if s.bg === 'gradient'}
      <Select label="Colours" bind:value={s.look} options={[...LOOKS.map((l) => ({ value: l.id, label: l.label })), { value: 'custom', label: 'Custom…' }]} />
      {#if s.look === 'custom'}
        <div class="grid grid-cols-2 gap-3"><ColorInput label="From" bind:value={s.bg1} /><ColorInput label="To" bind:value={s.bg2} /></div>
        <Range label="Angle" bind:value={s.angle} min={0} max={360} step={5} suffix="°" />
      {/if}
    {:else if s.bg === 'solid'}
      <ColorInput label="Background colour" bind:value={s.bg1} />
    {/if}
    <Range label="Padding" bind:value={s.padding} min={0} max={40} suffix="%" hint="Of the frame's long side. The shadow shows in it." />
    <Range label="Shadow" bind:value={s.shadow} min={0} max={100} suffix="%" />
    <p class="hint">The screenshot keeps its full resolution; the frame is drawn around it. Saved as PNG.</p>
  </div>
</div>
