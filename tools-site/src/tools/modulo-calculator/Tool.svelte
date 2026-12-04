<script lang="ts">
  import NumberInput from '../../components/NumberInput.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { fmt, fmtInt, locale } from '../../lib/num';
  import { mods, modPow, parseOperand, type Operand, type Kind } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, { a: '17', n: '5', pb: '4', pe: '13', pm: '497' });

  const a = $derived(parseOperand(s.a, locale()));
  const n = $derived(parseOperand(s.n, locale()));
  const r = $derived(a === null || n === null ? { error: 'Enter a dividend and a divisor.' } : mods(a, n));
  const f = (x: Operand) => (typeof x === 'bigint' ? fmtInt(x) : fmt(x, { max: 10 }));
  const p = (x: Operand) => (x < 0 ? `(${f(x)})` : f(x));
  const info: Record<Kind, [string, string]> = {
    truncated: ['Truncated', 'Quotient rounded toward zero; remainder has the sign of a, like % in JavaScript, C and Java.'],
    floored: ['Floored', 'Quotient rounded down; remainder has the sign of n. Python %, Excel MOD, Google Sheets.'],
    euclidean: ['Euclidean', 'Remainder is never negative: 0 ≤ r < |n|. The usual convention in number theory.'],
  };

  const pb = $derived(parseOperand(s.pb, locale()));
  const pe = $derived(parseOperand(s.pe, locale()));
  const pm = $derived(parseOperand(s.pm, locale()));
  const mp = $derived(typeof pb === 'bigint' && typeof pe === 'bigint' && typeof pm === 'bigint'
    ? modPow(pb, pe, pm) : { error: 'Modular exponentiation needs whole numbers.' });
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="grid gap-4">
    <div class="card p-5 grid grid-cols-2 gap-3">
      <NumberInput label="Dividend (a)" bind:value={s.a} />
      <NumberInput label="Divisor (n)" bind:value={s.n} />
    </div>
    <section class="card p-5 grid gap-3" aria-labelledby="modpow-h">
      <h2 id="modpow-h" class="text-sm font-semibold">Modular exponentiation (bᵉ mod m)</h2>
      <div class="grid grid-cols-3 gap-3">
        <NumberInput label="Base (b)" bind:value={s.pb} integer />
        <NumberInput label="Exponent (e)" bind:value={s.pe} integer min={0} />
        <NumberInput label="Modulus (m)" bind:value={s.pm} integer />
      </div>
      {#if typeof mp === 'bigint'}
        <ResultCard size="sm" label="{s.pb.trim()}^{s.pe.trim()} mod {s.pm.trim()}" value={fmtInt(mp)} copy={String(mp)} />
      {:else}
        <p class="hint" role="status">{mp.error}</p>
      {/if}
    </section>
  </div>

  <div class="grid gap-4 min-w-0">
    {#if 'error' in r}
      <div class="card p-5 text-fg-2" role="status">{r.error}</div>
    {:else}
      <ResultCard label="{f(a as Operand)} mod {f(n as Operand)}" value={f(r[1].r)} tone="primary" copy={String(r[1].r)}
        sub="Floored modulo, as in Excel MOD and Python. Other conventions below." />
      <ul class="grid gap-3">
        {#each r as row (row.kind)}
          <li class="card p-4">
            <div class="flex flex-wrap items-baseline justify-between gap-2">
              <p class="text-sm font-semibold">{info[row.kind][0]}</p>
              <p class="min-w-0 [overflow-wrap:anywhere] text-lg font-bold tabular">r = {f(row.r)}</p>
            </div>
            <p class="font-mono text-sm mt-1 break-all">{p(a as Operand)} = {p(row.q)} × {p(n as Operand)} + {p(row.r)}</p>
            <p class="text-[13px] text-fg-2 mt-1">{info[row.kind][1]}</p>
          </li>
        {/each}
      </ul>
    {/if}
  </div>
</div>
