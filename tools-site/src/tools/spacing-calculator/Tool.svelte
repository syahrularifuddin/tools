<script lang="ts">
  import NumberInput from '../../components/NumberInput.svelte';
  import Select from '../../components/Select.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import TextField from '../../components/TextField.svelte';
  import CodeOut from '../color-tools/CodeOut.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum, fmt } from '../../lib/num';
  import { PRESETS, parseMults, buildScale, validate, exportScale, type Format, type PresetId } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, {
    preset: 'linear', base: '4', mults: PRESETS.linear.mults.join(', '), root: '16',
    names: 'mult', format: 'css', unit: 'rem', prefix: 'space',
  });

  const presetOptions = [...Object.entries(PRESETS).map(([value, p]) => ({ value, label: p.label })), { value: 'custom', label: 'Custom' }];
  function choose(v: string) {
    s.preset = v;
    const p = PRESETS[v as Exclude<PresetId, 'custom'>];
    if (!p) return;
    s.base = String(p.base);
    s.mults = p.mults.join(', ');
    s.names = v === 'tshirt' ? 'shirt' : 'mult';
  }

  const base = $derived(parseNum(s.base));
  const root = $derived(parseNum(s.root));
  const mults = $derived(parseMults(s.mults));
  const prefix = $derived(s.prefix.trim().replace(/[^a-z0-9_-]+/gi, '-') || 'space');
  const error = $derived(validate(base, root) ?? (typeof mults === 'string' ? mults : null));
  const tokens = $derived(error || typeof mults === 'string' ? [] : buildScale(base, mults, root, s.names === 'shirt' ? 'shirt' : 'mult'));
  const code = $derived(tokens.length ? exportScale(tokens, s.format as Format, s.unit === 'px' ? 'px' : 'rem', prefix) : '');
  const maxPx = $derived(Math.max(1, ...tokens.map((t) => t.px)));
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <Select label="Preset" bind:value={() => s.preset, choose} options={presetOptions} />
    <div class="grid grid-cols-2 gap-3">
      <NumberInput label="Base unit" bind:value={s.base} suffix="px" min={0.0001} />
      <NumberInput label="Root font size" bind:value={s.root} suffix="px" min={0.0001} />
    </div>
    <TextField label="Multipliers" bind:value={() => s.mults, (v) => { s.mults = v; s.preset = 'custom'; }} mono rows={2} hint="Separated by commas or spaces; sorted for you." />
    <Segmented label="Token names" bind:value={s.names} options={[{ value: 'mult', label: 'Multiplier' }, { value: 'shirt', label: 'T-shirt' }]} />
    <TextField label="Variable prefix" bind:value={s.prefix} mono />
  </div>

  <div class="grid gap-4 min-w-0">
    {#if error}
      <div class="card p-5 text-fg-2" role="status">{error}</div>
    {:else}
      <section class="card min-w-0" aria-labelledby="sp-h">
        <h2 id="sp-h" class="border-b border-line px-4 py-2 text-sm font-semibold">{tokens.length} tokens</h2>
        <ul class="divide-y divide-line">
          {#each tokens as t (t.name)}
            <li class="grid grid-cols-[4.5rem_4.5rem_5rem_minmax(0,1fr)] items-center gap-2 px-4 py-2 text-sm">
              <span class="font-mono truncate">{t.name}</span>
              <span class="text-right tabular-nums">{fmt(t.px, { max: 2 })}px</span>
              <span class="text-right tabular-nums text-fg-2">{fmt(t.rem, { max: 4 })}rem</span>
              <span class="h-3 rounded-xs bg-primary" aria-hidden="true" style:width="{Math.max(1, (t.px / maxPx) * 100)}%"></span>
            </li>
          {/each}
        </ul>
      </section>
      <div class="card p-4 grid gap-3 sm:grid-cols-2">
        <Segmented label="Export as" bind:value={s.format} options={[{ value: 'css', label: 'CSS' }, { value: 'json', label: 'JSON' }, { value: 'tailwind', label: 'Tailwind' }]} />
        <Segmented label="Unit" bind:value={s.unit} options={[{ value: 'rem', label: 'rem' }, { value: 'px', label: 'px' }]} />
      </div>
      <CodeOut title={s.format === 'json' ? 'JSON' : s.format === 'tailwind' ? 'Tailwind config' : 'CSS variables'} {code} />
    {/if}
  </div>
</div>
