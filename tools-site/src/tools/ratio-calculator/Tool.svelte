<script lang="ts">
  import NumberInput from '../../components/NumberInput.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum, fmt, fmtInt, fmtPercent } from '../../lib/num';
  import { fracText, toNumber } from '../fraction-calculator/logic';
  import { simplify, asFraction, scale, validate } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, { mode: 'simplify', a: '1920', b: '1080', c: '', sa: '16', sb: '9', sc: '1280' });

  const terms = $derived([s.a, s.b, ...(s.c.trim() ? [s.c] : [])].map((t) => parseNum(t)));
  const err = $derived(validate(terms));
  const simple = $derived(err ? null : simplify(terms));
  const total = $derived(terms.reduce((x, y) => x + y, 0));
  const frac = $derived(!err && terms.length === 2 && terms[1] !== 0 ? asFraction(terms[0], terms[1]) : null);

  const sc = $derived([s.sa, s.sb, s.sc].map((t) => parseNum(t)));
  const scErr = $derived(validate(sc) ?? (sc[0] === 0 ? 'A cannot be zero.' : null));
  const d = $derived(scErr ? NaN : scale(sc[0], sc[1], sc[2]));
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <Segmented label="Mode" bind:value={s.mode} options={[{ value: 'simplify', label: 'Simplify' }, { value: 'scale', label: 'Scale (A : B = C : ?)' }]} />
    {#if s.mode === 'simplify'}
      <div class="grid grid-cols-2 gap-3">
        <NumberInput label="First term" bind:value={s.a} min={0} />
        <NumberInput label="Second term" bind:value={s.b} min={0} />
      </div>
      <NumberInput label="Third term (optional)" bind:value={s.c} min={0} allowEmpty />
    {:else}
      <div class="grid grid-cols-2 gap-3">
        <NumberInput label="A" bind:value={s.sa} min={0} />
        <NumberInput label="B" bind:value={s.sb} min={0} />
        <NumberInput label="C" bind:value={s.sc} min={0} />
      </div>
    {/if}
  </div>

  <div class="grid gap-4 min-w-0">
    {#if s.mode === 'simplify'}
      {#if simple}
        <ResultCard label="Simplified ratio" value={simple.map(fmtInt).join(' : ')} tone="primary" copy={simple.join(':')}
          sub="{terms.map((t) => fmt(t)).join(' : ')} in lowest whole terms" />
        <div class="grid grid-cols-2 gap-3">
          {#if frac}
            <ResultCard size="sm" label="As a fraction (A/B)" value={fracText(frac)} />
            <ResultCard size="sm" label="As a decimal" value={fmt(toNumber(frac), { max: 10 })} />
            <ResultCard size="sm" label="As a percentage" value={fmtPercent(toNumber(frac), 4)} />
          {/if}
          {#each terms as t, i (i)}
            <ResultCard size="sm" label="Term {i + 1} share of total" value={fmtPercent(t / total, 2)} copy={null} />
          {/each}
        </div>
      {:else}
        <div class="card p-5 text-fg-2" role="status">{err}</div>
      {/if}
    {:else if !scErr}
      <ResultCard label="D" value={fmt(d, { max: 8 })} tone="primary" copy={String(d)}
        sub="{fmt(sc[0])} : {fmt(sc[1])} = {fmt(sc[2])} : {fmt(d, { max: 8 })}" />
      <div class="card p-5 text-sm text-fg-2">
        D = B × C ÷ A = {fmt(sc[1])} × {fmt(sc[2])} ÷ {fmt(sc[0])} = {fmt(d, { max: 8 })} (scale factor {fmt(sc[2] / sc[0], { max: 8 })})
      </div>
    {:else}
      <div class="card p-5 text-fg-2" role="status">{scErr}</div>
    {/if}
  </div>
</div>
