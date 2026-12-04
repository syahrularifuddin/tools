<script lang="ts">
  import { onMount } from 'svelte';
  import TextField from '../../components/TextField.svelte';
  import Select from '../../components/Select.svelte';
  import NumberInput from '../../components/NumberInput.svelte';
  import CopyButton from '../../components/CopyButton.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum } from '../../lib/num';
  import { iRefresh } from '../../lib/icons';
  import { randomBytes } from '../secret-generator/logic';
  import { matrixPath } from '../qr-code-generator/logic';
  import { base32Decode, base32Encode, counterAt, hotp, otpauthUri, validatePeriod, type OtpAlgo } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, { issuer: 'Halo Tools', account: 'ana@example.com', algo: 'SHA-1', digits: '6', period: '30', at: '' }, () => newSecret());

  // The shared secret: plain component state, never in links or storage.
  let secret = $state('');
  const newSecret = () => { secret = base32Encode(randomBytes(20), false); };

  let nowMs = $state(0);
  type Encode = typeof import('uqr').encode;
  let encode = $state<Encode | null>(null);
  onMount(() => {
    newSecret();
    nowMs = Date.now();
    const t = setInterval(() => (nowMs = Date.now()), 250);
    import('uqr').then((m) => (encode = m.encode)).catch(() => {});
    return () => clearInterval(t);
  });

  const period = $derived(parseNum(s.period));
  const digits = $derived(Number(s.digits));
  const algo = $derived(s.algo as OtpAlgo);
  const key = $derived.by(() => { try { return { k: base32Decode(secret), error: '' }; } catch (e) { return { k: null, error: secret ? (e as Error).message : '' }; } });
  const error = $derived(key.error || validatePeriod(period) || '');
  const counter = $derived(nowMs && !error ? counterAt(nowMs / 1000, period) : -1);
  const left = $derived(nowMs && !error ? period - ((nowMs / 1000) % period) : 0);

  let codes = $state<{ now: string; next: string } | null>(null);
  $effect(() => {
    const k = key.k, c = counter, d = digits, a = algo;
    if (!k || c < 0) { codes = null; return; }
    Promise.all([hotp(k, c, d, a), hotp(k, c + 1, d, a)]).then(([now, next]) => { if (c === counter) codes = { now, next }; }, () => { codes = null; });
  });

  const atSec = $derived(s.at.trim() === '' ? NaN : parseNum(s.at));
  let atCode = $state('');
  $effect(() => {
    const k = key.k, t = atSec, d = digits, a = algo, p = period;
    if (!k || !Number.isFinite(t) || t < 0 || validatePeriod(p)) { atCode = ''; return; }
    hotp(k, counterAt(t, p), d, a).then((c) => (atCode = c), () => (atCode = ''));
  });

  const uri = $derived(key.k ? otpauthUri({ issuer: s.issuer.trim(), account: s.account.trim() || 'account', secret, algo, digits, period }) : '');
  const qr = $derived.by(() => { try { return encode && uri ? encode(uri, { ecc: 'M', border: 0 }).data : null; } catch { return null; } });
  const n = $derived(qr ? qr.length + 8 : 0);
  const group = (c: string) => (c.length === 8 ? `${c.slice(0, 4)} ${c.slice(4)}` : `${c.slice(0, 3)} ${c.slice(3)}`);
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <TextField label="Secret (Base32)" bind:value={secret} mono error={key.error} hint="Kept in this tab only; not saved or put in links." />
    <button type="button" class="btn btn-ghost btn-sm justify-self-start" onclick={newSecret}><span class="text-[16px] flex">{@html iRefresh}</span>New random secret</button>
    <div class="grid grid-cols-2 gap-3">
      <TextField label="Issuer" bind:value={s.issuer} />
      <TextField label="Account" bind:value={s.account} />
    </div>
    <div class="grid grid-cols-2 sm:grid-cols-3 gap-3">
      <Select label="Algorithm" bind:value={s.algo} options={[{ value: 'SHA-1', label: 'SHA-1' }, { value: 'SHA-256', label: 'SHA-256' }, { value: 'SHA-512', label: 'SHA-512' }]} />
      <Select label="Digits" bind:value={s.digits} options={['6', '7', '8']} />
      <NumberInput label="Period" bind:value={s.period} integer min={1} max={3600} suffix="s" />
    </div>
    <p class="text-[13px] text-fg-3">Most apps only support SHA-1, 6 digits and 30 seconds.</p>
  </div>

  <div class="grid gap-4 min-w-0">
    {#if error}
      <div class="card p-5 text-fg-2" role="status">{error}</div>
    {:else}
      <div class="rounded-lg border p-4 sm:p-5 min-w-0 bg-tint border-primary/20">
        <div class="flex items-start justify-between gap-3">
          <p class="text-[13px] font-medium text-fg-2">Current code</p>
          {#if codes}<CopyButton text={codes.now} iconOnly label="Copy current code" />{/if}
        </div>
        <output class="block mt-1 font-mono font-bold tabular text-primary text-[clamp(2rem,8vw,2.75rem)] leading-tight">{codes ? group(codes.now) : '…'}</output>
        <div class="mt-3 h-1.5 rounded-full bg-line overflow-hidden" aria-hidden="true"><div class="h-full bg-primary transition-[width] duration-200" style:width="{(left / period) * 100}%"></div></div>
        <p class="mt-1.5 text-[13px] text-fg-2">Next code {codes ? group(codes.next) : ''} in {Math.ceil(left)} s</p>
      </div>

      <div class="card p-5 grid gap-4 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-start">
        <div class="w-44 h-44 mx-auto rounded-md overflow-hidden bg-white grid place-items-center">
          {#if qr}
            <svg viewBox="0 0 {n} {n}" class="w-full h-full" shape-rendering="crispEdges" role="img" aria-label="QR code to add this account to an authenticator app">
              <rect width={n} height={n} fill="#ffffff" />
              <path fill="#000000" d={matrixPath(qr, 4)} />
            </svg>
          {/if}
        </div>
        <div class="grid gap-2 min-w-0">
          <p class="text-sm">Scan with an authenticator app, or copy the key URI.</p>
          <code class="text-[12px] break-all text-fg-2">{uri}</code>
          <CopyButton text={uri} label="Copy URI" small />
        </div>
      </div>
    {/if}

    <div class="card p-5 grid gap-3">
      <TextField label="Unix time" bind:value={s.at} inputmode="numeric" placeholder="e.g. 1767225600" hint="Code at a given moment, for checking clock drift or test vectors." />
      {#if atCode}<p class="text-sm" aria-live="polite">Code at that time: <strong class="font-mono text-base">{atCode}</strong></p>{/if}
    </div>
  </div>
</div>
