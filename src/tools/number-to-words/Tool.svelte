<script lang="ts">
  import TextField from '../../components/TextField.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import Field from '../../components/Field.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { locale, fmtInt } from '../../lib/num';
  import { getSettings } from '../../lib/storage';
  import { decimalSep } from '../statistics-calculator/logic';
  import { parseNumber, toWords, moneyWords, applyCase, CURRENCY_WORDS, type Lang, type Case } from './logic';

  // `money` set = amount-in-words preset: currency-aware output.
  let { slug, money = false }: { slug: string; money?: boolean } = $props();
  const cur = getSettings().currency; // same source as lib/money currency(), without loading money.ts
  const s = toolState(slug, {
    n: money ? '1250000' : '1234.56',
    lang: locale().toLowerCase().startsWith('id') ? 'id' : 'en',
    form: 'cardinal',
    cur: cur in CURRENCY_WORDS ? cur : 'USD',
    rupiah: 'whole',
    case: 'lower',
  });

  const dec = $derived(decimalSep(locale()));
  const p = $derived(parseNumber(s.n, dec));
  const lang = $derived(s.lang as Lang);
  const wantOrdinal = $derived(!money && s.form === 'ordinal' && lang === 'en');
  const ordinalOk = $derived(wantOrdinal && !('error' in p) && !p.neg && !/[1-9]/.test(p.frac));
  const words = $derived.by(() => {
    if ('error' in p) return '';
    const w = money
      ? moneyWords(p, s.cur, lang, s.cur !== 'IDR' || s.rupiah === 'sen')
      : toWords(p, lang, { ordinal: ordinalOk });
    return applyCase(w, s.case as Case);
  });
  const shown = $derived('error' in p ? '' : `${p.neg ? '−' : ''}${fmtInt(BigInt(p.int))}${p.frac ? dec + p.frac : ''}`);
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <TextField label={money ? 'Amount' : 'Number'} bind:value={s.n} inputmode="decimal" error={'error' in p && s.n.trim() ? p.error : ''}
      hint={money ? '' : 'Whole numbers up to 36 digits, decimals and negatives.'} />
    {#if money}
      <Field label="Currency">
        {#snippet children({ id, describedby })}
          <select {id} class="input" bind:value={s.cur} aria-describedby={describedby}>
            {#each Object.entries(CURRENCY_WORDS) as [code, c] (code)}<option value={code}>{code} · {c.name}</option>{/each}
          </select>
        {/snippet}
      </Field>
    {/if}
    <Segmented label="Language" bind:value={s.lang} options={[{ value: 'en', label: 'English' }, { value: 'id', label: 'Bahasa Indonesia' }]} />
    {#if money && s.cur === 'IDR'}
      <Segmented label="Rupiah" bind:value={s.rupiah} options={[{ value: 'whole', label: 'Whole rupiah (usual)' }, { value: 'sen', label: 'With sen' }]} />
    {:else if !money && s.lang === 'en'}
      <Segmented label="Form" bind:value={s.form} options={[{ value: 'cardinal', label: 'Cardinal (one, two)' }, { value: 'ordinal', label: 'Ordinal (first, second)' }]} />
    {/if}
    <Segmented label="Capitalisation" bind:value={s.case} options={[
      { value: 'lower', label: 'lowercase' }, { value: 'sentence', label: 'Sentence case' },
      { value: 'title', label: 'Title Case' }, { value: 'upper', label: 'UPPERCASE' },
    ]} />
  </div>

  <div class="grid gap-4 min-w-0">
    {#if words}
      <ResultCard label={money ? 'Amount in words' : 'In words'} value={words} size="md" tone="primary"
        sub={money ? `${s.cur} ${shown}` : wantOrdinal && !ordinalOk ? `${shown} · ordinals need a whole number of 0 or more` : shown} />
    {:else}
      <div class="card p-5 text-fg-2" role="status">{'error' in p ? p.error : ''}</div>
    {/if}
  </div>
</div>
