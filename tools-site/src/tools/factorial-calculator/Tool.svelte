<script lang="ts">
  import NumberInput from '../../components/NumberInput.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum, fmt, fmtInt } from '../../lib/num';
  import { latestWorker } from '../../lib/worker';
  import Digits from './Digits.svelte';
  import { validate, compute, MAX_N, type Result } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, { n: '52', double: false });

  type Req = { n: number; double: boolean };
  const run = latestWorker<Req, Result>(() => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }));
  const n = $derived(parseNum(s.n));
  const error = $derived(validate(n));
  // The default (52!) is computed here so the prerendered page already shows it: no empty card that
  // grows when the worker answers. Everything after that goes through the worker.
  let res = $state<(Result & Req) | null>({ ...compute(52), n: 52, double: false });
  let slow = $state(false);

  $effect(() => {
    if (error) return;
    const req = { n, double: s.double };
    const t = setTimeout(() => (slow = true), 150);
    run(req).then((r) => { res = { ...r, ...req }; slow = false; })
      .catch((e: Error) => { if (e.message !== 'superseded') slow = false; })
      .finally(() => clearTimeout(t));
    return () => clearTimeout(t);
  });

  const r = $derived(res && !error && res.n === n && res.double === s.double ? res : null);
  const sym = $derived(s.double ? '!!' : '!');
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <NumberInput label="n" bind:value={s.n} integer min={0} max={MAX_N} error={error && s.n.trim() ? error : ''} />
    <Toggle label="Double factorial (n!!)" bind:checked={s.double} hint="n × (n − 2) × (n − 4) × … down to 1 or 2" />
  </div>

  <div class="grid gap-4 min-w-0">
    {#if error}
      <div class="card p-5 text-fg-2" role="status">{error}</div>
    {:else if r}
      {#if r.length <= 21}
        <ResultCard label="{fmt(r.n)}{sym}" value={fmtInt(BigInt(r.digits))} tone="primary" copy={r.digits}
          sub={r.length > 15 ? `≈ ${fmt(r.mant, { max: 9 })} × 10^${r.exp}` : ''} />
      {:else}
        <ResultCard label="{fmt(r.n)}{sym}" value="≈ {fmt(r.mant, { max: 9 })} × 10^{r.exp}" tone="primary" copy={`${r.mant}e${r.exp}`}
          sub="Scientific approximation. The exact value is below." />
      {/if}
      <div class="grid grid-cols-2 gap-3">
        <ResultCard size="sm" label="Number of digits" value={fmtInt(r.length)} copy={null} />
        <ResultCard size="sm" label="Trailing zeros" value={fmtInt(r.zeros)} copy={null} />
      </div>
      {#if r.length > 21}<Digits digits={r.digits} title="Exact value of {fmt(r.n)}{sym}" />{/if}
    {:else}
      <div class="card p-5 text-fg-2" role="status">{slow ? 'Working…' : ''}</div>
    {/if}
  </div>
</div>
