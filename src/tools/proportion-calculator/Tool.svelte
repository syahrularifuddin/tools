<script lang="ts">
  import NumberInput from '../../components/NumberInput.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum, fmt } from '../../lib/num';
  import { solve, type Key } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, { a: '2', b: '5', c: '', d: '40' });

  const v = $derived({ a: parseNum(s.a), b: parseNum(s.b), c: parseNum(s.c), d: parseNum(s.d) });
  const r = $derived(solve(v));
  const f = (n: number) => fmt(n, { max: 8 });
  const full = $derived(r.kind === 'solved' ? { ...v, [r.key]: r.value } : v);
  const steps: Record<Key, string> = { a: 'A = B × C ÷ D', b: 'B = A × D ÷ C', c: 'C = A × D ÷ B', d: 'D = B × C ÷ A' };
  const work = $derived.by(() => {
    if (r.kind !== 'solved') return '';
    const { a, b, c, d } = v;
    return { a: `${f(b)} × ${f(c)} ÷ ${f(d)}`, b: `${f(a)} × ${f(d)} ÷ ${f(c)}`, c: `${f(a)} × ${f(d)} ÷ ${f(b)}`, d: `${f(b)} × ${f(c)} ÷ ${f(a)}` }[r.key];
  });
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-3">
    <p class="text-sm text-fg-2">A / B = C / D. Leave the unknown box empty.</p>
    <div class="grid grid-cols-[1fr_auto_1fr] items-center gap-x-3 gap-y-2">
      <NumberInput label="A" bind:value={s.a} allowEmpty />
      <span class="row-span-2 text-2xl font-bold text-fg-2 pt-6" aria-hidden="true">=</span>
      <NumberInput label="C" bind:value={s.c} allowEmpty />
      <NumberInput label="B" bind:value={s.b} allowEmpty />
      <NumberInput label="D" bind:value={s.d} allowEmpty />
    </div>
  </div>

  <div class="grid gap-4 min-w-0">
    {#if r.kind === 'solved'}
      <ResultCard label={r.key.toUpperCase()} value={f(r.value)} tone="primary" copy={String(r.value)}
        sub="{f(full.a)} / {f(full.b)} = {f(full.c)} / {f(full.d)}" />
      <section class="card p-5 text-sm grid gap-1" aria-labelledby="cross-h">
        <h2 id="cross-h" class="font-semibold mb-1">Cross-multiplication</h2>
        <p>A × D = B × C</p>
        <p>{steps[r.key]}</p>
        <p class="font-mono">{r.key.toUpperCase()} = {work} = {f(r.value)}</p>
      </section>
    {:else if r.kind === 'check'}
      <ResultCard label="Is it a true proportion?" value={r.holds ? 'Yes' : 'No'} tone="primary" copy={null}
        sub="A × D = {f(v.a * v.d)}, B × C = {f(v.b * v.c)}. Clear one box to solve for it." />
    {:else}
      <div class="card p-5 text-fg-2" role="status">{r.error}</div>
    {/if}
  </div>
</div>
