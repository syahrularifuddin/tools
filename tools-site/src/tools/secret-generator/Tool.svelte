<script lang="ts">
  import NumberInput from '../../components/NumberInput.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import SecretList from './SecretList.svelte';
  import SecretCard from './SecretCard.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum, fmtInt } from '../../lib/num';
  import { iRefresh } from '../../lib/icons';
  import { generate, validate, type Format } from './logic';

  // Presets fix the format (random-hex, random-base64).
  let { slug, format: fixed = '' }: { slug: string; format?: string } = $props();
  const s = toolState(slug, { bytes: '32', format: fixed || 'hex', count: '1' });
  const format = $derived((fixed || s.format) as Format);
  const bytes = $derived(parseNum(s.bytes));
  const count = $derived(parseNum(s.count));
  const error = $derived(validate(bytes, count));

  // Generated secrets are output, never tool state (they would end up in links and storage).
  let values = $state<string[]>([]);
  function run() { if (!error) values = generate(bytes, count, format); }
  $effect(() => { void [bytes, count, format]; run(); });

  const names: Record<Format, string> = { hex: 'hex characters', base64: 'Base64 characters', base64url: 'Base64url characters' };
  const sub = $derived(values.length ? `${fmtInt(values[0].length)} ${names[format]} · ${fmtInt(bytes * 8)} bits` : '');
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <NumberInput label="Length in bytes" bind:value={s.bytes} integer min={1} max={1024} hint="32 bytes = 256 bits, the usual size for keys and tokens." />
    {#if !fixed}
      <Segmented label="Format" bind:value={s.format} options={[{ value: 'hex', label: 'Hex' }, { value: 'base64', label: 'Base64' }, { value: 'base64url', label: 'Base64url' }]} />
    {/if}
    <NumberInput label="How many" bind:value={s.count} integer min={1} max={100} />
    <button type="button" class="btn btn-primary" onclick={run} disabled={!!error}>
      <span class="text-[18px] flex">{@html iRefresh}</span><span>Generate</span>
    </button>
  </div>

  <div class="grid gap-4 min-w-0">
    {#if error}
      <div class="card p-5 text-fg-2" role="status">{error}</div>
    {:else if values.length === 1}
      <SecretCard label="Secret" value={values[0]} {sub} />
    {:else if values.length}
      <SecretList label="{values.length} secrets · {sub}" {values} />
    {:else}
      <div class="card p-5 text-fg-2">Generating…</div>
    {/if}
    <p class="text-[13px] text-fg-3">Made in this tab with <code>crypto.getRandomValues</code>. Not saved and not put in shared links.</p>
  </div>
</div>

