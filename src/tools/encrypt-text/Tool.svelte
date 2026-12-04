<script lang="ts">
  import TextField from '../../components/TextField.svelte';
  import CopyButton from '../../components/CopyButton.svelte';
  import SecretCard from '../secret-generator/SecretCard.svelte';
  import PasswordField from './PasswordField.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { fmtInt } from '../../lib/num';
  import { decryptText, encryptText, validatePassword } from './logic';

  // mode="decrypt" is the decrypt-text preset.
  let { slug, mode = 'encrypt' }: { slug: string; mode?: string } = $props();
  const decrypting = mode === 'decrypt';

  // Everything here is secret, so nothing goes into tool state; Reset still clears it.
  let input = $state('');
  let password = $state('');
  let output = $state<string | null>(null);
  let error = $state('');
  let busy = $state(false);
  toolState(slug, {}, () => { input = password = error = ''; output = null; });

  // A result belongs to the inputs that made it.
  $effect(() => { void [input, password]; output = null; error = ''; });

  async function run() {
    error = validatePassword(password) ?? (decrypting && !input.trim() ? 'Paste the encrypted text.' : '');
    if (error) return;
    busy = true;
    const [i, p] = [input, password];
    try {
      const r = decrypting ? await decryptText(i, p) : await encryptText(i, p);
      if (i === input && p === password) output = r;
    } catch (e) {
      error = (e as Error).message;
    } finally { busy = false; }
  }
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <TextField label={decrypting ? 'Encrypted text' : 'Text'} bind:value={input} rows={7} mono={decrypting} placeholder={decrypting ? 'SEFMTwEA…' : 'The message to protect'} />
    <PasswordField bind:value={password} hint={decrypting ? '' : 'Use a long passphrase. Without it the text cannot be recovered.'} />
    <button type="button" class="btn btn-primary hover:bg-primary-press" onclick={run} disabled={busy}>{busy ? (decrypting ? 'Decrypting…' : 'Encrypting…') : decrypting ? 'Decrypt' : 'Encrypt'}</button>
  </div>

  <div class="grid gap-4 min-w-0">
    {#if error}
      <div class="card p-5 text-danger" role="status">{error}</div>
    {:else if output !== null && !decrypting}
      <SecretCard label="Encrypted text" value={output} sub="{fmtInt(output.length)} characters · AES-256-GCM, PBKDF2-SHA256 600,000 rounds" />
    {:else if output !== null}
      <div class="rounded-lg border p-4 sm:p-5 min-w-0 bg-tint border-primary/20">
        <div class="flex items-start justify-between gap-3">
          <p class="text-[13px] font-medium text-fg-2">Decrypted text</p>
          <CopyButton text={output} iconOnly label="Copy decrypted text" />
        </div>
        <pre class="mt-1 whitespace-pre-wrap break-words text-[15px]" aria-live="polite">{output}</pre>
      </div>
    {:else}
      <div class="card p-5 text-fg-2" role="status">
        {busy ? 'Deriving the key from your password (600,000 rounds)…' : decrypting ? 'Paste the encrypted text, enter the password and press Decrypt.' : 'Type the text, choose a password and press Encrypt.'}
      </div>
    {/if}
    <p class="text-[13px] text-fg-3">Runs in this tab with Web Crypto. The text and password are never saved, sent or put in links.</p>
  </div>
</div>
