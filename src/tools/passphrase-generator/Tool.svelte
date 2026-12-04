<script lang="ts">
  import { onMount } from 'svelte';
  import NumberInput from '../../components/NumberInput.svelte';
  import Select from '../../components/Select.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import SecretCard from '../secret-generator/SecretCard.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum, fmt, fmtInt } from '../../lib/num';
  import { iRefresh } from '../../lib/icons';
  import { SEPARATORS, entropyBits, generatePassphrase, parseWords, validate, type Separator } from './logic';
  import { STRENGTHS, durationFromLog10, log10CrackSeconds, strength } from '../password-generator/logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, { words: '6', separator: 'hyphen', capitalize: false, digit: false });
  const opts = $derived({ words: parseNum(s.words), separator: s.separator as Separator, capitalize: s.capitalize, digit: s.digit });
  const error = $derived(validate(opts));

  let list = $state<string[]>([]);
  let loadError = $state('');
  onMount(() => {
    import('./words').then((m) => (list = parseWords(m.default))).catch(() => (loadError = 'The word list failed to load. Reload the page.'));
  });

  // The passphrase is output, never tool state.
  let phrase = $state('');
  function run() { if (!error && list.length) phrase = generatePassphrase(list, opts); }
  $effect(() => { void [opts, list]; run(); });

  const bits = $derived(list.length && !error ? entropyBits(list.length, opts) : 0);
  const level = $derived(strength(bits));
  const sepLabels: Record<Separator, string> = { hyphen: 'Hyphen (-)', space: 'Space', dot: 'Dot (.)', underscore: 'Underscore (_)', comma: 'Comma (,)' };
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <NumberInput label="Words" bind:value={s.words} integer min={3} max={20} hint="6 words is a good default; 7+ for a master password." />
    <Select label="Separator" bind:value={s.separator} options={Object.keys(SEPARATORS).map((k) => ({ value: k, label: sepLabels[k as Separator] }))} />
    <div class="grid">
      <Toggle label="Capitalise words" bind:checked={s.capitalize} />
      <Toggle label="Add a digit" bind:checked={s.digit} hint="One random digit after a random word" />
    </div>
    <button type="button" class="btn btn-primary" onclick={run} disabled={!!error || !list.length}>
      <span class="text-[18px] flex">{@html iRefresh}</span><span>Generate</span>
    </button>
  </div>

  <div class="grid gap-4 min-w-0">
    {#if error || loadError}
      <div class="card p-5 text-fg-2" role="status">{error || loadError}</div>
    {:else if phrase}
      <SecretCard label="Passphrase" value={phrase} sub="{fmtInt(opts.words)} words · {fmtInt(phrase.length)} characters">
        <div class="mt-3 flex gap-1" aria-hidden="true">
          {#each STRENGTHS as name, i (name)}<span class="h-1.5 flex-1 rounded-full {i <= level ? ['bg-danger', 'bg-danger', 'bg-warn', 'bg-success', 'bg-success'][level] : 'bg-line'}"></span>{/each}
        </div>
        <p class="mt-1.5 text-[13px] font-medium">Strength: {STRENGTHS[level]}</p>
      </SecretCard>
      <div class="grid grid-cols-2 gap-3">
        <ResultCard size="sm" label="Entropy" value="{fmt(bits, { max: 1 })} bits" sub="{fmtInt(list.length)}-word list" copy={null} />
        <ResultCard size="sm" label="Average time to guess" value={durationFromLog10(log10CrackSeconds(bits), fmtInt)} sub="at 10 billion guesses a second" copy={null} />
      </div>
    {:else}
      <div class="card p-5 text-fg-2">Loading the word list…</div>
    {/if}
    <p class="text-[13px] text-fg-3">Words are picked in this tab with <code>crypto.getRandomValues</code>. The passphrase is not saved and never goes into shared links.</p>
  </div>
</div>
