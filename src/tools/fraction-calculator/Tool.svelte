<script lang="ts">
  import TextField from '../../components/TextField.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import Tabs from '../../components/Tabs.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { locale } from '../../lib/num';
  import { decimalSep } from '../statistics-calculator/logic';
  import { parseFrac, parseDecimal, apply, fracText, mixedText, toDecimal, type Frac, type Op } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, { view: 'calc', a: '1 2/3', op: '+', b: '3/4', dec: '0.1(6)' });

  const dec = $derived(decimalSep(locale()));
  const fa = $derived(parseFrac(s.a, dec));
  const fb = $derived(parseFrac(s.b, dec));
  const errA = $derived(s.a.trim() && !fa ? 'Enter a fraction like 3/4, 1 2/3 or 0.75' : '');
  const errB = $derived(s.b.trim() && !fb ? 'Enter a fraction like 3/4, 1 2/3 or 0.75' : '');
  const calc = $derived.by((): { r: Frac } | { error: string } => {
    if (!fa || !fb) return { error: 'Enter two fractions.' };
    if (s.op === '/' && fb.n === 0n) return { error: 'Cannot divide by zero.' };
    return { r: apply(fa, s.op as Op, fb) };
  });
  const conv = $derived(parseDecimal(s.dec, dec));
  const opSym: Record<string, string> = { '+': '+', '-': '−', '*': '×', '/': '÷' };
</script>

{#snippet results(f: Frac, sub: string)}
  {@const d = toDecimal(f)}
  <ResultCard label="Simplified fraction" value={fracText(f)} tone="primary" {sub} />
  <div class="grid grid-cols-2 gap-3">
    <ResultCard size="sm" label="Mixed number" value={mixedText(f)} />
    <ResultCard size="sm" label="Decimal" value={d.text} copy={d.text.replace('…', '')}
      sub={d.repeating ? 'Digits in ( ) repeat forever' : d.truncated ? 'First 100 decimal places' : 'Exact'} />
  </div>
{/snippet}

<div class="grid gap-4">
  <Tabs id="tabs" label="Mode" bind:value={s.view} options={[{ value: 'calc', label: 'Calculate' }, { value: 'convert', label: 'Decimal to fraction' }]} />
  <div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start" role="tabpanel" id="tabs-panel" aria-labelledby="tabs-{s.view}">
    {#if s.view === 'calc'}
      <div class="card p-5 grid gap-4">
        <TextField label="First fraction" bind:value={s.a} error={errA} />
        <Segmented label="Operation" bind:value={s.op} options={[
          { value: '+', label: '+ Add' }, { value: '-', label: '− Subtract' }, { value: '*', label: '× Multiply' }, { value: '/', label: '÷ Divide' },
        ]} />
        <TextField label="Second fraction" bind:value={s.b} error={errB} hint="Like 3/4, 1 2/3 (mixed), -5/8 or 0.75" />
      </div>
      <div class="grid gap-4 min-w-0">
        {#if 'r' in calc}
          {@render results(calc.r, `${s.a.trim()} ${opSym[s.op]} ${s.b.trim()} = ${fracText(calc.r)}`)}
        {:else}
          <div class="card p-5 text-fg-2" role="status">{calc.error}</div>
        {/if}
      </div>
    {:else}
      <div class="card p-5 grid gap-4">
        <TextField label="Decimal" bind:value={s.dec} error={s.dec.trim() && !conv ? 'Enter a decimal like 0.125 or 0.1(6)' : ''}
          hint="Put a repeating block in parentheses: 0.(3) is 0.333…" />
      </div>
      <div class="grid gap-4 min-w-0">
        {#if conv}
          {@render results(conv, `${s.dec.trim()} = ${fracText(conv)}`)}
        {:else}
          <div class="card p-5 text-fg-2" role="status">Enter a decimal number.</div>
        {/if}
      </div>
    {/if}
  </div>
</div>
