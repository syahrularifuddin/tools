<script lang="ts">
  import { onMount } from 'svelte';
  import TextField from '../../components/TextField.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import CopyButton from '../../components/CopyButton.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { CLAIMS, TIME_CLAIMS, decodeJwt, importJwsKey, isAlg, isHmac, lifetime, verifyJwt, type Decoded } from './logic';

  // verify=false is the jwt-inspect preset: decode only.
  let { slug, verify = true }: { slug: string; verify?: boolean } = $props();

  const DEMO = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ1c2VyLTQyIiwibmFtZSI6IkFuYSBQdXRyaSIsInJvbGUiOiJlZGl0b3IiLCJpYXQiOjE3NjcyMjU2MDAsImV4cCI6MTg5MzQ1NjAwMH0.lrSutH3ntCVECA4W8VaHGcGar3bcec-NhJgxRA5FxH4';
  const DEMO_SECRET = 'halo-demo-secret';
  // Tokens and keys are credentials: plain component state, never in links or "Remember my inputs".
  let token = $state(DEMO);
  let secret = $state(DEMO_SECRET);
  let publicKey = $state('');
  const s = toolState(slug, { base64: false }, () => { token = DEMO; secret = DEMO_SECRET; publicKey = ''; });

  let now = $state(Date.now() / 1000);
  onMount(() => { const t = setInterval(() => (now = Date.now() / 1000), 1000); return () => clearInterval(t); });

  const decoded = $derived.by((): { d: Decoded; error: '' } | { d: null; error: string } => {
    try { return { d: decodeJwt(token), error: '' }; } catch (e) { return { d: null, error: (e as Error).message }; }
  });
  const d = $derived(decoded.d);
  const alg = $derived(d ? d.header.alg : undefined);
  const payload = $derived(d && d.payload && typeof d.payload === 'object' && !Array.isArray(d.payload) ? (d.payload as Record<string, unknown>) : null);
  const life = $derived(d ? lifetime(d.payload, now) : null);

  let check = $state<{ ok: boolean | null; msg: string }>({ ok: null, msg: '' });
  let seq = 0;
  $effect(() => {
    const n = ++seq;
    const dd = d, a = alg, keyText = typeof a === 'string' && a.startsWith('HS') ? secret : publicKey, b64 = s.base64;
    if (!verify || !dd) return;
    if (a === 'none') { check = { ok: false, msg: 'Unsigned token (alg "none"): anyone could have written it.' }; return; }
    if (!isAlg(a)) { check = { ok: null, msg: `Algorithm "${String(a)}" is not supported for checking here.` }; return; }
    if (!keyText.trim()) { check = { ok: null, msg: isHmac(a) ? 'Enter the secret to check the signature.' : 'Paste the public key to check the signature.' }; return; }
    importJwsKey(a, keyText, 'verify', b64)
      .then((k) => verifyJwt(dd, k, a))
      .then((ok) => { if (n === seq) check = { ok, msg: ok ? 'Signature verified' : 'Invalid signature: the token was changed or the key is wrong.' }; })
      .catch((e: Error) => { if (n === seq) check = { ok: null, msg: e.message }; });
  });

  const dateFmt = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'medium' });
  const rel = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' });
  function ago(t: number): string {
    const diff = t - now, a = Math.abs(diff);
    const [n, u]: [number, Intl.RelativeTimeFormatUnit] = a < 60 ? [diff, 'second'] : a < 3600 ? [diff / 60, 'minute'] : a < 86400 ? [diff / 3600, 'hour'] : a < 86400 * 365 ? [diff / 86400, 'day'] : [diff / (86400 * 365.25), 'year'];
    return rel.format(Math.round(n), u);
  }
  const when = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && Math.abs(v) < 1e13 ? `${dateFmt.format(v * 1000)} (${ago(v)})` : '');
  const show = (v: unknown) => (typeof v === 'string' ? v : JSON.stringify(v));
  const pretty = (v: unknown) => (typeof v === 'string' ? v : JSON.stringify(v, null, 2));
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="grid gap-4 min-w-0">
    <div class="card p-5 grid gap-4">
      <TextField label="JWT" bind:value={token} rows={7} mono error={decoded.error} hint="The token stays in this tab. It is not saved or put in links." />
    </div>
    {#if verify && d}
      <div class="card p-5 grid gap-3">
        <h2 class="font-semibold text-sm">Check the signature</h2>
        {#if typeof alg === 'string' && alg.startsWith('HS')}
          <TextField label="Secret" bind:value={secret} mono />
          <Toggle label="Secret is Base64-encoded" bind:checked={s.base64} />
        {:else if alg !== 'none'}
          <TextField label="Public key" bind:value={publicKey} rows={5} mono placeholder="-----BEGIN PUBLIC KEY-----  or a JWK" />
        {/if}
        {#if check.msg}
          <p role="status" class="text-sm font-medium {check.ok === true ? 'text-success' : check.ok === false ? 'text-danger' : 'text-fg-2'}">{check.msg}</p>
        {/if}
      </div>
    {/if}
  </div>

  <div class="grid gap-4 min-w-0">
    {#if d}
      {#if life}
        <div role="status" class="rounded-lg border p-4 text-sm font-medium
          {life.state === 'expired' || life.state === 'early' ? 'border-danger bg-danger-soft text-danger' : life.state === 'valid' ? 'border-success bg-success-soft text-success' : 'border-line bg-subtle text-fg-2'}">
          {#if life.state === 'expired'}Expired {ago(life.at!)}{:else if life.state === 'early'}Not valid yet: starts {ago(life.at!)}{:else if life.state === 'valid'}Valid: expires {ago(life.at!)}{:else}No expiry time (exp) in this token{/if}
        </div>
      {/if}
      {#each [['Header', d.header], ['Payload', d.payload]] as [name, value] (name)}
        <div class="card p-4 min-w-0">
          <div class="flex items-center justify-between gap-3">
            <h2 class="text-[13px] font-medium text-fg-2">{name}{name === 'Header' && typeof alg === 'string' ? ` · ${alg}` : ''}</h2>
            <CopyButton text={pretty(value)} iconOnly label="Copy {name}" />
          </div>
          <pre class="mt-2 font-mono text-[13px] whitespace-pre-wrap break-all">{pretty(value)}</pre>
        </div>
      {/each}
      {#if payload}
        <!-- svelte-ignore a11y_no_noninteractive_tabindex (keyboard users must be able to scroll it) -->
        <div class="card overflow-x-auto" tabindex="0" role="region" aria-label="Claims">
          <table class="w-full text-sm">
            <caption class="text-left px-4 py-3 text-[13px] font-medium text-fg-2">Claims</caption>
            <thead><tr class="bg-subtle text-left"><th scope="col" class="px-4 py-2 font-medium">Claim</th><th scope="col" class="px-4 py-2 font-medium">Value</th></tr></thead>
            <tbody>
              {#each Object.entries(payload) as [k, v] (k)}
                <tr class="border-t border-line align-top">
                  <th scope="row" class="px-4 py-2 text-left font-normal"><code class="font-mono">{k}</code>{#if CLAIMS[k]}<span class="block text-[13px] text-fg-3">{CLAIMS[k]}</span>{/if}</th>
                  <td class="px-4 py-2 break-all"><span class="font-mono">{show(v)}</span>{#if TIME_CLAIMS.includes(k) && when(v)}<span class="block text-[13px] text-fg-2">{when(v)}</span>{/if}</td>
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
      {/if}
      <p class="text-[13px] text-fg-3">Signature: {d.signature.length} bytes. Decoding does not prove anything; only a verified signature does.</p>
    {:else}
      <div class="card p-5 text-fg-2" role="status">{decoded.error}</div>
    {/if}
  </div>
</div>
