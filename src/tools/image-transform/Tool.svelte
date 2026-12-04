<script lang="ts">
  import Segmented from '../../components/Segmented.svelte';
  import Select from '../../components/Select.svelte';
  import NumberInput from '../../components/NumberInput.svelte';
  import TextField from '../../components/TextField.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import Field from '../../components/Field.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum } from '../../lib/num';
  import Batch from '../image-convert/Lazy.svelte';
  import Range from '../image-convert/Range.svelte';
    import { parseRatio, ratioCrop, type Anchor } from './logic';

  // mode: which sections show. 'all' = rotate + flip + crop + frame.
  let { slug, mode = 'all', batch = false }: { slug: string; mode?: 'all' | 'rotate' | 'flip' | 'crop'; batch?: boolean } = $props();
  const show = (k: 'rotate' | 'flip' | 'crop' | 'frame') => mode === 'all' || mode === k;
  const s = toolState(slug, {
    turn: mode === 'rotate' || mode === 'all' ? '90' : '0', fine: 0, straighten: true,
    flipH: mode === 'flip', flipV: false,
    ratio: mode === 'crop' ? '1:1' : 'none', custom: '3:2', anchor: 'center',
    pad: '0', color: '#ffffff',
  });

  const ratio = $derived(s.ratio === 'none' ? null : parseRatio(s.ratio === 'custom' ? s.custom : s.ratio));
  const ratioError = $derived(s.ratio === 'custom' && !ratio ? 'Enter a ratio like 3:2 or 1.5' : '');
  const pad = $derived(show('frame') ? parseNum(s.pad) : 0);
  const padError = $derived(Number.isFinite(pad) && pad >= 0 && pad <= 2000 ? '' : 'Enter 0 to 2000 px');

  const process = $derived.by(() => {
    if (ratioError || padError) return null;
    const t = {
      rotate: (show('rotate') ? Number(s.turn) + s.fine : 0), straighten: s.straighten, flipH: show('flip') && s.flipH, flipV: show('flip') && s.flipV,
      ratio: show('crop') ? ratio : null, anchor: s.anchor as Anchor, pad: Math.round(pad), color: s.color,
    };
    const o = { format: 'same' as const, quality: 0.92, suffix: '-edited' };
    return async (f: File) => (await import('../image-convert/image')).processFile(f, (w, h) => {
      const crop = t.ratio ? ratioCrop(w, h, t.ratio, t.anchor) : null;
      return {
        crop, width: crop ? crop.w : w, height: crop ? crop.h : h,
        rotate: t.rotate, straighten: t.rotate % 90 !== 0 && t.straighten, flipH: t.flipH, flipV: t.flipV,
        pad: t.pad, background: t.pad || (t.rotate % 90 !== 0 && !t.straighten) ? t.color : null,
      };
    }, o);
  });
  const turns = [{ value: '0', label: '0°' }, { value: '90', label: '90°' }, { value: '180', label: '180°' }, { value: '270', label: '270°' }];
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-start">
  <Batch {process} multiple zipName="edited-images.zip"
    empty={batch || mode === 'all'
      ? 'Choose one or more images. The same rotation, flip, crop and frame are applied to each; download them one by one or as a ZIP.'
      : mode === 'flip' ? 'Choose an image to mirror it horizontally or vertically.'
      : mode === 'crop' ? 'Choose images to crop them all to the same aspect ratio.'
      : 'Choose an image to rotate it in 90° steps or straighten a tilted horizon.'} />

  <div class="card p-5 grid gap-4">
    {#if show('rotate')}
      <Segmented label="Rotate clockwise" bind:value={s.turn} options={turns} />
      <Range label="Straighten" bind:value={s.fine} min={-45} max={45} step={0.5} suffix="°" hint="Fine angle on top of the 90° steps." />
      {#if s.fine !== 0}
        <Toggle label="Zoom to hide the corners" bind:checked={s.straighten} hint="Off: the canvas grows and the corners are filled with the background colour." />
      {/if}
    {/if}
    {#if show('flip')}
      <div class="grid gap-1">
        <span class="label">Flip</span>
        <Toggle label="Mirror horizontally (left ↔ right)" bind:checked={s.flipH} />
        <Toggle label="Mirror vertically (top ↕ bottom)" bind:checked={s.flipV} />
      </div>
    {/if}
    {#if show('crop')}
      <Select label="Crop to ratio" bind:value={s.ratio} options={[
        { value: 'none', label: 'No crop' }, { value: '1:1', label: '1:1 square' }, { value: '4:3', label: '4:3' }, { value: '3:2', label: '3:2' },
        { value: '16:9', label: '16:9 wide' }, { value: '4:5', label: '4:5 portrait post' }, { value: '9:16', label: '9:16 story' }, { value: 'custom', label: 'Custom…' },
      ]} />
      {#if s.ratio === 'custom'}<TextField label="Custom ratio" bind:value={s.custom} placeholder="3:2" error={ratioError} />{/if}
      {#if s.ratio !== 'none'}
        <Segmented label="Keep" bind:value={s.anchor} options={[
          { value: 'center', label: 'Centre' }, { value: 'top', label: 'Top' }, { value: 'bottom', label: 'Bottom' }, { value: 'left', label: 'Left' }, { value: 'right', label: 'Right' },
        ]} />
      {/if}
    {/if}
    {#if show('frame')}
      <NumberInput label="Frame" bind:value={s.pad} suffix="px" integer min={0} max={2000} hint="A plain border around the image. 0 for none." />
    {/if}
    {#if (show('frame') && pad > 0) || (show('rotate') && s.fine !== 0 && !s.straighten)}
      <Field label="Background colour">
        {#snippet children({ id })}<input {id} type="color" bind:value={s.color} class="h-11 w-20 rounded-sm border border-line-strong bg-surface p-1" />{/snippet}
      </Field>
    {/if}
    <p class="hint">Files keep their format (GIF and BMP become PNG). JPEG and WebP are saved at 92 % quality.</p>
  </div>
</div>
