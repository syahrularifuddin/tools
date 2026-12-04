<script lang="ts">
  import NumberInput from '../../components/NumberInput.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum, fmt, fmtPercent } from '../../lib/num';
  import { rateToDouble, validateRate, validateYears, yearsToDouble } from './logic';

  let { slug }: { slug: string } = $props();

  const s = toolState(slug, { mode: 'years', rate: '8', years: '10' });

  const rate = $derived(parseNum(s.rate) / 100);
  const years = $derived(parseNum(s.years));
  const byRate = $derived(s.mode === 'years');
  const error = $derived(byRate ? validateRate(rate) : validateYears(years));
  const d = $derived(error ? null : byRate ? yearsToDouble(rate) : rateToDouble(years));

  const yrs = (n: number) => { const t = fmt(n, { max: 2 }); return `${t} ${t === '1' ? 'year' : 'years'}`; };
  const show = (n: number) => (byRate ? yrs(n) : fmtPercent(n, 2));
  const off = (est: number, exact: number) => {
    const diff = byRate ? est - exact : (est - exact) * 100;
    const t = fmt(Math.abs(diff), { max: 2 });
    if (t === '0') return 'Matches the exact answer';
    return `${diff > 0 ? '+' : '−'}${t}${byRate ? '' : ' points'} vs exact`;
  };
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <Segmented label="Solve for" bind:value={s.mode} options={[
      { value: 'years', label: 'Time to double' }, { value: 'rate', label: 'Rate needed' },
    ]} />
    {#if byRate}
      <NumberInput label="Annual return" bind:value={s.rate} suffix="%" error={error ?? ''} />
    {:else}
      <NumberInput label="Doubling time" bind:value={s.years} suffix="years" error={error ?? ''} />
    {/if}
  </div>

  <div class="grid gap-4 min-w-0">
    {#if d}
      <ResultCard label={byRate ? 'Exact time to double' : 'Exact rate to double'} value={show(d.exact)} tone="primary"
        sub={byRate ? `At ${fmtPercent(rate, 4)} a year, compounded yearly` : `Over ${yrs(years)}, compounded yearly`} />
      <div class="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {#each d.estimates as e (e.rule)}
          <ResultCard size="sm" label="Rule of {fmt(e.rule)}" value={show(e.value)} sub={off(e.value, d.exact)} />
        {/each}
      </div>
      <p class="hint">The rules are quick mental shortcuts. 72 is closest for yearly compounding around 6–10 %; 69.3 is exact for continuous compounding.</p>
    {:else}
      <div class="card p-5 text-fg-2" role="status">{error}</div>
    {/if}
  </div>
</div>
