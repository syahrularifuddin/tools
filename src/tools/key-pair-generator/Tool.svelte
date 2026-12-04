<script lang="ts">
  import Select from '../../components/Select.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import TextField from '../../components/TextField.svelte';
  import CopyButton from '../../components/CopyButton.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { downloadText } from '../../lib/download';
  import { iDownload, iRefresh } from '../../lib/icons';
  import { KEY_TYPES, exportKeys, generateKeys, type Exported, type KeyFormat, type KeyType } from './logic';

  // Presets: rsa-key-generator (types="rsa"), ssh-key-generator (format="openssh").
  let { slug, types = 'all', format: fixed = '' }: { slug: string; types?: string; format?: string } = $props();
  const choices = (Object.keys(KEY_TYPES) as KeyType[]).filter((t) => types !== 'rsa' || t.startsWith('RSA'));
  const s = toolState(slug, { type: choices[0], format: fixed || 'pem', comment: 'me@laptop' });
  const format = $derived((fixed || s.format) as KeyFormat);

  // Keys are secrets: plain component state only.
  let pair = $state<{ type: KeyType; keys: CryptoKeyPair } | null>(null);
  let out = $state<Exported | null>(null);
  let busy = $state(false);
  let error = $state('');
  let seq = 0;

  async function run() {
    const t = s.type as KeyType, n = ++seq;
    busy = true; error = '';
    try {
      const keys = await generateKeys(t);
      if (n === seq) pair = { type: t, keys };
    } catch {
      if (n === seq) error = `This browser can't generate ${KEY_TYPES[t].label} keys.`;
    } finally { if (n === seq) busy = false; }
  }
  $effect(() => { void s.type; run(); });
  $effect(() => {
    const p = pair, f = format, c = s.comment.trim();
    if (!p) return;
    exportKeys(p.keys, p.type, f, c).then((e) => { if (pair === p) out = e; });
  });
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <Select label="Key type" bind:value={s.type} options={choices.map((t) => ({ value: t, label: KEY_TYPES[t].label }))}
      hint={types === 'rsa' ? '3072 bits or more for keys meant to last past 2030.' : 'Ed25519 is small, fast and widely supported.'} />
    {#if !fixed}
      <Segmented label="Format" bind:value={s.format} options={[{ value: 'pem', label: 'PEM' }, { value: 'jwk', label: 'JWK' }, { value: 'openssh', label: 'OpenSSH' }]} />
    {/if}
    {#if format === 'openssh'}<TextField label="Comment" bind:value={s.comment} hint="Shown at the end of the public key, usually user@host." />{/if}
    <button type="button" class="btn btn-primary" onclick={run} disabled={busy}>
      <span class="text-[18px] flex">{@html iRefresh}</span><span>{busy ? 'Generating…' : 'Generate new keys'}</span>
    </button>
  </div>

  <div class="grid gap-4 min-w-0" aria-busy={busy}>
    {#if error}
      <div class="card p-5 text-fg-2" role="status">{error}</div>
    {:else if out && pair}
      {#if out.fingerprint}
        <div class="rounded-lg border p-4 min-w-0 bg-tint border-primary/20">
          <p class="text-[13px] font-medium text-fg-2">Fingerprint</p>
          <output class="block mt-1 font-mono text-sm font-semibold text-primary break-all">{out.fingerprint}</output>
        </div>
      {/if}
      {#each [['Public key', out.publicKey, out.files[1]], ['Private key', out.privateKey, out.files[0]]] as [name, text, file] (name)}
        <div class="card p-4 min-w-0">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h2 class="text-[13px] font-medium text-fg-2">{name} <span class="font-mono">{file}</span></h2>
            <div class="flex gap-1">
              <CopyButton text={text} iconOnly label="Copy {name.toLowerCase()}" />
              <button type="button" class="btn btn-ghost btn-sm w-9 pointer-coarse:w-11 px-0" aria-label="Download {name.toLowerCase()}" title="Download {name.toLowerCase()}"
                onclick={() => downloadText(text, file, format === 'jwk' ? 'application/json' : 'text/plain')}><span class="text-[15px] flex">{@html iDownload}</span></button>
            </div>
          </div>
          <pre class="mt-2 font-mono text-[12px] whitespace-pre-wrap break-all max-h-80 overflow-auto" role="region" tabindex="0" aria-label={name}>{text}</pre>
        </div>
      {/each}
      <p class="text-[13px] text-fg-3">Generated with Web Crypto in this tab. The private key is not encrypted: keep it private{format === 'openssh' ? ', and add a passphrase with ssh-keygen -p -f ' + out.files[0] : ''}. Nothing is saved or sent.</p>
    {:else}
      <div class="card p-5 text-fg-2" role="status">Generating…</div>
    {/if}
  </div>
</div>
