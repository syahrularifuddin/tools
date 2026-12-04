<script lang="ts">
  import { onMount } from 'svelte';
  import TextField from '../../components/TextField.svelte';
  import NumberInput from '../../components/NumberInput.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum, fmt } from '../../lib/num';
  import { iRefresh, iTrash } from '../../lib/icons';
  import { parseDice, stats, notation, roll, flip, standardDice, MAX_COINS, type Roll } from './logic';

  let { slug }: { slug: string } = $props();

  const s = toolState(slug, { dice: '2d6', coins: '1' }, () => (history = []));

  const parsed = $derived(parseDice(s.dice));
  const dice = $derived('error' in parsed ? null : parsed);
  const st = $derived(dice ? stats(dice) : null);
  const coins = $derived(parseNum(s.coins));
  const coinsOk = $derived(Number.isInteger(coins) && coins >= 1 && coins <= MAX_COINS);

  let rolled = $state<{ id: number; label: string; r: Roll } | null>(null);
  let flipped = $state<{ id: number; heads: number; seq: boolean[] } | null>(null);
  let history = $state<{ id: number; text: string }[]>([]);
  let said = $state('');
  let nextId = 0;

  function say(text: string, record: boolean) {
    said = text;
    if (record) history = [{ id: nextId++, text }, ...history].slice(0, 30);
  }

  function rollDice(record = true) {
    if (!dice) return;
    const r = roll(dice), label = notation(dice);
    rolled = { id: nextId++, label, r };
    const parts = r.terms.flatMap((t) => t.rolls.map((x) => (t.sign < 0 ? `−${x}` : String(x))));
    say(`${label}: ${parts.join(', ')}${r.mod ? ` ${r.mod < 0 ? '−' : '+'} ${Math.abs(r.mod)}` : ''} = ${fmt(r.total)}`, record);
  }

  function flipCoins(record = true) {
    if (!coinsOk) return;
    const seq = flip(coins), heads = seq.filter(Boolean).length;
    flipped = { id: nextId++, heads, seq };
    say(coins === 1 ? `Coin: ${heads ? 'Heads' : 'Tails'}` : `${fmt(coins)} coins: ${fmt(heads)} heads, ${fmt(coins - heads)} tails`, record);
  }

  /** Quick die buttons keep the current dice count: "3d6" + d20 → "3d20". */
  function setDie(sides: number) { s.dice = `${dice?.terms[0].count ?? 1}d${sides}`; }

  onMount(() => { rollDice(false); flipCoins(false); });
</script>

<p class="sr-only" aria-live="polite">{said}</p>

<div class="grid gap-6 lg:grid-cols-2 lg:items-start">
  <section class="card p-5 grid gap-4" aria-labelledby="dice-h">
    <h2 id="dice-h" class="text-base font-semibold">Dice</h2>
    <TextField label="Dice notation" bind:value={s.dice} mono
      error={'error' in parsed ? parsed.error : ''}
      hint={st ? `Range ${fmt(st.min)}–${fmt(st.max)} · average ${fmt(st.mean)}` : ''} />
    <div role="group" aria-label="Die type" class="flex flex-wrap gap-2">
      {#each standardDice as d (d)}
        <button type="button" class="chip" aria-pressed={dice?.terms.length === 1 && dice.terms[0].sides === d} onclick={() => setDie(d)}>d{d}</button>
      {/each}
    </div>
    <button type="button" class="btn btn-primary" onclick={() => rollDice()} disabled={!dice}>
      <span class="text-[18px] flex">{@html iRefresh}</span><span>Roll {dice ? notation(dice) : ''}</span>
    </button>

    {#if rolled}
      <div class="rounded-lg border p-4 bg-tint border-primary/20 min-w-0">
        <p class="text-[13px] font-medium text-fg-2">Total of {rolled.label}</p>
        <p class="font-bold tracking-tight text-primary tabular text-[clamp(2rem,8vw,3rem)] leading-tight">{fmt(rolled.r.total)}</p>
        {#key rolled.id}
          <div class="mt-3 grid gap-2">
            {#each rolled.r.terms as t, i (i)}
              <div class="flex flex-wrap items-center gap-1.5">
                <span class="text-[13px] text-fg-2 w-14 shrink-0">{t.sign < 0 ? '−' : ''}{t.count}d{t.sides}</span>
                {#each t.rolls as x, j (j)}
                  <span class="die grid place-items-center min-w-9 h-9 px-1.5 rounded-md border border-line-strong bg-surface font-semibold tabular
                    {x === t.sides && t.sides > 2 ? 'text-primary' : ''}">{x}</span>
                {/each}
              </div>
            {/each}
            {#if rolled.r.mod}<p class="text-[13px] text-fg-2">Modifier {rolled.r.mod < 0 ? '−' : '+'}{fmt(Math.abs(rolled.r.mod))}</p>{/if}
          </div>
        {/key}
      </div>
    {/if}
  </section>

  <section class="card p-5 grid gap-4" aria-labelledby="coin-h">
    <h2 id="coin-h" class="text-base font-semibold">Coin</h2>
    <NumberInput label="Coins" bind:value={s.coins} integer min={1} max={MAX_COINS} />
    <button type="button" class="btn btn-primary" onclick={() => flipCoins()} disabled={!coinsOk}>
      <span class="text-[18px] flex">{@html iRefresh}</span><span>Flip</span>
    </button>
    {#if flipped}
      {@const n = flipped.seq.length}
      <div class="rounded-lg border p-4 bg-tint border-primary/20 min-w-0">
        {#key flipped.id}
          {#if n === 1}
            <p class="text-[13px] font-medium text-fg-2">Result</p>
            <p class="die inline-block font-bold tracking-tight text-primary text-[clamp(2rem,8vw,3rem)] leading-tight">{flipped.heads ? 'Heads' : 'Tails'}</p>
          {:else}
            <div class="grid grid-cols-2 gap-3">
              <div><p class="text-[13px] font-medium text-fg-2">Heads</p><p class="text-2xl font-bold text-primary tabular">{fmt(flipped.heads)} <span class="text-sm font-medium text-fg-2">({fmt((flipped.heads / n) * 100, { max: 1 })} %)</span></p></div>
              <div><p class="text-[13px] font-medium text-fg-2">Tails</p><p class="text-2xl font-bold tabular">{fmt(n - flipped.heads)} <span class="text-sm font-medium text-fg-2">({fmt(((n - flipped.heads) / n) * 100, { max: 1 })} %)</span></p></div>
            </div>
            <p class="mt-3 font-mono text-sm break-all text-fg-2">{flipped.seq.map((h) => (h ? 'H' : 'T')).join(' ')}</p>
          {/if}
        {/key}
      </div>
    {/if}
  </section>
</div>

{#if history.length}
  <section aria-labelledby="dice-history-h" class="card mt-6">
    <div class="flex items-center justify-between gap-3 px-4 py-2.5 border-b border-line">
      <h2 id="dice-history-h" class="text-sm font-semibold">History</h2>
      <button type="button" class="btn btn-ghost btn-sm" onclick={() => (history = [])}>
        <span class="text-[15px] flex">{@html iTrash}</span><span>Clear</span>
      </button>
    </div>
    <ol class="divide-y divide-line text-sm">
      {#each history as h (h.id)}<li class="px-4 py-2 tabular break-words">{h.text}</li>{/each}
    </ol>
  </section>
{/if}

<style>
  @media (prefers-reduced-motion: no-preference) {
    .die { animation: tumble 0.35s ease-out; }
  }
  @keyframes tumble {
    from { transform: rotate(-120deg) scale(0.6); }
    to { transform: none; }
  }
</style>
