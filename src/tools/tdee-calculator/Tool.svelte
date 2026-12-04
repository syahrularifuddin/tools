<script lang="ts">
  import { onMount } from 'svelte';
  import NumberInput from '../../components/NumberInput.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import Select from '../../components/Select.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum, fmt, fmtInput, fmtInt } from '../../lib/num';
  import { getSettings } from '../../lib/storage';
  import { currentHash } from '../../lib/url';
  import { toMetric, switchUnits, type Body } from '../bmi-calculator/logic';
  import { activities, bmrBy, formulas, targets, validate, floorFor, type Formula, type Sex } from './logic';

  let { slug }: { slug: string } = $props();

  const s = toolState(slug, {
    units: 'metric', sex: 'male', age: '30', cm: '180', kg: '80', ft: '5', inch: '11', lb: '176', bodyFat: '',
    activity: 'moderate', formula: 'mifflin',
  });
  const body = $derived<Body>({
    units: s.units as Body['units'], cm: parseNum(s.cm), kg: parseNum(s.kg), ft: parseNum(s.ft), inch: parseNum(s.inch), lb: parseNum(s.lb),
  });
  const input = $derived({ sex: s.sex as Sex, age: parseNum(s.age), ...toMetric(body), bodyFat: s.bodyFat.trim() ? parseNum(s.bodyFat) : NaN });
  const formula = $derived(s.formula as Formula);
  const error = $derived(validate(input, formula));
  const act = $derived(activities.find((a) => a.id === s.activity) ?? activities[2]);
  const bmr = $derived(error ? NaN : bmrBy[formula](input));
  const tdee = $derived(bmr * act.factor);
  const others = $derived(error ? [] : (Object.keys(formulas) as Formula[])
    .filter((f) => f !== formula && (f !== 'katch' || Number.isFinite(input.bodyFat)))
    .map((f) => ({ f, bmr: bmrBy[f](input) })));
  const rows = $derived(error ? [] : targets(tdee, input.sex));
  const kcal = (n: number) => `${fmtInt(Math.round(n))} kcal`;
  const imperial = $derived(s.units === 'imperial');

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
    <div class="grid grid-cols-2 gap-3 items-start">
      <Segmented label="Sex" bind:value={s.sex} options={[{ value: 'male', label: 'Male' }, { value: 'female', label: 'Female' }]} />
      <NumberInput label="Age" bind:value={s.age} suffix="years" min={15} max={100} />
    </div>
    {#if imperial}
      <div class="grid grid-cols-2 gap-3">
        <NumberInput label="Feet" bind:value={s.ft} suffix="ft" min={0} />
        <NumberInput label="Inches" bind:value={s.inch} suffix="in" min={0} />
      </div>
      <NumberInput label="Weight" bind:value={s.lb} suffix="lb" min={0} />
    {:else}
      <div class="grid grid-cols-2 gap-3">
        <NumberInput label="Height" bind:value={s.cm} suffix="cm" min={0} />
        <NumberInput label="Weight" bind:value={s.kg} suffix="kg" min={0} />
      </div>
    {/if}
    <Select label="Activity level" bind:value={s.activity}
      options={activities.map((a) => ({ value: a.id, label: `${a.label} (×${a.factor}): ${a.hint}` }))} />
    <NumberInput label="Body fat" bind:value={s.bodyFat} suffix="%" allowEmpty min={3} max={70} hint="Optional. Needed for Katch–McArdle." />
    <Select label="BMR formula" bind:value={s.formula}
      options={(Object.keys(formulas) as Formula[]).map((f) => ({ value: f, label: f === 'mifflin' ? `${formulas[f]} (recommended)` : formulas[f] }))} />
  </div>

  <div class="grid gap-4 min-w-0">
    {#if error}
      <div class="card p-5 text-fg-2" role="status">{error}</div>
    {:else}
      <ResultCard label="Maintenance calories (TDEE)" value="{kcal(tdee)} / day" tone="primary" copy={String(Math.round(tdee))}
        sub="BMR {kcal(bmr)} × {act.factor} ({act.label.toLowerCase()})" />
      <div class="grid grid-cols-2 gap-3">
        <ResultCard size="sm" label="BMR, {formulas[formula]}" value={kcal(bmr)} copy={String(Math.round(bmr))} />
        {#each others as o (o.f)}
          <ResultCard size="sm" label="BMR, {formulas[o.f]}" value={kcal(o.bmr)} copy={String(Math.round(o.bmr))} />
        {/each}
      </div>

      <div class="card overflow-hidden">
        <table class="w-full text-sm">
          <caption class="text-left px-4 py-2.5 border-b border-line font-semibold">Daily calorie targets</caption>
          <thead class="bg-subtle text-fg-2 text-[13px]">
            <tr><th scope="col" class="px-4 py-2 text-left font-medium">Goal</th><th scope="col" class="px-4 py-2 text-right font-medium">kcal / day</th></tr>
          </thead>
          <tbody>
            {#each rows as r (r.delta)}
              <tr class="border-t border-line {r.delta === 0 ? 'bg-tint font-semibold' : ''}">
                <td class="px-4 py-2">{r.label}{#if r.low}<span class="block text-[13px] text-danger font-normal">Below {fmt(floorFor(input.sex))} kcal: only with medical supervision</span>{/if}</td>
                <td class="px-4 py-2 text-right tabular whitespace-nowrap">{fmtInt(Math.round(r.kcal))}{#if r.delta}<span class="block text-[13px] text-fg-3 font-normal">{r.delta > 0 ? '+' : '−'}{Math.abs(r.delta)}</span>{/if}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    {/if}
    <p class="text-[13px] text-fg-2"><strong>Informational, not medical advice.</strong> Formula estimates can be off by 10 % or more; adjust based on how your weight actually changes.</p>
  </div>
</div>
