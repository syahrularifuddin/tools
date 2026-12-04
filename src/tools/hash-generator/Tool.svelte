<script lang="ts">
  import TextField from '../../components/TextField.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import CopyButton from '../../components/CopyButton.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { HASH_ALGOS, formatDigest, hashAll, type HashAlgo, type OutFormat } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, { text: 'Hello, world!', format: 'hex', useHmac: false, upper: false }, () => (key = ''));
  // The HMAC key is a secret: plain component state, never in links or storage.
  let key = $state('');

  let digests = $state<Record<HashAlgo, Uint8Array> | null>(null);
  let seq = 0;
  $effect(() => {
    const text = s.text, k = s.useHmac ? key : undefined, n = ++seq;
    hashAll(text, k).then((r) => { if (n === seq) digests = r; });
  });

  const out = (a: HashAlgo) => {
    const v = digests ? formatDigest(digests[a], s.format as OutFormat) : '';
    return s.upper && s.format === 'hex' ? v.toUpperCase() : v;
  };
  const notes: Partial<Record<HashAlgo, string>> = { MD5: 'Insecure: collisions are easy to make. Checksums only.', 'SHA-1': 'Weak: collisions have been shown. Avoid for new work.' };
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <TextField label="Text" bind:value={s.text} rows={5} hint="Hashed as UTF-8 bytes, exactly as typed (spaces and line breaks count)." />
    <Segmented label="Output" bind:value={s.format} options={[{ value: 'hex', label: 'Hex' }, { value: 'base64', label: 'Base64' }]} />
    <div class="grid">
      {#if s.format === 'hex'}<Toggle label="Uppercase hex" bind:checked={s.upper} />{/if}
      <Toggle label="HMAC with a secret key" bind:checked={s.useHmac} />
    </div>
    {#if s.useHmac}<TextField label="HMAC key" bind:value={key} mono hint="UTF-8 text. Kept in this tab only; not saved or put in links." />{/if}
  </div>

  <div class="grid gap-3 min-w-0" aria-live="polite">
    {#each HASH_ALGOS as a (a)}
      <div class="rounded-lg border p-4 min-w-0 {a === 'SHA-256' ? 'bg-tint border-primary/20' : 'bg-surface border-line'}">
        <div class="flex items-start justify-between gap-3">
          <p class="text-[13px] font-medium text-fg-2">{s.useHmac ? `HMAC-${a}` : a}</p>
          <CopyButton text={out(a)} iconOnly label="Copy {a}" />
        </div>
        <output class="block mt-1 font-mono text-sm break-all {a === 'SHA-256' ? 'text-primary font-semibold' : ''}">{out(a) || '…'}</output>
        {#if notes[a]}<p class="mt-1 text-[13px] {a === 'MD5' ? 'text-danger' : 'text-warn'}">{notes[a]}</p>{/if}
      </div>
    {/each}
  </div>
</div>
