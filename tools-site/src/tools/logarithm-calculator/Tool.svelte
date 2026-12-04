<script lang="ts">
  import NumberInput from '../../components/NumberInput.svelte';
  import TextField from '../../components/TextField.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum, fmtSig } from '../../lib/num';
  import { log, antilog, parseBase, validateBase, type Result } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, { mode: 'log', x: '100', b: '10', y: '3' });

  const b = $derived(parseBase(s.b, parseNum));
  const x = $derived(parseNum(s.x));
  const y = $derived(parseNum(s.y));
  const r: Result = $derived(s.mode === 'log' ? log(x, b) : antilog(y, b));
  const show = (v: number) => fmtSig(v, 15);
  const bText = $derived(b === Math.E ? 'e' : show(b));
  // Subscript the base when it is short and simple: log₁₀, logₑ.
  const sub = (t: string) => (t === 'e' ? 'ₑ' : /^\d{1,3}$/.test(t) ? t.replace(/\d/g, (c) => '₀₁₂₃₄₅₆₇₈₉'[Number(c)]) : `_${t}`);
  const others = $derived(s.mode === 'log' && Number.isFinite(x) && x > 0
    ? [['Natural log ln(x)', Math.log(x)], ['Common log log₁₀(x)', Math.log10(x)], ['Binary log log₂(x)', Math.log2(x)]] as [string, number][]
    : []);
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <Segmented label="Calculate" bind:value={s.mode} options={[{ value: 'log', label: 'Logarithm' }, { value: 'antilog', label: 'Antilog (bʸ)' }]} />
    <div class="grid grid-cols-2 gap-3">
      {#if s.mode === 'log'}
        <NumberInput label="Number" bind:value={s.x} />
      {:else}
        <NumberInput label="Exponent" bind:value={s.y} />
      {/if}
      <TextField label="Base" bind:value={s.b} inputmode="text" error={s.b.trim() ? (validateBase(b) ?? '') : ''} hint="A number, or e" />
    </div>
  </div>

  <div class="grid gap-4 min-w-0">
    {#if 'value' in r}
      {#if s.mode === 'log'}
        <ResultCard label="log{sub(bText)}({show(x)})" value={show(r.value)} tone="primary" copy={String(r.value)}
          sub="{bText}^{show(r.value)} = {show(x)}" />
        <div class="grid grid-cols-2 gap-3">
          {#each others as [label, v] (label)}
            <ResultCard size="sm" {label} value={show(v)} copy={String(v)} />
          {/each}
        </div>
      {:else}
        <ResultCard label="{bText}^{show(y)}" value={show(r.value)} tone="primary" copy={String(r.value)}
          sub="log{sub(bText)}({show(r.value)}) = {show(y)}" />
      {/if}
    {:else}
      <div class="card p-5 text-fg-2" role="status">{r.error}</div>
    {/if}
  </div>
</div>
