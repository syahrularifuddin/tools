<script lang="ts">
  import TextField from '../../components/TextField.svelte';
  import NumberInput from '../../components/NumberInput.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import CopyButton from '../../components/CopyButton.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum, fmt, locale } from '../../lib/num';
  import { parseList, describe, quantile, validate, ignored } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, { data: '12, 15, 11, 18, 15, 21, 9, 14, 40, 13', pct: '90' });

  const parsed = $derived(parseList(s.data, locale()));
  const error = $derived(validate(parsed));
  const r = $derived(error ? null : describe(parsed.values));
  const p = $derived(parseNum(s.pct));
  const pctOk = $derived(Number.isFinite(p) && p >= 0 && p <= 100);
  const f = (n: number) => fmt(n, { max: 6 });
  const list = (xs: number[]) => xs.map(f).join(', ');
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <TextField label="Data" bind:value={s.data} rows={6} mono hint={ignored(parsed.bad) || 'Paste numbers separated by spaces, commas or new lines.'} />
    <NumberInput label="Percentile" bind:value={s.pct} suffix="%" min={0} max={100} />
  </div>

  <div class="grid gap-4 min-w-0">
    {#if r}
      <ResultCard label="Mean" value={f(r.mean)} tone="primary" copy={String(r.mean)}
        sub="n = {r.n} · sample SD {r.n > 1 ? f(r.sdS) : 'needs 2+ values'}" />
      <div class="grid grid-cols-2 gap-3">
        <ResultCard size="sm" label="Median" value={f(r.median)} />
        <ResultCard size="sm" label={r.modes.length > 1 ? 'Modes' : 'Mode'} value={r.modes.length ? list(r.modes) : 'None'}
          copy={r.modes.length ? list(r.modes) : null} sub={r.modes.length ? `${r.modeCount} times each` : 'Every value occurs once'} />
        <ResultCard size="sm" label="Sample SD (s)" value={r.n > 1 ? f(r.sdS) : '—'} copy={r.n > 1 ? String(r.sdS) : null} />
        <ResultCard size="sm" label="Population SD (σ)" value={f(r.sdP)} />
        <ResultCard size="sm" label="Sample variance (s²)" value={r.n > 1 ? f(r.varS) : '—'} copy={r.n > 1 ? String(r.varS) : null} />
        <ResultCard size="sm" label="Population variance (σ²)" value={f(r.varP)} />
        <ResultCard size="sm" label="Minimum" value={f(r.min)} />
        <ResultCard size="sm" label="Maximum" value={f(r.max)} />
        <ResultCard size="sm" label="Range" value={f(r.range)} />
        <ResultCard size="sm" label="Sum" value={f(r.sum)} />
        <ResultCard size="sm" label="Q1 (25th percentile)" value={f(r.q1)} />
        <ResultCard size="sm" label="Q3 (75th percentile)" value={f(r.q3)} />
        <ResultCard size="sm" label="Interquartile range" value={f(r.iqr)} />
        <ResultCard size="sm" label={pctOk ? `Percentile P${fmt(p)}` : 'Percentile'} value={pctOk ? f(quantile(r.sorted, p / 100)) : '—'} />
        <ResultCard size="sm" label="Skewness" value={Number.isFinite(r.skew) ? fmt(r.skew, { max: 4 }) : '—'}
          sub={Number.isFinite(r.skew) ? '' : 'Needs 3+ values that differ'} copy={null} />
        <ResultCard size="sm" label="Outliers (1.5 × IQR)" value={r.outliers.length ? list(r.outliers) : 'None'}
          sub="Outside {f(r.lowFence)} to {f(r.highFence)}" copy={null} />
      </div>
      <section class="card p-5" aria-labelledby="sorted-h">
        <div class="flex items-center justify-between gap-3 mb-2">
          <h2 id="sorted-h" class="text-sm font-semibold">Sorted values</h2>
          <CopyButton text={r.sorted.map(String).join('\n')} small label="Copy" />
        </div>
        <!-- svelte-ignore a11y_no_noninteractive_tabindex (keyboard users must be able to scroll it) -->
        <div class="font-mono text-sm break-words max-h-40 overflow-auto" tabindex="0" role="region" aria-labelledby="sorted-h">{list(r.sorted.slice(0, 2000))}{r.n > 2000 ? ' …' : ''}</div>
      </section>
    {:else}
      <div class="card p-5 text-fg-2" role="status">{error}</div>
    {/if}
  </div>
</div>
