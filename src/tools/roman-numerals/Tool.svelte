<script lang="ts">
  import TextField from '../../components/TextField.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum, fmtInt } from '../../lib/num';
  import { toRoman, fromRoman } from './logic';

  let { slug }: { slug: string } = $props();
  // `from` is the field typed in last; the other field shows the conversion.
  const s = toolState(slug, { from: 'num', text: '1994' });

  const r = $derived(s.from === 'num'
    ? (s.text.trim() ? toRoman(parseNum(s.text)) : { error: '' })
    : fromRoman(s.text));
  const ok = $derived('numeral' in r ? r : null);
  const err = $derived('error' in r ? r.error : '');
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <TextField label="Number" inputmode="numeric" hint="1 to 3999"
      bind:value={() => (s.from === 'num' ? s.text : ok ? String(ok.value) : ''), (v) => { s.from = 'num'; s.text = v; }}
      error={s.from === 'num' ? err : ''} />
    <TextField label="Roman numeral" mono hint="Lower case is fine, e.g. mcmxciv"
      bind:value={() => (s.from === 'roman' ? s.text : ok ? ok.numeral : ''), (v) => { s.from = 'roman'; s.text = v; }}
      error={s.from === 'roman' && s.text.trim() ? err : ''} />
  </div>

  <div class="grid gap-4 min-w-0">
    {#if ok}
      {#if s.from === 'num'}
        <ResultCard tone="primary" label="Roman numeral" value={ok.numeral} sub="{fmtInt(ok.value)} in Roman numerals" />
      {:else}
        <ResultCard tone="primary" label="Number" value={fmtInt(ok.value)} copy={String(ok.value)} sub="{ok.numeral} as a number" />
      {/if}
      <div class="card p-5">
        <p class="text-[13px] font-medium text-fg-2 mb-3">Breakdown by place value</p>
        <ul class="flex flex-wrap gap-2" aria-label="Breakdown">
          {#each ok.parts as p (p.value)}
            <li class="rounded-md bg-subtle border border-line px-3 py-2 text-center min-w-16">
              <span class="block font-mono font-semibold text-lg">{p.numeral}</span>
              <span class="block text-[13px] text-fg-2 tabular">{fmtInt(p.value)}</span>
            </li>
          {/each}
        </ul>
        <p class="mt-3 font-mono text-sm break-words">{ok.parts.map((p) => p.numeral).join(' ')} = {ok.parts.map((p) => fmtInt(p.value)).join(' + ')}</p>
      </div>
    {:else}
      <div class="card p-5 text-fg-2" role="status">{err || 'Type a number or a Roman numeral.'}</div>
    {/if}
    <p class="hint">Rules: I, X, C and M repeat up to three times; V, L and D never repeat; only IV, IX, XL, XC, CD and CM subtract.</p>
  </div>
</div>
