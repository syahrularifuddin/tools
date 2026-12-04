<script lang="ts">
  import FileDrop from '../../components/FileDrop.svelte';
  import PasswordField from '../encrypt-text/PasswordField.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { fmtSize as fmtBytes } from '../file-hash/logic';
  import { downloadBlob } from '../../lib/download';
  import { iDownload } from '../../lib/icons';
  import { validatePassword } from '../encrypt-text/logic';
  import { checkSize, processFile } from './logic';

  // mode="decrypt" is the decrypt-file preset.
  let { slug, mode = 'encrypt' }: { slug: string; mode?: string } = $props();
  const decrypting = mode === 'decrypt';
  const verb = decrypting ? 'Decrypt' : 'Encrypt';

  // Files and passwords are never tool state.
  let file = $state<File | null>(null);
  let password = $state('');
  let result = $state<{ name: string; blob: Blob } | null>(null);
  let error = $state('');
  let busy = $state(false);
  toolState(slug, {}, () => { file = null; password = error = ''; result = null; });

  $effect(() => { void [file, password]; result = null; error = ''; });

  async function run() {
    error = !file ? `Choose a file to ${verb.toLowerCase()}.` : validatePassword(password) ?? checkSize(file.size, decrypting) ?? '';
    if (error || !file) return;
    busy = true;
    const [f, p] = [file, password];
    try {
      const out = await processFile(new Uint8Array(await f.arrayBuffer()), f.name, p, decrypting);
      if (f === file && p === password) result = { name: out.name, blob: new Blob([out.data as Uint8Array<ArrayBuffer>], { type: 'application/octet-stream' }) };
    } catch (e) {
      error = e instanceof Error && e.name !== 'NotReadableError' ? e.message : 'Could not read the file.';
    } finally { busy = false; }
  }
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <FileDrop label={decrypting ? 'Encrypted file' : 'File'} onfiles={(f) => (file = f[0])} accept={decrypting ? '.enc,application/octet-stream' : ''}
      hint={decrypting ? 'A .enc file made by Encrypt File.' : 'Any file up to 512 MB.'} />
    {#if file}<p class="text-sm text-fg-2 break-all">{file.name} · {fmtBytes(file.size)}</p>{/if}
    <PasswordField bind:value={password} hint={decrypting ? '' : 'Use a long passphrase. Without it the file cannot be recovered.'} />
    <button type="button" class="btn btn-primary hover:bg-primary-press" onclick={run} disabled={busy}>{busy ? `${verb}ing…` : verb}</button>
  </div>

  <div class="grid gap-4 min-w-0">
    {#if error}
      <div class="card p-5 text-danger" role="status">{error}</div>
    {:else if result}
      <div class="rounded-lg border p-4 sm:p-5 min-w-0 bg-tint border-primary/20 grid gap-3" role="status">
        <div>
          <p class="text-[13px] font-medium text-fg-2">{decrypting ? 'Decrypted file' : 'Encrypted file'}</p>
          <p class="mt-1 font-semibold break-all">{result.name}</p>
          <p class="text-[13px] text-fg-2">{fmtBytes(result.blob.size)}{decrypting ? '' : ' · AES-256-GCM, PBKDF2-SHA256 600,000 rounds'}</p>
        </div>
        <button type="button" class="btn btn-primary justify-self-start" onclick={() => result && downloadBlob(result.blob, result.name)}>
          <span class="text-[16px] flex">{@html iDownload}</span>Download {result.name}
        </button>
      </div>
    {:else}
      <div class="card p-5 text-fg-2" role="status">
        {busy ? 'Deriving the key from your password and processing the file…' : `Choose a file, enter the password and press ${verb}.`}
      </div>
    {/if}
    <p class="text-[13px] text-fg-3">The file is processed in this tab with Web Crypto and is never uploaded. Passwords are never saved or put in links.</p>
  </div>
</div>
