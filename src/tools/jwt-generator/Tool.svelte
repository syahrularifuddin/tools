<script lang="ts">
  import { onMount } from 'svelte';
  import TextField from '../../components/TextField.svelte';
  import Select from '../../components/Select.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import CopyButton from '../../components/CopyButton.svelte';
  import SecretCard from '../secret-generator/SecretCard.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { iRefresh } from '../../lib/icons';
  import { importJwsKey, isHmac, signJwt, type Alg } from '../jwt-decoder/logic';
  import { NO_ED25519, compactPayload, generateKeyPair, headerJson, keyFamily, randomSecret, setClaims } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, {
    alg: 'HS256', base64: false,
    payload: '{\n  "sub": "user-42",\n  "name": "Ana Putri",\n  "role": "editor"\n}',
  }, () => { secret = randomSecret('HS256'); privateKey = publicKey = generated = ''; });
  const alg = $derived(s.alg as Alg);

  // Secrets and private keys: plain component state, never in links or storage.
  let secret = $state('');
  let privateKey = $state('');
  let publicKey = $state('');
  let generated = $state(''); // the private key we made, so switching algorithm may replace it
  let family = '';
  let busy = $state(false);
  let noEd25519 = $state(false); // generating an Ed25519 key failed: this browser lacks it

  onMount(() => { secret = randomSecret('HS256'); });

  async function newPair() {
    busy = true;
    try {
      const k = await generateKeyPair(alg);
      privateKey = generated = k.privatePem; publicKey = k.publicPem; family = keyFamily(alg);
    } catch (e) {
      if ((e as Error).message !== NO_ED25519) throw e;
      noEd25519 = true; privateKey = generated = publicKey = ''; family = keyFamily(alg); // family set so the switch effect doesn't retry
    } finally { busy = false; }
  }
  // Switching to an algorithm that needs another kind of key: make one, unless the user pasted their own.
  $effect(() => {
    const a = alg;
    if (isHmac(a) || keyFamily(a) === family) return;
    if (!privateKey || privateKey === generated) newPair();
  });

  const payload = $derived(compactPayload(s.payload));
  let out = $state<{ token: string; error: string }>({ token: '', error: '' });
  let seq = 0;
  $effect(() => {
    const n = ++seq, a = alg, p = payload, keyText = isHmac(alg) ? secret : privateKey, b64 = s.base64;
    if (p.error) { out = { token: '', error: p.error }; return; }
    importJwsKey(a, keyText, 'sign', b64)
      .then((k) => signJwt(headerJson(a), p.json, k, a))
      .then((token) => { if (n === seq) out = { token, error: '' }; })
      .catch((e: Error) => { if (n === seq) out = { token: '', error: a === 'EdDSA' && noEd25519 ? NO_ED25519 : e.message }; });
  });

  const nowSec = () => Math.floor(Date.now() / 1000);
  const groups = [
    { label: 'HMAC (shared secret)', options: ['HS256', 'HS384', 'HS512'] },
    { label: 'RSA', options: ['RS256', 'RS384', 'RS512', 'PS256', 'PS384', 'PS512'] },
    { label: 'Elliptic curve', options: ['ES256', 'ES384', 'ES512', 'EdDSA'] },
  ];
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <Select label="Algorithm" bind:value={s.alg} {groups} />
    <TextField label="Payload" bind:value={s.payload} rows={8} mono error={payload.error} />
    <div class="flex flex-wrap gap-2">
      <button type="button" class="btn btn-secondary btn-sm" onclick={() => (s.payload = setClaims(s.payload, { iat: nowSec() }))}>Set iat to now</button>
      <button type="button" class="btn btn-secondary btn-sm" onclick={() => (s.payload = setClaims(s.payload, { iat: nowSec(), exp: nowSec() + 3600 }))}>Expire in 1 hour</button>
      <button type="button" class="btn btn-secondary btn-sm" onclick={() => (s.payload = setClaims(s.payload, { iat: nowSec(), exp: nowSec() + 86400 }))}>Expire in 1 day</button>
    </div>
    {#if isHmac(alg)}
      <TextField label="Secret" bind:value={secret} mono hint="Kept in this tab only; not saved or put in links." />
      <Toggle label="Secret is Base64-encoded" bind:checked={s.base64} hint="On: the secret above is Base64/Base64url bytes. Off: UTF-8 text." />
      <button type="button" class="btn btn-ghost btn-sm justify-self-start" onclick={() => { secret = randomSecret(alg); s.base64 = false; }}>
        <span class="text-[16px] flex">{@html iRefresh}</span>New random secret
      </button>
    {:else}
      <TextField label="Private key" bind:value={privateKey} rows={6} mono placeholder="-----BEGIN PRIVATE KEY-----  or a JWK" hint="PKCS#8 PEM or JWK. Kept in this tab only." />
      <button type="button" class="btn btn-ghost btn-sm justify-self-start" onclick={newPair} disabled={busy}>
        <span class="text-[16px] flex">{@html iRefresh}</span>{busy ? 'Generating…' : 'Generate key pair'}
      </button>
    {/if}
  </div>

  <div class="grid gap-4 min-w-0">
    {#if out.token}
      <SecretCard label="Signed JWT ({alg})" value={out.token} sub="{out.token.length} characters" />
    {:else}
      <div class="card p-5 text-fg-2" role="status">{out.error || 'Signing…'}</div>
    {/if}
    {#if !isHmac(alg) && publicKey && privateKey === generated}
      <div class="card p-4 min-w-0">
        <div class="flex items-center justify-between gap-3">
          <h2 class="text-[13px] font-medium text-fg-2">Public key (to verify the token)</h2>
          <CopyButton text={publicKey} iconOnly label="Copy public key" />
        </div>
        <pre class="mt-2 font-mono text-[12px] whitespace-pre-wrap break-all">{publicKey}</pre>
      </div>
    {/if}
    <p class="text-[13px] text-fg-3">Header: <code class="break-all">{headerJson(alg)}</code>. Signed with Web Crypto in this tab; nothing is sent anywhere.</p>
  </div>
</div>
