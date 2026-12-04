<script lang="ts">
  import NumberInput from '../../components/NumberInput.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import CodeOut from '../color-tools/CodeOut.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum } from '../../lib/num';
  import { radiusValue, validate, CORNER_NAMES, type Corners, type Unit } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, {
    unit: 'px', linked: true, elliptical: false, all: '24', allV: '12',
    h: ['32', '8', '32', '8'], v: ['16', '16', '16', '16'],
  });

  const unit = $derived<Unit>(s.unit === '%' ? '%' : 'px');
  const four = (x: string) => [x, x, x, x];
  const h = $derived((s.linked ? four(s.all) : s.h).map((x) => parseNum(x)) as Corners);
  const v = $derived(s.elliptical ? ((s.linked ? four(s.allV) : s.v).map((x) => parseNum(x)) as Corners) : null);
  const error = $derived(validate(h, v, unit));
  const value = $derived(error ? '' : radiusValue(h, v, unit));
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <Segmented label="Unit" bind:value={s.unit} options={[{ value: 'px', label: 'Pixels' }, { value: '%', label: 'Percent' }]} />
    <div class="grid">
      <Toggle label="Same radius for every corner" bind:checked={s.linked} />
      <Toggle label="Elliptical corners" bind:checked={s.elliptical} hint="Give each corner a separate vertical radius." />
    </div>
    {#if s.linked}
      <div class="grid grid-cols-2 gap-3">
        <NumberInput label="All corners" bind:value={s.all} suffix={unit} min={0} class={s.elliptical ? '' : 'col-span-2'} />
        {#if s.elliptical}<NumberInput label="All corners vertical" bind:value={s.allV} suffix={unit} min={0} />{/if}
      </div>
    {:else}
      <div class="grid grid-cols-2 gap-3">
        {#each CORNER_NAMES as name, i (name)}
          <NumberInput label={name} bind:value={s.h[i]} suffix={unit} min={0} />
        {/each}
      </div>
      {#if s.elliptical}
        <div class="grid grid-cols-2 gap-3 border-t border-line pt-4">
          {#each CORNER_NAMES as name, i (name)}
            <NumberInput label="{name} vertical" bind:value={s.v[i]} suffix={unit} min={0} />
          {/each}
        </div>
      {/if}
    {/if}
  </div>

  <div class="grid gap-4 min-w-0">
    {#if error}
      <div class="card p-5 text-fg-2" role="status">{error}</div>
    {:else}
      <div class="card flex justify-center p-8 sm:p-12 bg-subtle">
        <div class="h-44 w-full max-w-72 bg-primary" style:border-radius={value} role="img" aria-label="Box with border-radius {value}"></div>
      </div>
      <CodeOut code="border-radius: {value};" />
    {/if}
  </div>
</div>
