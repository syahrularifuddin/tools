<script lang="ts">
  import NumberInput from '../../components/NumberInput.svelte';
  import TextField from '../../components/TextField.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum, fmt, fmtSig, fmtInt } from '../../lib/num';
  import Digits from '../factorial-calculator/Digits.svelte';
  import { sci } from '../factorial-calculator/logic';
  import { power, root, parseExp, type Result } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, { mode: 'power', x: '2', y: '10', rx: '27', n: '3' });

  const exp = $derived(parseExp(s.y, parseNum));
  const r: Result = $derived(s.mode === 'power'
    ? (exp ? power(parseNum(s.x), exp) : { error: 'Enter an exponent like 3, -2, 0.5 or 1/3.' })
    : root(parseNum(s.rx), parseNum(s.n)));
  const show = (v: number) => fmtSig(v, 15);
  const exactDigits = $derived('exact' in r && r.exact !== undefined ? String(r.exact) : '');
  const display = $derived.by(() => {
    if (!('value' in r)) return '';
    if (!exactDigits) return show(r.value);
    if (exactDigits.length <= 21) return fmtInt(BigInt(exactDigits));
    const { mant, exp } = sci(exactDigits.replace('-', ''));
    return `≈ ${exactDigits[0] === '-' ? '−' : ''}${fmt(mant, { max: 9 })} × 10^${exp}`;
  });
  const n = $derived(parseNum(s.n));
  const suffix = (k: number) => (k % 100 >= 11 && k % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][k % 10] ?? 'th');
  const rootName = $derived(n === 2 ? 'Square root' : n === 3 ? 'Cube root' : Number.isInteger(n) && n > 0 ? `${n}${suffix(n)} root` : `Root of degree ${fmt(n)}`);
  const sub = $derived(s.mode === 'power' ? `${fmt(parseNum(s.x))}^${s.y.trim()} = ${display}` : `${rootName} of ${fmt(parseNum(s.rx))} = ${display}`);
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <Segmented label="Calculate" bind:value={s.mode} options={[{ value: 'power', label: 'Power (xʸ)' }, { value: 'root', label: 'Root (ⁿ√x)' }]} />
    {#if s.mode === 'power'}
      <div class="grid grid-cols-2 gap-3">
        <NumberInput label="Base" bind:value={s.x} />
        <TextField label="Exponent" bind:value={s.y} inputmode="text" error={s.y.trim() && !exp ? 'Enter a number or p/q' : ''} hint="Fractions like 1/3 work" />
      </div>
    {:else}
      <div class="grid grid-cols-2 gap-3">
        <NumberInput label="Number" bind:value={s.rx} />
        <NumberInput label="Root degree (n)" bind:value={s.n} />
      </div>
      <div class="flex flex-wrap gap-2" role="group" aria-label="Shortcuts">
        <button type="button" class="chip" aria-pressed={s.n === '2'} onclick={() => (s.n = '2')}>√ Square root</button>
        <button type="button" class="chip" aria-pressed={s.n === '3'} onclick={() => (s.n = '3')}>∛ Cube root</button>
      </div>
    {/if}
  </div>

  <div class="grid gap-4 min-w-0">
    {#if 'value' in r}
      {#if exactDigits.length > 21}
        <ResultCard label="Result" value={display} tone="primary" copy={exactDigits} sub="Scientific approximation. The exact value is below." />
        <Digits digits={exactDigits} title="Exact value" />
      {:else}
        <ResultCard label={s.mode === 'power' ? 'Result' : rootName} value={display} tone="primary"
          copy={exactDigits || String(r.value)} {sub} />
      {/if}
    {:else}
      <div class="card p-5 text-fg-2" role="status">{r.error}</div>
    {/if}
  </div>
</div>
