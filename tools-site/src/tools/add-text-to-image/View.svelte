<script lang="ts">
  import Segmented from '../../components/Segmented.svelte';
  import Select from '../../components/Select.svelte';
  import TextField from '../../components/TextField.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import FileDrop from '../../components/FileDrop.svelte';
  import { iX } from '../../lib/icons';
  import Batch from '../image-convert/Batch.svelte';
  import Range from '../image-convert/Range.svelte';
  import { ACCEPT } from '../image-convert/formats';
  import type { Source } from '../image-convert/image';
  import ColorInput from '../social-image-maker/ColorInput.svelte';
  import { ANCHORS, type Mode, type State } from './logic';

  // text: placed text; caption: a bar above/below; meme: top + bottom text; watermark: text or logo, once or tiled.
  let { s, mode, empty, initial = [] }: { s: State; mode: Mode; empty: string; initial?: File[] } = $props();
  const suffix = { text: '-text', caption: '-caption', meme: '-meme', watermark: '-watermarked' }[mode];

  let logo = $state.raw<{ src: Source; name: string } | null>(null);
  let logoError = $state('');
  $effect(() => { const cur = logo; return () => cur?.src.close(); });
  async function openLogo(files: File[]) {
    logoError = '';
    try { logo = { src: await (await import('../image-convert/image')).openImage(files[0]), name: files[0].name }; }
    catch (e) { logoError = e instanceof Error ? e.message : 'This logo could not be opened.'; }
  }

  const process = $derived.by(() => {
    const o = { ...s }, lg = o.kind === 'logo' ? logo?.src ?? null : null;
    const ink = { color: o.color, outline: o.outline / 100, outlineColor: o.outlineColor, shadow: o.shadow, font: o.font, bold: o.bold, align: o.align };
    return async (f: File) => {
      const [{ drawFile }, p] = await Promise.all([import('../image-border/draw'), import('./paint')]);
      return drawFile(f, (src) => mode === 'caption' ? p.caption(src, { ...ink, color: o.barText, outline: 0, shadow: false, text: o.caption, size: o.size, pad: o.pad, bar: o.bar, position: o.position })
        : mode === 'meme' ? p.meme(src, { top: o.top, bottom: o.bottom, upper: o.upper, size: o.size })
        : mode === 'watermark' ? p.watermark(src, { ...ink, outline: 0, shadow: false, text: o.mark, logo: lg, size: o.size, opacity: o.opacity, layout: o.layout, anchor: o.anchor, margin: o.margin, angle: o.angle, spacing: o.spacing })
        : p.text(src, { ...ink, text: o.text, x: o.x, y: o.y, size: o.size }), { format: 'same', suffix });
    };
  });

  const fonts = [{ value: 'sans', label: 'Sans serif' }, { value: 'serif', label: 'Serif' }, { value: 'mono', label: 'Monospace' }, { value: 'rounded', label: 'Rounded' }, { value: 'impact', label: 'Impact-style' }];
  const aligns = [{ value: 'left', label: 'Left' }, { value: 'center', label: 'Centre' }, { value: 'right', label: 'Right' }];
  const spotGet = () => ANCHORS.find((a) => a.fx * 100 === s.x && a.fy * 100 === s.y)?.value ?? 'custom';
  const spotSet = (v: string) => { const a = ANCHORS.find((x) => x.value === v); if (a) { s.x = a.fx * 100; s.y = a.fy * 100; } };
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-start">
  <Batch {process} multiple={mode !== 'meme'} label={mode === 'meme' ? 'Image' : 'Images'} zipName="{suffix.slice(1)}-images.zip" {empty} {initial} />

  <div class="card p-5 grid gap-4">
    {#if mode === 'text'}
      <TextField label="Text" bind:value={s.text} rows={3} hint="Line breaks are kept; long lines wrap." />
      <Select label="Position" bind:value={spotGet, spotSet} options={[...ANCHORS, { value: 'custom', label: 'Custom (sliders)' }]} />
      <Range label="Horizontal position" bind:value={s.x} min={0} max={100} suffix="%" />
      <Range label="Vertical position" bind:value={s.y} min={0} max={100} suffix="%" />
    {:else if mode === 'caption'}
      <TextField label="Caption" bind:value={s.caption} rows={2} />
      <Segmented label="Bar position" bind:value={s.position} options={[{ value: 'top', label: 'Top' }, { value: 'bottom', label: 'Bottom' }]} />
    {:else if mode === 'meme'}
      <TextField label="Top text" bind:value={s.top} />
      <TextField label="Bottom text" bind:value={s.bottom} />
      <Toggle label="Capital letters" bind:checked={s.upper} />
    {:else}
      <Segmented label="Watermark" bind:value={s.kind} options={[{ value: 'text', label: 'Text' }, { value: 'logo', label: 'Logo image' }]} />
      {#if s.kind === 'text'}
        <TextField label="Watermark text" bind:value={s.mark} />
      {:else}
        <FileDrop label="Logo image" accept={ACCEPT} compact hint="A PNG with transparency works best." onfiles={openLogo} />
        {#if logoError}<p class="hint-error" role="status">{logoError}</p>{/if}
        {#if logo}
          <p class="flex items-center gap-2 text-sm"><span class="truncate">{logo.name} · {logo.src.width} × {logo.src.height}</span>
            <button type="button" class="btn btn-icon btn-ghost btn-sm" aria-label="Remove logo" onclick={() => (logo = null)}><span class="text-[18px] flex" aria-hidden="true">{@html iX}</span></button></p>
        {:else if !logoError}<p class="hint">No logo yet: images are saved without a mark until you choose one.</p>{/if}
      {/if}
      <Segmented label="Placement" bind:value={s.layout} options={[{ value: 'single', label: 'Once' }, { value: 'tiled', label: 'Tiled' }]} />
      {#if s.layout === 'single'}
        <Select label="Position" bind:value={s.anchor} options={ANCHORS} />
        <Range label="Margin" bind:value={s.margin} min={0} max={20} suffix="%" hint="Of the image's short side." />
      {:else}
        <Range label="Angle" bind:value={s.angle} min={-90} max={90} suffix="°" />
        <Range label="Spacing" bind:value={s.spacing} min={0} max={300} suffix="%" hint="Gap between marks, as a share of the mark's width." />
      {/if}
      <Range label="Opacity" bind:value={s.opacity} min={5} max={100} suffix="%" />
    {/if}

    <Range label={mode === 'watermark' ? 'Mark width' : 'Text size'} bind:value={s.size} min={mode === 'watermark' ? 2 : 1} max={mode === 'watermark' ? 100 : 30} suffix="%"
      hint={mode === 'watermark' ? 'Of the image width.' : mode === 'meme' ? 'Largest size, as a share of the image width. Long lines shrink.' : 'Of the image width, so a batch looks the same.'} />

    {#if mode === 'caption'}
      <Range label="Padding" bind:value={s.pad} min={0} max={15} suffix="%" />
      <ColorInput label="Bar colour" bind:value={s.bar} />
      <ColorInput label="Text colour" bind:value={s.barText} />
    {:else if mode === 'text' || (mode === 'watermark' && s.kind === 'text')}
      <ColorInput label="Text colour" bind:value={s.color} />
    {/if}
    {#if mode === 'text'}
      <Range label="Outline" bind:value={s.outline} min={0} max={30} suffix="%" hint="Of the text size. Keeps text readable on busy photos." />
      {#if s.outline > 0}<ColorInput label="Outline colour" bind:value={s.outlineColor} />{/if}
      <Toggle label="Shadow" bind:checked={s.shadow} />
    {/if}
    {#if mode !== 'meme' && !(mode === 'watermark' && s.kind === 'logo')}
      <Select label="Font" bind:value={s.font} options={fonts} />
      <Toggle label="Bold" bind:checked={s.bold} />
      {#if mode !== 'watermark'}<Segmented label="Align" bind:value={s.align} options={aligns} />{/if}
    {/if}
    <p class="hint">Fonts are your system's own, so text can look slightly different on another computer. Files keep their format (GIF and BMP become PNG).</p>
  </div>
</div>
