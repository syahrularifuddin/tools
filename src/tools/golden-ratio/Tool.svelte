<script lang="ts">
  import NumberInput from '../../components/NumberInput.svelte';
  import Select from '../../components/Select.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import CopyButton from '../../components/CopyButton.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum, fmt } from '../../lib/num';
  import { split, extend, typeScale, scaleCss, validateScale, RATIOS } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, { len: '100', base: '16', ratio: 'golden', custom: '1.5', up: '5', down: '2' });

  const len = $derived(parseNum(s.len));
  const lenOk = $derived(Number.isFinite(len) && len > 0);
  const sp = $derived(lenOk ? split(len) : null);
  const ex = $derived(lenOk ? extend(len) : null);
  const n3 = (n: number) => fmt(n, { max: 3 });

  const base = $derived(parseNum(s.base));
  const ratio = $derived(s.ratio === 'custom' ? parseNum(s.custom) : RATIOS.find((r) => r.id === s.ratio)?.value ?? NaN);
  const up = $derived(parseNum(s.up));
  const down = $derived(parseNum(s.down));
  const scaleError = $derived(validateScale(base, ratio, up, down));
  const steps = $derived(scaleError ? [] : typeScale(base, ratio, up, down));
</script>

<div class="grid gap-8">
  <div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
    <div class="card p-5 grid gap-4">
      <NumberInput label="Length" bind:value={s.len} min={0} hint="Any unit: px, cm, inches… results use the same unit." />
    </div>
    <div class="grid gap-4 min-w-0">
      {#if sp && ex}
        <div class="grid grid-cols-2 gap-3">
          <ResultCard tone="primary" size="md" label="Longer part (a)" value={n3(sp.a)} copy={String(Number(sp.a.toFixed(6)))} sub="{fmt((sp.a / len) * 100, { max: 1 })}% of the length" />
          <ResultCard size="md" label="Shorter part (b)" value={n3(sp.b)} copy={String(Number(sp.b.toFixed(6)))} sub="{fmt((sp.b / len) * 100, { max: 1 })}% · a ÷ b = φ" />
        </div>
        <div class="card p-4">
          <div class="flex h-10 rounded-md overflow-hidden gap-0.5" aria-hidden="true">
            <div class="bg-primary" style:width="{(sp.a / len) * 100}%"></div>
            <div class="bg-primary/35 flex-1"></div>
          </div>
          <div class="flex mt-1.5 text-[13px] text-fg-2 tabular">
            <span style:width="{(sp.a / len) * 100}%">a = {n3(sp.a)}</span><span>b = {n3(sp.b)}</span>
          </div>
        </div>
        <div class="grid grid-cols-2 gap-3">
          <ResultCard size="sm" label="Extended (length × φ)" value={n3(ex.total)} sub="Adds {n3(ex.added)}" />
          <ResultCard size="sm" label="Reduced (length ÷ φ)" value={n3(ex.shorter)} sub="The next smaller golden step" />
        </div>
      {:else}
        <div class="card p-5 text-fg-2" role="status">Enter a length greater than 0.</div>
      {/if}
    </div>
  </div>

  <section aria-labelledby="scale-h" class="grid gap-4">
    <h2 id="scale-h" class="section-title">Type scale</h2>
    <div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
      <div class="card p-5 grid gap-4">
        <NumberInput label="Base size" bind:value={s.base} suffix="px" min={0.0001} />
        <Select label="Scale ratio" bind:value={s.ratio} options={[
          ...RATIOS.map((r) => ({ value: r.id, label: `${r.name} (${fmt(r.value, { max: 3 })})` })),
          { value: 'custom', label: 'Custom' },
        ]} />
        {#if s.ratio === 'custom'}
          <NumberInput label="Custom ratio" bind:value={s.custom} min={1.0001} />
        {/if}
        <div class="grid grid-cols-2 gap-3">
          <NumberInput label="Steps up" bind:value={s.up} integer min={0} max={12} />
          <NumberInput label="Steps down" bind:value={s.down} integer min={0} max={12} />
        </div>
      </div>
      <div class="grid gap-3 min-w-0">
        {#if steps.length}
          <ul class="card divide-y divide-line overflow-hidden" aria-label="Type scale">
            {#each steps as st (st.step)}
              <li class="flex items-center gap-3 px-4 py-2 min-h-12 {st.step === 0 ? 'bg-tint' : ''}">
                <span class="w-10 shrink-0 text-[13px] text-fg-3 tabular">{st.step > 0 ? `+${st.step}` : st.step}</span>
                <span class="w-36 shrink-0 text-sm tabular">{fmt(st.px, { max: 2 })}px · {fmt(st.rem, { max: 3 })}rem</span>
                <span class="flex-1 min-w-0 truncate font-semibold leading-tight" style:font-size="{Math.min(st.px, 72)}px">Aa</span>
              </li>
            {/each}
          </ul>
          <p class="hint">rem assumes a 16 px root. Preview is capped at 72 px.</p>
          <div class="flex justify-end"><CopyButton text={scaleCss(steps)} label="Copy scale as CSS" /></div>
        {:else}
          <div class="card p-5 text-fg-2" role="status">{scaleError}</div>
        {/if}
      </div>
    </div>
  </section>
</div>
