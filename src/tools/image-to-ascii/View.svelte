<script lang="ts">
  import FileDrop from '../../components/FileDrop.svelte';
  import Select from '../../components/Select.svelte';
  import TextField from '../../components/TextField.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import CopyButton from '../../components/CopyButton.svelte';
  import Range from '../../components/Range.svelte';
  import { baseName } from '../../lib/files';
  import { downloadText } from '../../lib/download';
  import { openImage, type Source } from '../image-convert/image';
  import { ACCEPT } from '../image-convert/formats';
  import { readPixels, errText } from '../image-effects/canvas';
  import { RAMPS, toAscii, rowsFor, runs, asciiHtml } from './logic';

  type S = { cols: number; ramp: string; custom: string; invert: boolean; color: boolean };
  let { s, initial = [] }: { s: S; initial?: File[] } = $props();

  let file = $state<File | null>(null);
  let src = $state.raw<Source | null>(null);
  let error = $state('');

  async function open(files: File[]) {
    const f = files[0];
    file = f; src = null; error = '';
    try {
      const next = await openImage(f);
      if (file !== f) { next.close(); return; }
      src = next;
    } catch (e) { if (file === f) error = errText(e, 'This image could not be opened.'); }
  }
  $effect(() => { const cur = src; return () => cur?.close(); });
  // svelte-ignore state_referenced_locally
  if (initial.length) open(initial);

  const cols = $derived(Math.min(300, Math.max(10, Math.round(Number(s.cols)) || 80)));
  const rows = $derived(src ? rowsFor(cols, src.width, src.height) : 0);
  const ramp = $derived(s.ramp === 'custom' ? s.custom : RAMPS[s.ramp] ?? RAMPS.standard);
  const art = $derived(src ? toAscii(readPixels(src, cols, rows), ramp, s.invert) : null);
  const text = $derived(art ? art.lines.join('\n') : '');
  const bg = $derived(s.invert ? '#000000' : '#ffffff');
  const name = $derived(file ? baseName(file.name) : 'ascii');
  const newline = '\n';
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:items-start">
  <div class="grid gap-4 min-w-0">
    <FileDrop label="Image" accept={ACCEPT} onfiles={open} compact={!!file} hint="Photos, logos and high-contrast drawings work best." />
    <div class="card p-5 grid gap-4">
      <Range label="Width" bind:value={s.cols} min={20} max={240} suffix=" chars" />
      <Select label="Characters" bind:value={s.ramp} options={[
        { value: 'standard', label: 'Standard ( .:-=+*#%@)' }, { value: 'detailed', label: 'Detailed (70 characters)' },
        { value: 'simple', label: 'Simple ( .oO@)' }, { value: 'blocks', label: 'Blocks ( ░▒▓█)' }, { value: 'binary', label: 'Binary (space and #)' }, { value: 'custom', label: 'Custom…' },
      ]} />
      {#if s.ramp === 'custom'}
        <TextField label="Custom characters" bind:value={s.custom} mono hint="From lightest to densest, e.g. a space first." error={s.custom ? '' : 'Enter at least one character.'} />
      {/if}
      <Toggle label="Light on dark" bind:checked={s.invert} hint="For dark terminals and backgrounds: bright areas get the dense characters." />
      <Toggle label="Colour" bind:checked={s.color} hint="Each character takes its pixel's colour (HTML only; plain text has no colour)." />
    </div>
  </div>

  <div class="grid gap-4 min-w-0">
    {#if error}
      <div class="card p-5 text-fg-2" role="status">{error}</div>
    {:else if !art}
      <div class="card p-5 text-fg-2" role="status">Opening…</div>
    {:else}
      <div class="card p-3 grid gap-3 min-w-0">
        <p class="text-sm text-fg-2 tabular" aria-live="polite">{cols} × {rows} characters</p>
        <div class="rounded-md overflow-auto max-h-[70vh]" style="container-type:inline-size;background:{bg}">
          <p class="sr-only">ASCII art preview; use Copy text to get the characters.</p>
          <pre aria-hidden="true" class="m-0 p-2 leading-none" style="font-size:max(4px, min(13px, calc(100cqw / {cols * 0.62})));color:{s.invert ? '#ffffff' : '#000000'}">{#if s.color}{#each art.lines as line, y (y)}{#each runs(line, art.colors[y]) as r, i (i)}<span style="color:{r.color}">{r.text}</span>{/each}{newline}{/each}{:else}{text}{/if}</pre>
        </div>
        <div class="flex flex-wrap gap-2">
          <CopyButton text={text} label="Copy text" />
          <button type="button" class="btn btn-ghost" onclick={() => downloadText(text, `${name}-ascii.txt`)}>Save .txt</button>
          {#if s.color}
            <button type="button" class="btn btn-ghost" onclick={() => art && downloadText(asciiHtml(art, { background: bg, title: `${name} ASCII art` }), `${name}-ascii.html`, 'text/html')}>Save .html</button>
          {/if}
        </div>
      </div>
    {/if}
  </div>
</div>
