<script lang="ts">
  import NumberInput from '../../components/NumberInput.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import SecretCard from '../secret-generator/SecretCard.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum, fmt, fmtInt } from '../../lib/num';
  import { iRefresh } from '../../lib/icons';
  import { STRENGTHS, durationFromLog10, entropyBits, generatePassword, log10CrackSeconds, strength, validate } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, { length: '20', upper: true, lower: true, digits: true, symbols: true, noAmbiguous: false });
  const opts = $derived({ length: parseNum(s.length), upper: s.upper, lower: s.lower, digits: s.digits, symbols: s.symbols, noAmbiguous: s.noAmbiguous });
  const error = $derived(validate(opts));

  // The password is output, never tool state: it must not reach links or storage.
  let password = $state('');
  function run() { if (!error) password = generatePassword(opts); }
  $effect(() => { void opts; run(); });

  const bits = $derived(error ? 0 : entropyBits(opts));
  const level = $derived(strength(bits));
  const tones = ['bg-danger', 'bg-danger', 'bg-warn', 'bg-success', 'bg-success'];
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <NumberInput label="Length" bind:value={s.length} integer min={4} max={256} hint="16 or more is a good minimum; 20+ for anything important." />
    <div class="grid">
      <Toggle label="Uppercase (A–Z)" bind:checked={s.upper} />
      <Toggle label="Lowercase (a–z)" bind:checked={s.lower} />
      <Toggle label="Digits (0–9)" bind:checked={s.digits} />
      <Toggle label="Symbols (!#$%&…)" bind:checked={s.symbols} />
      <Toggle label="Leave out look-alikes" bind:checked={s.noAmbiguous} hint="No I, l, 1, O, 0, o or |" />
    </div>
    <button type="button" class="btn btn-primary" onclick={run} disabled={!!error}>
      <span class="text-[18px] flex">{@html iRefresh}</span><span>Generate</span>
    </button>
  </div>

  <div class="grid gap-4 min-w-0">
    {#if error}
      <div class="card p-5 text-fg-2" role="status">{error}</div>
    {:else if password}
      <SecretCard label="Password" value={password} sub="{fmtInt(password.length)} characters">
        <div class="mt-3 flex gap-1" aria-hidden="true">
          {#each STRENGTHS as name, i (name)}<span class="h-1.5 flex-1 rounded-full {i <= level ? tones[level] : 'bg-line'}"></span>{/each}
        </div>
        <p class="mt-1.5 text-[13px] font-medium">Strength: {STRENGTHS[level]}</p>
      </SecretCard>
      <div class="grid grid-cols-2 gap-3">
        <ResultCard size="sm" label="Entropy" value="{fmt(bits, { max: 1 })} bits" copy={null} />
        <ResultCard size="sm" label="Average time to guess" value={durationFromLog10(log10CrackSeconds(bits), fmtInt)} sub="at 10 billion guesses a second" copy={null} />
      </div>
    {/if}
    <p class="text-[13px] text-fg-3">Generated in this tab with <code>crypto.getRandomValues</code>. Passwords are not saved and never go into shared links.</p>
  </div>
</div>
