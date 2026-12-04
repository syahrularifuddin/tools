<script lang="ts">
  import { onMount } from 'svelte';
  import NumberInput from '../../components/NumberInput.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum, fmt, fmtInput } from '../../lib/num';
  import { getSettings } from '../../lib/storage';
  import { currentHash } from '../../lib/url';
  import { bmi, classify, whoClasses, healthyRange, prime, toMetric, switchUnits, validateBody, KG_PER_LB, type Body } from './logic';

  let { slug }: { slug: string } = $props();

  const s = toolState(slug, { units: 'metric', cm: '175', kg: '70', ft: '5', inch: '9', lb: '154' });
  const body = $derived<Body>({
    units: s.units as Body['units'], cm: parseNum(s.cm), kg: parseNum(s.kg), ft: parseNum(s.ft), inch: parseNum(s.inch), lb: parseNum(s.lb),
  });
  const m = $derived(toMetric(body));
  const error = $derived(validateBody(m.cm, m.kg));
  const b = $derived(error ? NaN : bmi(m.kg, m.cm));
  const cls = $derived(error ? -1 : classify(b));
  const range = $derived(healthyRange(m.cm));
  const imperial = $derived(s.units === 'imperial');
  const w = (kg: number) => (imperial ? `${fmt(kg / KG_PER_LB, { max: 0 })} lb` : `${fmt(kg, { max: 1, min: 1 })} kg`);

  function setUnits(u: string) {
    Object.assign(s, switchUnits(body, u as Body['units'], (n) => fmtInput(n, 1)));
    s.units = u;
  }

  onMount(() => {
    if (getSettings().units === 'imperial' && !currentHash() && s.units === 'metric') setUnits('imperial');
  });
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <Segmented label="Units" bind:value={() => s.units, setUnits} options={[{ value: 'metric', label: 'Metric (cm, kg)' }, { value: 'imperial', label: 'Imperial (ft, lb)' }]} />
    {#if imperial}
      <div class="grid grid-cols-2 gap-3">
        <NumberInput label="Feet" bind:value={s.ft} suffix="ft" min={0} />
        <NumberInput label="Inches" bind:value={s.inch} suffix="in" min={0} />
      </div>
      <NumberInput label="Weight" bind:value={s.lb} suffix="lb" min={0} />
    {:else}
      <NumberInput label="Height" bind:value={s.cm} suffix="cm" min={0} />
      <NumberInput label="Weight" bind:value={s.kg} suffix="kg" min={0} />
    {/if}
    <p class="hint">For adults 18 and over. Not for children, pregnancy or very muscular builds.</p>
  </div>

  <div class="grid gap-4 min-w-0">
    {#if error}
      <div class="card p-5 text-fg-2" role="status">{error}</div>
    {:else}
      <ResultCard label="Your BMI" value={fmt(b, { max: 1, min: 1 })} tone="primary"
        sub="{whoClasses[cls].label} · {whoClasses[cls].group}" />
      <div class="grid grid-cols-2 gap-3">
        <ResultCard size="sm" label="Healthy weight for your height" value="{w(range[0])} – {w(range[1])}" copy={null} />
        <ResultCard size="sm" label="BMI Prime" value={fmt(prime(b), { max: 2, min: 2 })} sub="1.00 = top of normal" />
      </div>

      <div class="card overflow-hidden">
        <table class="w-full text-sm">
          <caption class="text-left px-4 py-2.5 border-b border-line font-semibold">WHO adult categories</caption>
          <thead class="bg-subtle text-fg-2 text-[13px]">
            <tr><th scope="col" class="px-4 py-2 text-left font-medium">Category</th><th scope="col" class="px-4 py-2 text-right font-medium">BMI</th></tr>
          </thead>
          <tbody>
            {#each whoClasses as c, i (c.label)}
              {@const lo = i ? whoClasses[i - 1].below : 0}
              <tr class="border-t border-line {i === cls ? 'bg-tint font-semibold' : ''}" aria-current={i === cls ? 'true' : undefined}>
                <td class="px-4 py-2">{c.label}{#if i === cls}<span class="sr-only"> (you)</span>{/if}</td>
                <td class="px-4 py-2 text-right tabular whitespace-nowrap">{i === 0 ? `under ${fmt(c.below)}` : c.below === Infinity ? `${fmt(lo)} and over` : `${fmt(lo)} – ${fmt(c.below - 0.1, { max: 1 })}`}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    {/if}
    <p class="text-[13px] text-fg-2"><strong>Informational, not medical advice.</strong> BMI is a rough screening measure: it does not tell fat from muscle and does not apply to children, teenagers, pregnancy or athletes.</p>
  </div>
</div>
