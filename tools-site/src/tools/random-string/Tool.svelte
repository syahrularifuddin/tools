<script lang="ts">
  import NumberInput from '../../components/NumberInput.svelte';
  import Select from '../../components/Select.svelte';
  import TextField from '../../components/TextField.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import SecretCard from '../secret-generator/SecretCard.svelte';
  import SecretList from '../secret-generator/SecretList.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum, fmt, fmtInt } from '../../lib/num';
  import { iRefresh } from '../../lib/icons';
  import { CHARSETS, alphabet, entropyBits, fromLog10, generate, log10IdsForCollision, validate, type Charset } from './logic';

  // mode: '' = random strings, 'nanoid' = Nano ID defaults, 'pin' = digits only with easy-PIN filter.
  let { slug, mode = '' }: { slug: string; mode?: string } = $props();
  const pin = mode === 'pin';
  const s = toolState(slug, {
    charset: mode === 'nanoid' ? 'nanoid' : 'alnum', custom: 'abcdef123456',
    length: pin ? '4' : mode === 'nanoid' ? '21' : '16', count: pin ? '1' : '5', avoidEasy: true,
  });

  const chars = $derived(pin ? alphabet('digits') : alphabet(s.charset as Charset, s.custom));
  const opts = $derived({ chars, length: parseNum(s.length), count: parseNum(s.count), avoidEasy: pin && s.avoidEasy });
  const error = $derived(validate(opts, pin));

  // Output, not state: never in links or storage.
  let values = $state<string[]>([]);
  function run() { if (!error) values = generate(opts); }
  $effect(() => { void opts; run(); });

  const bits = $derived(error ? 0 : entropyBits(chars.length, opts.length, opts.avoidEasy));
  const noun = pin ? 'PIN' : mode === 'nanoid' ? 'ID' : 'string';
  const each = $derived(values.length ? `${fmtInt([...values[0]].length)} ${pin ? 'digits' : 'characters'}` : '');
  const small = (n: number) => fmtInt(n);
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    {#if !pin}
      <Select label="Characters" bind:value={s.charset} options={Object.entries(CHARSETS).map(([value, c]) => ({ value, label: c.label }))} />
      {#if s.charset === 'custom'}<TextField label="Alphabet" bind:value={s.custom} mono hint="Each different character is equally likely." />{/if}
    {/if}
    <div class="grid grid-cols-2 gap-3">
      <NumberInput label="Length" bind:value={s.length} integer min={pin ? 3 : 1} max={pin ? 12 : 1024} />
      <NumberInput label="How many" bind:value={s.count} integer min={1} max={500} />
    </div>
    {#if pin}<Toggle label="Avoid easy PINs" bind:checked={s.avoidEasy} hint="Skips 0000, 1234, 9876, 1212 and the like." />{/if}
    <button type="button" class="btn btn-primary" onclick={run} disabled={!!error}>
      <span class="text-[18px] flex">{@html iRefresh}</span><span>Generate</span>
    </button>
  </div>

  <div class="grid gap-4 min-w-0">
    {#if error}
      <div class="card p-5 text-fg-2" role="status">{error}</div>
    {:else if values.length === 1}
      <SecretCard label={pin ? 'PIN' : `Random ${noun}`} value={values[0]} sub={each} />
    {:else if values.length}
      <SecretList label="{values.length} {noun}s · {each} each" {values} />
    {/if}
    {#if !error}
      <div class="grid grid-cols-2 gap-3">
        <ResultCard size="sm" label="Entropy" value="{fmt(bits, { max: 1 })} bits" sub="{fmtInt(chars.length)}-character alphabet" copy={null} />
        {#if pin}
          <ResultCard size="sm" label="Possible PINs" value={fromLog10(bits * Math.log10(2), small)} sub="A thief with 3 tries: {fmt(300 / 2 ** bits, { max: 3 })}% chance" copy={null} />
        {:else}
          <ResultCard size="sm" label="1% chance of a repeat after" value="{fromLog10(log10IdsForCollision(bits), small)} {noun}s" copy={null} />
        {/if}
      </div>
    {/if}
    <p class="text-[13px] text-fg-3">Drawn in this tab with <code>crypto.getRandomValues</code> and rejection sampling, so every character is equally likely. Not saved and not put in shared links.</p>
  </div>
</div>
