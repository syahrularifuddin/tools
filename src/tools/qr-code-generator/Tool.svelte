<script lang="ts">
  import { onMount } from 'svelte';
  import TextField from '../../components/TextField.svelte';
  import Select from '../../components/Select.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import Tabs from '../../components/Tabs.svelte';
  import CopyButton from '../../components/CopyButton.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { iDownload } from '../../lib/icons';
  import { wifiPayload, vcardPayload, emailPayload, phonePayload, smsPayload, normalizeUrl, toSvg, matrixPath, contrast, type Mode } from './logic';

  // `mode` set = preset page (wifi-qr-code, vcard-qr-code) locked to one form.
  let { slug, mode: fixed = '' }: { slug: string; mode?: string } = $props();

  const s = toolState(slug, {
    mode: fixed || 'url',
    text: 'Hello from Halo Tools', url: 'https://example.com',
    ssid: 'My Wi-Fi', security: 'WPA', hidden: false,
    first: 'Ana', last: 'Putri', org: '', title: '', phone: '', email: '', web: '', address: '', note: '',
    mailTo: '', subject: '', body: '', tel: '', sms: '',
    ecc: 'M', fg: '#000000', bg: '#ffffff', size: '1024', margin: '4',
  }, () => { wifiPass = ''; });
  // The Wi-Fi password lives only in this tab: never in links or storage.
  let wifiPass = $state('');
  const mode = $derived((fixed || s.mode) as Mode);

  type Encode = typeof import('uqr').encode;
  let encode = $state<Encode | null>(null);
  let loadError = $state('');
  onMount(() => {
    import('uqr').then((m) => (encode = m.encode)).catch(() => (loadError = 'The QR encoder failed to load. Reload the page.'));
  });

  const payload = $derived.by(() => {
    switch (mode) {
      case 'text': return s.text;
      case 'url': return normalizeUrl(s.url);
      case 'wifi': return s.ssid.trim() ? wifiPayload({ ssid: s.ssid, password: wifiPass, security: s.security as 'WPA', hidden: s.hidden }) : '';
      case 'vcard': return [s.first, s.last, s.org].some((x) => x.trim()) ? vcardPayload({ first: s.first, last: s.last, org: s.org, title: s.title, phone: s.phone, email: s.email, url: s.web, address: s.address, note: s.note }) : '';
      case 'email': return s.mailTo.trim() ? emailPayload(s.mailTo, s.subject, s.body) : '';
      case 'phone': return s.tel.trim() ? phonePayload(s.tel) : '';
      case 'sms': return s.tel.trim() ? smsPayload(s.tel, s.sms) : '';
    }
  });

  const margin = $derived(Math.max(0, Math.min(16, Math.round(Number(s.margin)) || 0)));
  const qr = $derived.by(() => {
    if (!encode || !payload) return { data: null as boolean[][] | null, error: '' };
    try {
      const r = encode(payload, { ecc: s.ecc as 'L', border: 0 });
      return { data: r.data, error: '', version: r.version };
    } catch {
      return { data: null, error: 'Too much data for a QR code. Shorten the content or lower the error correction.' };
    }
  });
  const ratio = $derived(contrast(s.fg, s.bg));
  const n = $derived(qr.data ? qr.data.length + margin * 2 : 0);

  // Download code loads on click.
  const dl = () => import('../../lib/download');
  // Colours can come from a shared link: only #rrggbb reaches the SVG file.
  const hex = (v: string, d: string) => (/^#[0-9a-f]{6}$/i.test(v) ? v : d);
  function svgFile() { return qr.data ? toSvg(qr.data, { margin, fg: hex(s.fg, '#000000'), bg: hex(s.bg, '#ffffff') }) : ''; }
  function downloadSvg() { if (qr.data) { const svg = svgFile(); void dl().then((m) => m.downloadText(svg, 'qr-code.svg', 'image/svg+xml')); } }
  function downloadPng() {
    if (!qr.data) return;
    const px = Math.max(128, Math.min(4096, Number(s.size) || 1024));
    const cell = px / n;
    const c = document.createElement('canvas');
    c.width = c.height = px;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = s.bg;
    ctx.fillRect(0, 0, px, px);
    ctx.fillStyle = s.fg;
    qr.data.forEach((row, y) => row.forEach((on, x) => {
      if (on) ctx.fillRect(Math.floor((x + margin) * cell), Math.floor((y + margin) * cell), Math.ceil(cell), Math.ceil(cell));
    }));
    c.toBlob((b) => b && void dl().then((m) => m.downloadBlob(b, 'qr-code.png')), 'image/png');
  }

  const modes = [
    { value: 'url', label: 'Link' }, { value: 'text', label: 'Text' }, { value: 'wifi', label: 'Wi-Fi' },
    { value: 'vcard', label: 'Contact' }, { value: 'email', label: 'Email' }, { value: 'phone', label: 'Phone' }, { value: 'sms', label: 'SMS' },
  ];
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-start">
  <div class="grid gap-5 min-w-0">
    {#if !fixed}<Tabs id="tabs" label="Content type" bind:value={s.mode} options={modes} />{/if}
    <div class="card p-5 grid gap-4" role={fixed ? undefined : 'tabpanel'} id={fixed ? undefined : 'tabs-panel'} aria-labelledby={fixed ? undefined : `tabs-${s.mode}`}>
      {#if mode === 'url'}
        <TextField label="Link" bind:value={s.url} type="url" inputmode="url" placeholder="https://example.com" hint="Bare domains get https:// added." />
      {:else if mode === 'text'}
        <TextField label="Text" bind:value={s.text} rows={4} />
      {:else if mode === 'wifi'}
        <TextField label="Network name (SSID)" bind:value={s.ssid} />
        <div class="grid gap-4 sm:grid-cols-2">
          <Select label="Security" bind:value={s.security} options={[{ value: 'WPA', label: 'WPA / WPA2 / WPA3' }, { value: 'WEP', label: 'WEP' }, { value: 'nopass', label: 'None (open)' }]} />
          {#if s.security !== 'nopass'}<TextField label="Password" bind:value={wifiPass} />{/if}
        </div>
        <Toggle label="Hidden network" bind:checked={s.hidden} />
      {:else if mode === 'vcard'}
        <div class="grid gap-4 sm:grid-cols-2">
          <TextField label="First name" bind:value={s.first} />
          <TextField label="Last name" bind:value={s.last} />
          <TextField label="Organisation" bind:value={s.org} />
          <TextField label="Job title" bind:value={s.title} />
          <TextField label="Phone" bind:value={s.phone} type="tel" inputmode="tel" />
          <TextField label="Email" bind:value={s.email} type="email" inputmode="email" />
          <TextField label="Website" bind:value={s.web} inputmode="url" />
          <TextField label="Address" bind:value={s.address} />
        </div>
        <TextField label="Note" bind:value={s.note} rows={2} />
      {:else if mode === 'email'}
        <TextField label="To" bind:value={s.mailTo} type="email" inputmode="email" placeholder="name@example.com" />
        <TextField label="Subject" bind:value={s.subject} />
        <TextField label="Message" bind:value={s.body} rows={3} />
      {:else if mode === 'phone'}
        <TextField label="Phone number" bind:value={s.tel} type="tel" inputmode="tel" placeholder="+62 812 3456 7890" />
      {:else if mode === 'sms'}
        <TextField label="Phone number" bind:value={s.tel} type="tel" inputmode="tel" />
        <TextField label="Message" bind:value={s.sms} rows={3} />
      {/if}
    </div>

    <details class="card group" open>
      <summary class="flex items-center justify-between px-5 min-h-12 font-semibold text-sm list-none [&::-webkit-details-marker]:hidden">Style and export</summary>
      <div class="px-5 pb-5 grid gap-4">
        <Segmented label="Error correction" bind:value={s.ecc} options={[{ value: 'L', label: 'L 7%' }, { value: 'M', label: 'M 15%' }, { value: 'Q', label: 'Q 25%' }, { value: 'H', label: 'H 30%' }]} />
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <label class="block"><span class="label">Foreground</span><input type="color" bind:value={s.fg} class="h-11 w-full rounded-sm border border-line-strong bg-surface p-1 cursor-pointer" /></label>
          <label class="block"><span class="label">Background</span><input type="color" bind:value={s.bg} class="h-11 w-full rounded-sm border border-line-strong bg-surface p-1 cursor-pointer" /></label>
          <Select label="PNG size" bind:value={s.size} options={['256', '512', '1024', '2048'].map((v) => ({ value: v, label: `${v} px` }))} />
          <Select label="Quiet zone" bind:value={s.margin} options={['0', '1', '2', '4', '6', '8'].map((v) => ({ value: v, label: `${v} modules` }))} />
        </div>
        {#if ratio < 3}<p class="hint-error" role="status">Low contrast between colours ({ratio.toFixed(1)}:1). Many scanners need a dark code on a light background.</p>{/if}
      </div>
    </details>
  </div>

  <div class="card p-5 grid gap-4 lg:sticky lg:top-20">
    <div class="aspect-square w-full max-w-80 mx-auto rounded-md overflow-hidden grid place-items-center bg-subtle" aria-live="polite">
      {#if qr.data}
        <svg viewBox="0 0 {n} {n}" class="w-full h-full" shape-rendering="crispEdges" role="img" aria-label="QR code for the content above">
          <rect width={n} height={n} fill={s.bg} />
          <path fill={s.fg} d={matrixPath(qr.data, margin)} />
        </svg>
      {:else}
        <p class="p-6 text-center text-sm text-fg-2">{loadError || qr.error || (payload ? 'Preparing…' : 'Fill in the form to make a code.')}</p>
      {/if}
    </div>
    {#if qr.data}<p class="text-center text-xs text-fg-3">Version {qr.version} · {qr.data.length}×{qr.data.length} modules · {new TextEncoder().encode(payload).length} bytes</p>{/if}
    <div class="grid grid-cols-2 gap-2">
      <button type="button" class="btn btn-primary" onclick={downloadPng} disabled={!qr.data}><span class="text-[16px] flex">{@html iDownload}</span>PNG</button>
      <button type="button" class="btn btn-ghost" onclick={downloadSvg} disabled={!qr.data}><span class="text-[16px] flex">{@html iDownload}</span>SVG</button>
    </div>
    <CopyButton text={payload} label="Copy encoded text" small />
  </div>
</div>
