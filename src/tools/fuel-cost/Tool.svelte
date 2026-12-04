<script lang="ts">
  import { onMount } from 'svelte';
  import NumberInput from '../../components/NumberInput.svelte';
  import Select from '../../components/Select.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum, fmt, fmtInt } from '../../lib/num';
  import { fmtMoney, currencySymbol, currencyDigits, roundTo } from '../../lib/money';
  import { getSettings } from '../../lib/storage';
  import { currentHash } from '../../lib/url';
  import { fuelCost, validate, KM_PER_MI, L_PER_USGAL, type DistUnit, type EffUnit, type PriceUnit } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, {
    distance: '150', distUnit: 'km', efficiency: '7', effUnit: 'l100', price: '10000', priceUnit: 'l', roundTrip: false, people: '1',
  });

  // Imperial users start in miles and US mpg (only on a fresh load with untouched defaults).
  onMount(() => {
    if (getSettings().units === 'imperial' && !currentHash() && s.distUnit === 'km' && s.distance === '150' && s.effUnit === 'l100') {
      Object.assign(s, { distance: '100', distUnit: 'mi', efficiency: '30', effUnit: 'mpgus' });
    }
  });

  const cur = currencySymbol();
  const digits = currencyDigits();
  const money = (n: number) => fmtMoney(n);
  const input = $derived({
    distance: parseNum(s.distance), distUnit: s.distUnit as DistUnit, efficiency: parseNum(s.efficiency), effUnit: s.effUnit as EffUnit,
    price: parseNum(s.price), priceUnit: s.priceUnit as PriceUnit, roundTrip: s.roundTrip, people: parseNum(s.people), digits,
  });
  const error = $derived(validate(input));
  const r = $derived(error ? null : fuelCost(input));
  const miles = $derived(s.distUnit === 'mi');
  const priceWord: Record<PriceUnit, string> = { l: 'litre', usgal: 'US gallon', ukgal: 'UK gallon' };
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <div class="grid grid-cols-[minmax(0,1fr)_auto] gap-3 items-end">
      <NumberInput label="Distance" bind:value={s.distance} min={0} suffix={s.distUnit} />
      <Segmented label="Distance unit" hideLabel bind:value={s.distUnit} options={[{ value: 'km', label: 'km' }, { value: 'mi', label: 'mi' }]} />
    </div>
    <Toggle label="Round trip" bind:checked={s.roundTrip} hint="Doubles the distance" />
    <div class="grid grid-cols-2 gap-3 items-end">
      <NumberInput label="Fuel efficiency" bind:value={s.efficiency} min={0} />
      <Select label="Efficiency unit" bind:value={s.effUnit} options={[
        { value: 'l100', label: 'L/100 km' }, { value: 'kml', label: 'km/L' }, { value: 'mpgus', label: 'MPG (US)' }, { value: 'mpguk', label: 'MPG (UK)' },
      ]} />
      <NumberInput label="Fuel price" bind:value={s.price} prefix={cur} min={0} />
      <Select label="Price per" bind:value={s.priceUnit} options={[
        { value: 'l', label: 'Litre' }, { value: 'usgal', label: 'US gallon' }, { value: 'ukgal', label: 'UK gallon' },
      ]} />
    </div>
    <NumberInput label="Split between" bind:value={s.people} min={1} max={100} integer suffix="people" />
  </div>

  <div class="grid gap-4 min-w-0">
    {#if r}
      <ResultCard label="Fuel cost" value={money(r.cost)} tone="primary" copy={String(roundTo(r.cost, digits))}
        sub="{fmt(miles ? r.km / KM_PER_MI : r.km, { max: 1 })} {s.distUnit}{s.roundTrip ? ' there and back' : ''} at {money(input.price)} per {priceWord[input.priceUnit]}" />
      <div class="grid grid-cols-2 gap-3">
        {#if input.people > 1}
          <ResultCard size="sm" label="Per person" value={money(r.shares[0])}
            sub={r.shares[0] !== r.shares.at(-1) ? `Some pay ${money(r.shares.at(-1) ?? 0)}; the shares add up exactly` : `${fmtInt(input.people)} equal shares`} />
        {/if}
        <ResultCard size="sm" label="Fuel used" value="{fmt(r.litres, { max: 2 })} L" sub="{fmt(r.litres / L_PER_USGAL, { max: 2 })} US gal" />
        <ResultCard size="sm" label="Cost per {s.distUnit}" value={fmtMoney(miles ? r.costPerKm * KM_PER_MI : r.costPerKm, { digits: Math.max(digits, 2) })} />
        <ResultCard size="sm" label="Consumption" value="{fmt(r.l100, { max: 2 })} L/100 km" sub="{fmt(100 / r.l100, { max: 2 })} km/L" />
      </div>
    {:else}
      <div class="card p-5 text-fg-2" role="status">{error}</div>
    {/if}
  </div>
</div>
