<script lang="ts">
  import TextField from '../../components/TextField.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { fmtInt } from '../../lib/num';
  import { parseInts, validate, gcdLcm, euclidSteps } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, { nums: '48, 180' });

  const parsed = $derived(parseInts(s.nums));
  const error = $derived(validate(parsed));
  const r = $derived(error ? null : gcdLcm(parsed.values));
  const steps = $derived(!error && parsed.values.length === 2 ? euclidSteps(parsed.values[0], parsed.values[1]) : []);
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <TextField label="Numbers" bind:value={s.nums} rows={3} mono error={error && s.nums.trim() ? error : ''}
      hint="Two or more whole numbers, separated by commas, spaces or new lines." />
  </div>

  <div class="grid gap-4 min-w-0">
    {#if r}
      <ResultCard label="Greatest common divisor (GCD)" value={fmtInt(r.gcd)} copy={String(r.gcd)} tone="primary"
        sub={r.gcd === 1n ? 'The numbers are coprime.' : ''} />
      <ResultCard label="Least common multiple (LCM)" value={fmtInt(r.lcm)} copy={String(r.lcm)} size="md" />
      {#if steps.length}
        <section class="card p-5" aria-labelledby="euclid-h">
          <h2 id="euclid-h" class="text-sm font-semibold mb-2">Euclid's algorithm</h2>
          <ol class="grid gap-1 font-mono text-sm overflow-x-auto">
            {#each steps as st, i (i)}
              <li class="whitespace-nowrap">{fmtInt(st.a)} = {fmtInt(st.q)} × {fmtInt(st.b)} + {fmtInt(st.r)}</li>
            {/each}
          </ol>
          <p class="hint mt-2">The last non-zero remainder, {fmtInt(r.gcd)}, is the GCD. LCM = |a × b| ÷ GCD.</p>
        </section>
      {/if}
    {:else}
      <div class="card p-5 text-fg-2" role="status">{error}</div>
    {/if}
  </div>
</div>
