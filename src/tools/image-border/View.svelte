<script lang="ts">
  import Segmented from '../../components/Segmented.svelte';
  import Select from '../../components/Select.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import Batch from '../image-convert/Batch.svelte';
  import Range from '../image-convert/Range.svelte';
  import ColorInput from '../social-image-maker/ColorInput.svelte';
  import { radiusFromPct, type Mode, type State } from './logic';

  // border: frame + padding + shadow; rounded: corners only; circle: round crop; avatar: profile picture.
  let { s, mode, empty, initial = [] }: { s: State; mode: Mode; empty: string; initial?: File[] } = $props();
  const crop = mode === 'circle' || mode === 'avatar';
  const suffix = { border: '-border', rounded: '-rounded', circle: '-circle', avatar: '-avatar' }[mode];

  const process = $derived.by(() => {
    const o = { ...s };
    const bg = o.transparent ? null : o.background;
    return async (f: File) => {
      const [{ drawFile }, paint] = await Promise.all([import('./draw'), import('./paint')]);
      if (crop) {
        return drawFile(f, (src) => paint.shape(src, {
          zoom: o.zoom / 100, panX: o.panX, panY: o.panY, size: o.size, shape: mode === 'circle' ? 'circle' : o.shape as 'circle',
          ring: o.ring, ringColor: o.ringColor, background: o.fill ? o.background : null,
        }), { format: 'png', suffix });
      }
      return drawFile(f, (src) => paint.frame(src, {
        margin: o.margin, border: o.border, borderColor: o.borderColor, shadow: o.shadow, background: bg,
        radius: radiusFromPct(o.radius, src.width, src.height),
      }), { format: bg ? 'same' : 'png', suffix });
    };
  });
  const sizes = [
    { value: 'original', label: 'Same as the crop' }, { value: '1024', label: '1024 × 1024' }, { value: '512', label: '512 × 512' },
    { value: '400', label: '400 × 400' }, { value: '256', label: '256 × 256' }, { value: '128', label: '128 × 128' },
  ];
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-start">
  <Batch {process} multiple={mode !== 'avatar'} label={mode === 'avatar' ? 'Image' : 'Images'} zipName="{suffix.slice(1)}-images.zip" {empty} {initial} />

  <div class="card p-5 grid gap-4">
    {#if crop}
      {#if mode === 'avatar'}
        <Segmented label="Shape" bind:value={s.shape} options={[{ value: 'circle', label: 'Circle' }, { value: 'rounded', label: 'Rounded' }, { value: 'square', label: 'Square' }]} />
      {/if}
      <Range label="Zoom" bind:value={s.zoom} min={100} max={400} step={5} suffix="%" />
      <Range label="Move left or right" bind:value={s.panX} min={-100} max={100} hint="-100 is the left edge, 100 the right." />
      <Range label="Move up or down" bind:value={s.panY} min={-100} max={100} hint="-100 is the top edge, 100 the bottom." />
      <Select label="Output size" bind:value={s.size} options={sizes} />
      <Range label="Ring" bind:value={s.ring} min={0} max={60} suffix=" px" hint="A border inside the edge. 0 for none." />
      {#if s.ring > 0}<ColorInput label="Ring colour" bind:value={s.ringColor} />{/if}
      <Toggle label="Fill behind the photo" bind:checked={s.fill} hint="For photos with transparent parts. Off keeps them see-through." />
      {#if s.fill}<ColorInput label="Fill colour" bind:value={s.background} />{/if}
      <p class="hint">Saved as PNG so the outside stays transparent.</p>
    {:else}
      <Range label="Corner radius" bind:value={s.radius} min={0} max={50} suffix="%" hint="Of the short side. 50 % makes it fully round." />
      {#if mode === 'border'}
        <Range label="Border" bind:value={s.border} min={0} max={200} suffix=" px" />
        {#if s.border > 0}<ColorInput label="Border colour" bind:value={s.borderColor} />{/if}
        <Range label="Padding" bind:value={s.margin} min={0} max={400} suffix=" px" hint="Background space around the image." />
        <Range label="Shadow" bind:value={s.shadow} min={0} max={100} suffix=" px" hint="Blur of a soft drop shadow. It shows in the padding." />
      {/if}
      <Toggle label="Transparent background" bind:checked={s.transparent} hint={mode === 'rounded' ? 'Off fills the cut corners with a colour.' : 'Saved as PNG when on.'} />
      {#if !s.transparent}<ColorInput label="Background" bind:value={s.background} />{/if}
      <p class="hint">{s.transparent ? 'Saved as PNG to keep transparency.' : 'Files keep their format (GIF and BMP become PNG).'}</p>
    {/if}
  </div>
</div>
