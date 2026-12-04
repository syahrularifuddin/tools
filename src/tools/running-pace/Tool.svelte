<script lang="ts">
  import { onMount } from 'svelte';
  import NumberInput from '../../components/NumberInput.svelte';
  import TextField from '../../components/TextField.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import Select from '../../components/Select.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import DataTable from '../../components/DataTable.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum, fmt, fmtInput } from '../../lib/num';
  import { getSettings } from '../../lib/storage';
  import { currentHash } from '../../lib/url';
  import { parseDuration, fmtDuration, solve, validate, riegel, splits, races, unitKm, KM_PER_MI, type Solve, type Unit } from './logic';

  let { slug }: { slug: string } = $props();

  const s = toolState(slug, { mode: 'pace', dist: '10', distUnit: 'km', time: '50:00', pace: '5:00', paceUnit: 'km', showSplits: false });
  const mode = $derived(s.mode as Solve);
  const du = $derived(s.distUnit as Unit);
  const pu = $derived(s.paceUnit as Unit);

  const timeSec = $derived(parseDuration(s.time));
  const paceSec = $derived(parseDuration(s.pace));
  const known = $derived({ km: parseNum(s.dist) * unitKm(du), sec: timeSec, secPerKm: paceSec / unitKm(pu) });
  const error = $derived(validate(mode, known));
  const r = $derived(error ? null : solve(mode, known));

  const durHint = (text: string, v: number) => (text.trim() && !Number.isFinite(v) ? 'Use h:mm:ss, m:ss or minutes' : '');
  const pace = (secPerKm: number, u: Unit) => `${fmtDuration(secPerKm * unitKm(u))} /${u}`;

  const predictions = $derived(r ? races.map((x) => {
    const t = riegel(r.sec, r.km, x.km);
    return { race: x.label, time: fmtDuration(t), perKm: pace(t / x.km, 'km'), perMi: pace(t / x.km, 'mi') };
  }) : []);
  const splitRows = $derived(r && s.showSplits ? splits(r.km, r.secPerKm, unitKm(pu)) : []);

  onMount(() => {
    if (getSettings().units === 'imperial' && !currentHash() && s.paceUnit === 'km' && s.pace === '5:00') {
      s.paceUnit = 'mi';
      s.pace = '8:00';
    }
  });
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <Segmented label="Calculate" bind:value={s.mode} options={[
      { value: 'pace', label: 'Find pace' }, { value: 'time', label: 'Find time' }, { value: 'distance', label: 'Find distance' },
    ]} />
    {#if mode !== 'distance'}
      <div class="grid grid-cols-[minmax(0,1fr)_7rem] gap-3">
        <NumberInput label="Distance" bind:value={s.dist} min={0} />
        <Select label="Distance unit" bind:value={s.distUnit} options={[{ value: 'km', label: 'km' }, { value: 'mi', label: 'miles' }]} />
      </div>
      <div role="group" aria-label="Race distances" class="flex flex-wrap gap-2 -mt-1">
        {#each races as x (x.id)}
          <button type="button" class="chip" aria-pressed={du === 'km' && parseNum(s.dist) === x.km}
            onclick={() => { s.dist = fmtInput(x.km, 4); s.distUnit = 'km'; }}>{x.label}</button>
        {/each}
      </div>
    {/if}
    {#if mode !== 'time'}
      <TextField label="Time" bind:value={s.time} placeholder="h:mm:ss" inputmode="numeric" error={durHint(s.time, timeSec)} hint="h:mm:ss or m:ss" />
    {/if}
    <div class="grid grid-cols-[minmax(0,1fr)_7rem] gap-3 items-start">
      {#if mode !== 'pace'}
        <TextField label="Pace" bind:value={s.pace} placeholder="m:ss" inputmode="numeric" error={durHint(s.pace, paceSec)} hint="m:ss per {pu === 'km' ? 'km' : 'mile'}" />
      {/if}
      <Select class={mode === 'pace' ? 'col-span-2' : ''} label="Pace unit" bind:value={s.paceUnit} options={[{ value: 'km', label: 'per km' }, { value: 'mi', label: 'per mile' }]} />
    </div>
  </div>

  <div class="grid gap-4 min-w-0">
    {#if !r}
      <div class="card p-5 text-fg-2" role="status">{error}</div>
    {:else}
      {#if mode === 'pace'}
        <ResultCard label="Pace" value={pace(r.secPerKm, pu)} tone="primary" sub="{fmt(r.km / unitKm(du), { max: 3 })} {du} in {fmtDuration(r.sec)}" />
      {:else if mode === 'time'}
        <ResultCard label="Finish time" value={fmtDuration(r.sec)} tone="primary" sub="{fmt(r.km / unitKm(du), { max: 3 })} {du} at {pace(r.secPerKm, pu)}" />
      {:else}
        <ResultCard label="Distance" value="{fmt(r.km, { max: 2 })} km" tone="primary" copy={String(Math.round(r.km * 100) / 100)}
          sub="{fmt(r.km / KM_PER_MI, { max: 2 })} miles in {fmtDuration(r.sec)}" />
      {/if}
      <div class="grid grid-cols-2 gap-3">
        <ResultCard size="sm" label="Pace per km" value={pace(r.secPerKm, 'km')} />
        <ResultCard size="sm" label="Pace per mile" value={pace(r.secPerKm, 'mi')} />
        <ResultCard size="sm" label="Speed" value="{fmt(3600 / r.secPerKm, { max: 2 })} km/h" />
        <ResultCard size="sm" label="Speed in mph" value="{fmt((3600 / r.secPerKm) / KM_PER_MI, { max: 2 })} mph" />
      </div>
      <DataTable caption="Race predictions (Riegel)" maxHeight="none"
        columns={[{ key: 'race', label: 'Race' }, { key: 'time', label: 'Predicted time', align: 'right' }, { key: 'perKm', label: 'Pace /km', align: 'right' }, { key: 'perMi', label: 'Pace /mi', align: 'right' }]}
        rows={predictions} />
      <p class="text-[13px] text-fg-2 -mt-2">From {fmt(r.km, { max: 2 })} km in {fmtDuration(r.sec)}: <code>T2 = T1 × (D2 / D1)^1.06</code>. Best when you have trained for the target distance.</p>
      <Toggle label="Show splits" bind:checked={s.showSplits} hint="Cumulative time at each {pu === 'km' ? 'kilometre' : 'mile'}, even pace" />
      {#if s.showSplits}
        <DataTable caption="Splits" filename="splits.csv"
          columns={[{ key: 'at', label: pu === 'km' ? 'Km' : 'Mile' }, { key: 'time', label: 'Time', align: 'right' }]}
          rows={splitRows.map((x) => ({ at: fmt(x.at, { max: 2 }), time: fmtDuration(x.sec) }))} />
      {/if}
    {/if}
  </div>
</div>
