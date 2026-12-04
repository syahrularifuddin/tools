<script lang="ts">
  import NumberInput from '../../components/NumberInput.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import TextField from '../../components/TextField.svelte';
  import SecretCard from '../secret-generator/SecretCard.svelte';
  import SecretList from '../secret-generator/SecretList.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum } from '../../lib/num';
  import { iRefresh } from '../../lib/icons';
  import { formatUuid, parseUuid, uuidV4, uuidV7Batch, validateCount } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, { version: '4', count: '5', upper: false, hyphens: true, check: '' });
  const count = $derived(parseNum(s.count));
  const error = $derived(validateCount(count));

  let raw = $state<string[]>([]);
  function run() { if (!error) raw = s.version === '7' ? uuidV7Batch(count) : Array.from({ length: count }, () => uuidV4()); }
  $effect(() => { void [s.version, count]; run(); });
  const values = $derived(raw.map((u) => formatUuid(u, s.upper, s.hyphens)));

  const parsed = $derived(s.check.trim() ? parseUuid(s.check) : null);
  const dateFmt = (d: Date) => new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'medium' }).format(d);
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <Segmented label="Version" bind:value={s.version} options={[{ value: '4', label: 'v4 random' }, { value: '7', label: 'v7 time-ordered' }]} />
    <NumberInput label="How many" bind:value={s.count} integer min={1} max={1000} />
    <div class="grid">
      <Toggle label="Uppercase" bind:checked={s.upper} />
      <Toggle label="Hyphens" bind:checked={s.hyphens} />
    </div>
    <button type="button" class="btn btn-primary" onclick={run} disabled={!!error}>
      <span class="text-[18px] flex">{@html iRefresh}</span><span>Generate</span>
    </button>
  </div>

  <div class="grid gap-4 min-w-0">
    {#if error}
      <div class="card p-5 text-fg-2" role="status">{error}</div>
    {:else if values.length === 1}
      <SecretCard label="UUID v{s.version}" value={values[0]} />
    {:else if values.length}
      <SecretList label="{values.length} UUIDs, version {s.version}{s.version === '7' ? ', in creation order' : ''}" {values} />
    {/if}

    <div class="card p-5 grid gap-3">
      <TextField label="UUID to check" bind:value={s.check} mono placeholder="Paste a UUID to validate and decode" />
      {#if parsed}
        <dl class="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1.5 text-sm" aria-live="polite">
          <dt class="text-fg-2">Valid</dt><dd class="font-medium text-success">Yes</dd>
          <dt class="text-fg-2">Version</dt><dd>{parsed.version === 0 || parsed.version === 15 ? parsed.kind : `Version ${parsed.version} (${parsed.kind})`}</dd>
          <dt class="text-fg-2">Variant</dt><dd>{parsed.variant}</dd>
          <dt class="text-fg-2">Canonical</dt><dd class="font-mono break-all">{parsed.canonical}</dd>
          {#if parsed.time}
            <dt class="text-fg-2">Created</dt><dd>{dateFmt(parsed.time)}<span class="block font-mono text-[13px] text-fg-2">{parsed.time.toISOString()}</span></dd>
          {/if}
        </dl>
      {:else if s.check.trim()}
        <p class="hint-error" role="status">Not a UUID: expected 32 hex digits, optionally as 8-4-4-4-12 with hyphens.</p>
      {/if}
    </div>
  </div>
</div>
