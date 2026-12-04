<script lang="ts">
  import NumberInput from '../../components/NumberInput.svelte';
  import Select from '../../components/Select.svelte';
  import ColorField from '../color-tools/ColorField.svelte';
  import CodeOut from '../color-tools/CodeOut.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum } from '../../lib/num';
  import { parseColor } from '../color-tools/logic';
  import { PATTERNS, pattern, validatePattern, cssBlock, styleAttr, type PatternId } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, { pattern: 'diagonal', bg: '#f3f6fe', fg: '#1d5cf0', size: '24', weight: '50' });

  const def = $derived(PATTERNS.find((p) => p.value === s.pattern) ?? PATTERNS[0]);
  const bg = $derived(parseColor(s.bg));
  const fg = $derived(parseColor(s.fg));
  const input = $derived(bg && fg ? { pattern: def.value as PatternId, bg, fg, size: parseNum(s.size), weight: parseNum(s.weight) } : null);
  const error = $derived(!input ? 'Enter two valid colours.' : validatePattern(input));
  const decls = $derived(input && !error ? pattern(input) : []);
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <Select label="Pattern" bind:value={s.pattern} options={PATTERNS} />
    <ColorField label="Background colour" bind:value={s.bg} />
    <ColorField label="Pattern colour" bind:value={s.fg} />
    <div class="grid grid-cols-2 gap-3">
      <NumberInput label="Size" bind:value={s.size} suffix="px" min={4} max={400} hint="One repeat of the tile." />
      {#if def.weight}
        <NumberInput label="Weight" bind:value={s.weight} suffix="%" min={5} max={95}
          hint={def.value === 'dots' ? 'Dot size.' : def.value === 'grid' ? 'Line thickness.' : 'Stripe share.'} />
      {/if}
    </div>
  </div>

  <div class="grid gap-4 min-w-0">
    {#if error}
      <div class="card p-5 text-fg-2" role="status">{error}</div>
    {:else}
      <div class="card h-64 overflow-hidden" role="img" aria-label="{def.label} preview" style={styleAttr(decls)}></div>
      <CodeOut code={cssBlock('.pattern', decls)} />
    {/if}
  </div>
</div>
