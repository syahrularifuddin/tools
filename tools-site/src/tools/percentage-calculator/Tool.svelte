<script lang="ts">
  import NumberInput from '../../components/NumberInput.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum, fmt } from '../../lib/num';
  import { percent, type Mode } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, { mode: 'of', x: '15', y: '200' });

  const labels: Record<Mode, [string, string, string]> = {
    of: ['Percent', 'Of value', 'Result'],
    what: ['Value', 'Total', 'Percentage of the total'],
    change: ['From', 'To', 'Percentage change'],
    diff: ['First value', 'Second value', 'Percentage difference'],
  };
  const mode = $derived(s.mode as Mode);
  const x = $derived(parseNum(s.x));
  const y = $derived(parseNum(s.y));
  const r = $derived(percent(mode, x, y));
  const f = (n: number) => fmt(n, { max: 10 });
  const p = (n: number) => (n < 0 ? `(${f(n)})` : f(n));
  const shown = $derived('value' in r ? (mode === 'of' ? f(r.value) : `${mode === 'change' && r.value > 0 ? '+' : ''}${f(r.value)}%`) : '');
  const formula = $derived.by(() => {
    if (!('value' in r)) return '';
    switch (mode) {
      case 'of': return `${p(x)} ÷ 100 × ${p(y)} = ${f(r.value)}`;
      case 'what': return `${p(x)} ÷ ${p(y)} × 100 = ${f(r.value)}%`;
      case 'change': return `(${p(y)} − ${p(x)}) ÷ |${f(x)}| × 100 = ${f(r.value)}%`;
      case 'diff': return `|${p(x)} − ${p(y)}| ÷ (|${p(x)} + ${p(y)}| ÷ 2) × 100 = ${f(r.value)}%`;
    }
  });
  const sub = $derived.by(() => {
    if (!('value' in r)) return '';
    switch (mode) {
      case 'of': return `${f(x)}% of ${f(y)} is ${f(r.value)}`;
      case 'what': return `${f(x)} is ${f(r.value)}% of ${f(y)}`;
      case 'change': return r.value === 0 ? 'No change' : `${r.value > 0 ? 'Increase' : 'Decrease'} of ${f(Math.abs(r.value))}% (by ${f(Math.abs(y - x))})`;
      case 'diff': return `Relative to their average, ${f((x + y) / 2)}`;
    }
  });
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <Segmented label="Question" bind:value={s.mode} options={[
      { value: 'of', label: 'X% of Y' }, { value: 'what', label: 'X is what % of Y' },
      { value: 'change', label: '% change' }, { value: 'diff', label: '% difference' },
    ]} />
    <div class="grid grid-cols-2 gap-3">
      <NumberInput label={labels[mode][0]} bind:value={s.x} suffix={mode === 'of' ? '%' : ''} />
      <NumberInput label={labels[mode][1]} bind:value={s.y} />
    </div>
  </div>

  <div class="grid gap-4 min-w-0">
    {#if 'value' in r}
      <ResultCard label={labels[mode][2]} value={shown} tone="primary" copy={String(r.value)} {sub} />
      <div class="card p-5">
        <p class="text-[13px] font-medium text-fg-2 mb-1">Formula</p>
        <p class="font-mono text-sm break-words">{formula}</p>
      </div>
    {:else}
      <div class="card p-5 text-fg-2" role="status">{r.error}</div>
    {/if}
  </div>
</div>
