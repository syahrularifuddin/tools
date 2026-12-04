<script lang="ts">
  import TextField from '../../components/TextField.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { fmtInt } from '../../lib/num';
  import { latestWorker } from '../../lib/worker';
  import { parseInput, analyse, MAX_DIGITS, RANDOM_ROUNDS, type Report } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, { n: '2024' });

  const run = latestWorker<{ n: bigint }, Report>(() => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }));
  const input = $derived(parseInput(s.n));
  // The default (2024) is analysed here so the prerendered page already shows it: no empty card
  // that grows when the worker answers. Everything after that goes through the worker.
  let res = $state<Report | null>(analyse(2024n));
  let slow = $state(false);
  let failed = $state('');

  $effect(() => {
    const n = input;
    if (typeof n !== 'bigint') return;
    failed = '';
    const t = setTimeout(() => (slow = true), 150);
    run({ n }).then((r) => { res = r; slow = false; })
      .catch((e: Error) => { if (e.message !== 'superseded') { slow = false; failed = 'The calculation failed. Try a smaller number.'; } })
      .finally(() => clearTimeout(t));
    return () => clearTimeout(t);
  });

  const r = $derived(res && typeof input === 'bigint' && res.n === input ? res : null);
  const sup = (e: number) => (e === 1 ? '' : String(e).replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)]));
  const product = $derived(r ? r.factors.map(([p, e]) => fmtInt(p) + sup(e)).concat(r.left.map((m) => `${fmtInt(m)} (composite)`)).join(' × ') : '');
  const verdict = $derived(!r ? '' : r.n < 2n ? 'Neither prime nor composite' : r.prime ? 'Prime' : 'Not prime');
  const note = $derived.by(() => {
    if (!r) return '';
    if (r.n < 2n) return `${r.n} is not prime: primes are whole numbers above 1 with exactly two divisors.`;
    if (!r.prime) return `${fmtInt(r.n)} has divisors other than 1 and itself.`;
    return r.certain ? 'Proven by deterministic Miller–Rabin.' : `Probable prime: passed ${13 + RANDOM_ROUNDS} Miller–Rabin rounds (chance of error below 4⁻${RANDOM_ROUNDS}, about 1 in 10¹⁹).`;
  });
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <TextField label="Number" bind:value={s.n} inputmode="numeric" error={typeof input !== 'bigint' && s.n.trim() ? input.error : ''}
      hint="A whole number up to {MAX_DIGITS} digits." />
  </div>

  <div class="grid gap-4 min-w-0">
    {#if typeof input !== 'bigint'}
      <div class="card p-5 text-fg-2" role="status">{input.error}</div>
    {:else if failed}
      <div class="card p-5 text-fg-2" role="status">{failed}</div>
    {:else if r}
      <ResultCard label="Is {fmtInt(r.n)} prime?" value={verdict} tone="primary" copy={null} sub={note} />
      {#if r.n > 1n}
        <ResultCard label="Prime factorisation" value={product} size="md"
          copy={r.factors.map(([p, e]) => (e > 1 ? `${p}^${e}` : String(p))).join(' × ')}
          sub={r.left.length ? 'Some parts could not be split within a few seconds; they are composite but their factors are large.' : `${fmtInt(r.n)} = ${product}`} />
      {/if}
      <div class="grid grid-cols-2 gap-3">
        <ResultCard size="sm" label="Number of divisors" value={r.divisors === null ? (r.n === 0n ? 'Infinite' : 'Unknown') : fmtInt(r.divisors)} copy={null} />
        <ResultCard size="sm" label="Next prime" value={fmtInt(r.next)} copy={String(r.next)} />
        <ResultCard size="sm" label="Previous prime" value={r.prev === null ? 'None' : fmtInt(r.prev)} copy={r.prev === null ? null : String(r.prev)} />
        <ResultCard size="sm" label="Digits" value={String(String(r.n).length)} copy={null} />
      </div>
    {:else}
      <div class="card p-5 text-fg-2" role="status">{slow ? 'Working…' : ''}</div>
    {/if}
  </div>
</div>
