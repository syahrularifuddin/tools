<script lang="ts">
  import NumberInput from '../../components/NumberInput.svelte';
  import TextField from '../../components/TextField.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum, fmt, fmtPercent } from '../../lib/num';
  import { fmtMoney, currencySymbol, currencyDigits, roundTo } from '../../lib/money';
  import { iPlus, iTrash } from '../../lib/icons';
  import { electricity, validate } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, {
    price: '1444.70', days: '30',
    devices: [{ name: 'Air conditioner', power: '800', unit: 'W', hours: '8', qty: '1' }],
  });
  const MAX = 30;

  const cur = currencySymbol();
  const digits = currencyDigits();
  const money = (n: number) => fmtMoney(n);
  const kwh = (n: number) => `${fmt(n, { max: n < 10 ? 3 : 1 })} kWh`;
  const input = $derived({
    devices: s.devices.map((d) => ({ watts: parseNum(d.power) * (d.unit === 'kW' ? 1000 : 1), hoursPerDay: parseNum(d.hours), qty: parseNum(d.qty) })),
    price: parseNum(s.price), daysPerMonth: parseNum(s.days),
  });
  const error = $derived(validate(input));
  const r = $derived(error ? null : electricity(input));
  const name = (i: number) => s.devices[i].name.trim() || `Device ${i + 1}`;
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,6fr)_minmax(0,6fr)] lg:items-start">
  <div class="grid gap-3">
    {#each s.devices as d, i (i)}
      <fieldset class="card p-4 grid gap-3">
        <legend class="sr-only">Device {i + 1}</legend>
        <div class="grid grid-cols-[minmax(0,1fr)_auto] gap-2 items-end">
          <TextField label="Device" bind:value={d.name} placeholder="Device {i + 1}" />
          <button type="button" class="btn btn-icon" aria-label="Remove {name(i)}" disabled={s.devices.length <= 1}
            onclick={() => s.devices.splice(i, 1)}><span class="text-[18px] flex">{@html iTrash}</span></button>
        </div>
        <div class="grid grid-cols-[minmax(0,1fr)_auto] gap-2 items-end">
          <NumberInput label="Power" bind:value={d.power} min={0} suffix={d.unit} />
          <Segmented label="Power unit" hideLabel bind:value={d.unit} options={['W', 'kW']} />
        </div>
        <div class="grid grid-cols-2 gap-2">
          <NumberInput label="Hours per day" bind:value={d.hours} min={0} max={24} />
          <NumberInput label="Quantity" bind:value={d.qty} min={0} integer />
        </div>
      </fieldset>
    {/each}
    {#if s.devices.length < MAX}
      <button type="button" class="btn btn-ghost btn-sm justify-self-start" onclick={() => s.devices.push({ name: '', power: '100', unit: 'W', hours: '1', qty: '1' })}>
        <span class="text-[15px] flex">{@html iPlus}</span>Add device
      </button>
    {/if}
    <div class="card p-4 grid grid-cols-2 gap-3">
      <NumberInput label="Price per kWh" bind:value={s.price} prefix={cur} min={0} hint="PLN household tariff: 1,444.70" />
      <NumberInput label="Days per month" bind:value={s.days} min={0} max={31} />
    </div>
  </div>

  <div class="grid gap-4 min-w-0">
    {#if r}
      <ResultCard label="Cost per month" value={money(r.month.cost)} tone="primary" copy={String(roundTo(r.month.cost, digits))}
        sub="{kwh(r.month.kwh)} over {fmt(input.daysPerMonth)} days" />
      <div class="grid grid-cols-2 gap-3">
        <ResultCard size="sm" label="Per day" value={money(r.day.cost)} sub={kwh(r.day.kwh)} />
        <ResultCard size="sm" label="Per year" value={money(r.year.cost)} sub={kwh(r.year.kwh)} />
      </div>
      {#if s.devices.length > 1}
        <div class="card p-4">
          <p class="text-[13px] font-medium text-fg-2 mb-2">Per device, each month</p>
          <ul class="grid gap-1.5 text-sm">
            {#each r.perDevice as dv, i (i)}
              <li class="flex justify-between gap-3 tabular">
                <span class="min-w-0 truncate">{name(i)} <span class="text-fg-3">· {kwh(dv.kwh)} · {fmtPercent(dv.share, 0)}</span></span>
                <strong>{money(dv.cost)}</strong>
              </li>
            {/each}
          </ul>
        </div>
      {/if}
      <p class="text-[13px] text-fg-3">kWh = watts × hours × quantity ÷ 1000. Uses the rated power; devices that cycle (fridges, AC on thermostat) draw less on average.</p>
    {:else}
      <div class="card p-5 text-fg-2" role="status">{error}</div>
    {/if}
  </div>
</div>
