<script lang="ts">
  import TextField from '../../components/TextField.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { fmt, locale } from '../../lib/num';
  import { parseList, describe, validate, ignored } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, { data: '12, 15, 11, 18, 15, 21, 9' });

  const parsed = $derived(parseList(s.data, locale()));
  const error = $derived(validate(parsed));
  const r = $derived(error ? null : describe(parsed.values));
  const f = (n: number) => fmt(n, { max: 6 });
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <TextField label="Numbers" bind:value={s.data} rows={6} mono hint={ignored(parsed.bad) || 'Separate with spaces, commas or new lines.'} />
  </div>

  <div class="grid gap-4 min-w-0">
    {#if r}
      <ResultCard label="Average (mean)" value={f(r.mean)} tone="primary" copy={String(r.mean)} sub="Sum {f(r.sum)} ÷ count {r.n}" />
      <div class="grid grid-cols-2 gap-3">
        <ResultCard size="sm" label="Median" value={f(r.median)} />
        <ResultCard size="sm" label={r.modes.length > 1 ? 'Modes' : 'Mode'} value={r.modes.length ? r.modes.map(f).join(', ') : 'None'}
          copy={null} sub={r.modes.length ? `${r.modeCount} times` : 'Every value occurs once'} />
        <ResultCard size="sm" label="Sum" value={f(r.sum)} />
        <ResultCard size="sm" label="Count" value={String(r.n)} />
        <ResultCard size="sm" label="Minimum" value={f(r.min)} />
        <ResultCard size="sm" label="Maximum" value={f(r.max)} />
        <ResultCard size="sm" label="Range" value={f(r.range)} />
        <ResultCard size="sm" label="Geometric mean" value={Number.isFinite(r.geo) ? f(r.geo) : '—'}
          copy={Number.isFinite(r.geo) ? String(r.geo) : null} sub={Number.isFinite(r.geo) ? '' : 'Needs all values above 0'} />
        <ResultCard size="sm" label="Harmonic mean" value={Number.isFinite(r.harm) ? f(r.harm) : '—'}
          copy={Number.isFinite(r.harm) ? String(r.harm) : null} sub={Number.isFinite(r.harm) ? '' : 'Needs all values above 0'} />
      </div>
    {:else}
      <div class="card p-5 text-fg-2" role="status">{error}</div>
    {/if}
  </div>
</div>
