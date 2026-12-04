<script lang="ts">
  import TextField from '../../components/TextField.svelte';
  import NumberInput from '../../components/NumberInput.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import CopyButton from '../../components/CopyButton.svelte';
  import DataTable from '../../components/DataTable.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum, fmt, locale } from '../../lib/num';
  import { parseList, describe, quantile, validate, ignored, percentRank } from './logic';

  // `focus` = preset page: 'sd' (standard-deviation) or 'percentile' (percentile-calculator) leads with that result.
  let { slug, focus = '' }: { slug: string; focus?: string } = $props();
  const s = toolState(slug, { data: '12, 15, 11, 18, 15, 21, 9, 14, 40, 13', pct: '90', rank: '' });

  const parsed = $derived(parseList(s.data, locale()));
  const error = $derived(validate(parsed));
  const r = $derived(error ? null : describe(parsed.values));
  const p = $derived(parseNum(s.pct));
  const pctOk = $derived(Number.isFinite(p) && p >= 0 && p <= 100);
  const f = (n: number) => fmt(n, { max: 6 });
  const list = (xs: number[]) => xs.map(f).join(', ');
  const x = $derived(parseNum(s.rank));
  const COMMON = [1, 5, 10, 25, 50, 75, 90, 95, 99];
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <TextField label="Data" bind:value={s.data} rows={6} mono hint={ignored(parsed.bad) || 'Paste numbers separated by spaces, commas or new lines.'} />
    <NumberInput label="Percentile" bind:value={s.pct} suffix="%" min={0} max={100} />
    {#if focus === 'percentile'}
      <NumberInput label="Value to rank" bind:value={s.rank} allowEmpty placeholder="optional" hint="Shows what percentile this value sits at." />
    {/if}
  </div>

  <div class="grid gap-4 min-w-0">
    {#if r}
      {#if focus === 'sd'}
        <ResultCard label="Sample standard deviation (s)" value={r.n > 1 ? f(r.sdS) : '—'} tone="primary" copy={r.n > 1 ? String(r.sdS) : null}
          sub={r.n > 1 ? `Population σ = ${f(r.sdP)} · mean ${f(r.mean)} · n = ${r.n}` : 'Needs 2 or more values'} />
        <section class="card p-5 text-sm grid gap-1.5" aria-labelledby="sd-steps">
          <h2 id="sd-steps" class="font-semibold">Steps</h2>
          <p>Mean x̄ = {f(r.sum)} ÷ {r.n} = <strong>{f(r.mean)}</strong></p>
          <p>Sum of squared deviations Σ(x − x̄)² = <strong>{f(r.varP * r.n)}</strong></p>
          {#if r.n > 1}<p>Sample: s² = {f(r.varP * r.n)} ÷ {r.n - 1} = {f(r.varS)}, s = √{f(r.varS)} = <strong>{f(r.sdS)}</strong></p>{/if}
          <p>Population: σ² = {f(r.varP * r.n)} ÷ {r.n} = {f(r.varP)}, σ = √{f(r.varP)} = <strong>{f(r.sdP)}</strong></p>
        </section>
      {:else if focus === 'percentile'}
        <ResultCard label={pctOk ? `Percentile P${fmt(p)}` : 'Percentile'} value={pctOk ? f(quantile(r.sorted, p / 100)) : '—'} tone="primary"
          copy={pctOk ? String(quantile(r.sorted, p / 100)) : null} sub="n = {r.n} · linear interpolation (Excel PERCENTILE.INC)" />
        {#if Number.isFinite(x)}
          <ResultCard size="sm" label="Percentile rank of {f(x)}" value="{fmt(percentRank(r.sorted, x), { max: 2 })}%" copy={null}
            sub="Share of values below it, counting ties as half" />
        {/if}
        <DataTable caption="Common percentiles" columns={[{ key: 'p', label: 'Percentile' }, { key: 'v', label: 'Value', align: 'right' }]}
          rows={COMMON.map((q) => ({ p: `P${q}`, v: f(quantile(r.sorted, q / 100)) }))} maxHeight="20rem" />
      {:else}
        <ResultCard label="Mean" value={f(r.mean)} tone="primary" copy={String(r.mean)}
          sub="n = {r.n} · sample SD {r.n > 1 ? f(r.sdS) : 'needs 2+ values'}" />
      {/if}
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
