<script lang="ts">
  import Segmented from '../../components/Segmented.svelte';
  import NumberInput from '../../components/NumberInput.svelte';
  import TextField from '../../components/TextField.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum } from '../../lib/num';
  import Batch from '../image-convert/Lazy.svelte';
  import Range from '../../components/Range.svelte';
  import type { OutFormat } from '../image-convert/formats';
  import { planResize, validateResize } from '../image-resize/logic';
  import { applyPattern, isUnique } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, { resize: true, maxW: '1920', maxH: '1920', format: 'webp', quality: 82, pattern: '{name}' });

  const r = $derived({ mode: 'fit' as const, width: s.maxW.trim() ? parseNum(s.maxW) : NaN, height: s.maxH.trim() ? parseNum(s.maxH) : NaN, percent: 100, noEnlarge: true });
  const error = $derived(s.resize ? validateResize(r) : null);
  const process = $derived.by(() => {
    if (error) return null;
    const rr = { ...r }, resize = s.resize, pattern = s.pattern;
    const o = { format: s.format as OutFormat | 'same', quality: s.quality / 100 };
    return async (f: File, index: number, count: number) => {
      const d = await (await import('../image-convert/image')).processFile(f, (w, h) => (resize ? planResize(w, h, rr) : { width: w, height: h }), o);
      const name = `${applyPattern(pattern, { name: f.name, index, count, width: d.width ?? 0, height: d.height ?? 0 })}.${d.name.split('.').pop()}`;
      return { ...d, name };
    };
  });
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-start">
  <Batch {process} multiple compare zipName="images.zip"
    empty="Choose a set of photos or screenshots. Each one is resized, converted and compressed with the settings on the right, then you download them all as a ZIP." />

  <div class="card p-5 grid gap-4">
    <Toggle label="Resize" bind:checked={s.resize} hint="Shrink to fit inside a maximum size. Smaller images are left as they are." />
    {#if s.resize}
      <div class="grid grid-cols-2 gap-3">
        <NumberInput label="Max width" bind:value={s.maxW} suffix="px" integer min={1} max={16384} allowEmpty />
        <NumberInput label="Max height" bind:value={s.maxH} suffix="px" integer min={1} max={16384} allowEmpty />
      </div>
      {#if error}<p class="hint-error" role="status">{error}</p>{/if}
    {/if}
    <Segmented label="Save as" bind:value={s.format} options={[
      { value: 'same', label: 'Same' }, { value: 'jpeg', label: 'JPEG' }, { value: 'webp', label: 'WebP' }, { value: 'png', label: 'PNG' },
    ]} />
    {#if s.format !== 'png'}
      <Range label="Quality" bind:value={s.quality} min={1} max={100} suffix="%" hint="For JPEG and WebP. 75–85 % is hard to tell from the original." />
    {/if}
    <TextField label="File names" bind:value={s.pattern} mono placeholder={'{name}'}
      hint={isUnique(s.pattern) || !s.pattern ? '{name} original name, {n} number, {w}×{h} size. The extension is added for you.' : 'Add {name} or {n}, or the ZIP will number duplicate names.'} />
    <p class="hint">EXIF rotation is applied; camera metadata and GPS are not copied.</p>
  </div>
</div>
