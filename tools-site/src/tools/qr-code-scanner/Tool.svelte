<script lang="ts">
  import { onMount, tick } from 'svelte';
  import CopyButton from '../../components/CopyButton.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { iCamera, iStop, iUpload, iX } from '../../lib/icons';
  import { classify, type Parsed } from './logic';
  import { wifiPayload, vcardPayload } from '../qr-code-generator/logic';

  let { slug }: { slug: string } = $props();

  type Src = HTMLVideoElement | ImageBitmap | HTMLCanvasElement;
  type Decode = (src: Src) => Promise<string | null>;
  interface DetectorCtor {
    new (o: { formats: string[] }): { detect(src: Src): Promise<{ rawValue: string }[]> };
    getSupportedFormats(): Promise<string[]>;
  }

  let result = $state<{ text: string; parsed: Parsed; from: string } | null>(null);
  let status = $state('');
  let busy = $state(false);
  let confirmOpen = $state(false);
  let sample = $state('');
  // No settings to keep; the shell's Reset clears the result.
  toolState(slug, {}, () => { result = null; sample = ''; status = ''; stopCamera(); });

  // Native BarcodeDetector when it supports QR; jsQR (loaded on first use) on canvas pixels otherwise,
  // when the native one fails or hangs, and as a second try for still images it found nothing in.
  let native: Promise<Decode | null> | null = null;
  function getNative(): Promise<Decode | null> {
    native ??= (async () => {
      const BD = (window as unknown as { BarcodeDetector?: DetectorCtor }).BarcodeDetector;
      try {
        if (!BD || !(await BD.getSupportedFormats()).includes('qr_code')) return null;
        const d = new BD({ formats: ['qr_code'] });
        return async (src: Src) => (await d.detect(src))[0]?.rawValue ?? null;
      } catch {
        return null;
      }
    })();
    return native;
  }

  let jsqr: Promise<Decode> | null = null;
  function getJsqr(): Promise<Decode> {
    jsqr ??= import('./jsqr').then(({ default: jsQR }) => {
      const c = document.createElement('canvas');
      const ctx = c.getContext('2d', { willReadFrequently: true })!;
      return async (src: Src) => {
        const w = src instanceof HTMLVideoElement ? src.videoWidth : src.width;
        const h = src instanceof HTMLVideoElement ? src.videoHeight : src.height;
        if (!w || !h) return null;
        const k = Math.min(1, 1600 / Math.max(w, h)); // big photos: scale down so decoding stays fast
        c.width = Math.round(w * k);
        c.height = Math.round(h * k);
        ctx.drawImage(src, 0, 0, c.width, c.height);
        const img = ctx.getImageData(0, 0, c.width, c.height);
        return jsQR(img.data, img.width, img.height, { inversionAttempts: 'attemptBoth' })?.data ?? null;
      };
    });
    jsqr.catch(() => (jsqr = null));
    return jsqr;
  }

  /** `still`: a single image, worth a second try with jsQR. Camera frames take the fast path only. */
  async function decode(src: Src, still: boolean): Promise<string | null> {
    const n = await getNative();
    if (n) {
      try {
        const r = await Promise.race([n(src), new Promise<never>((_, no) => setTimeout(() => no(new Error('timeout')), 2000))]);
        if (r || !still) return r;
      } catch {
        native = Promise.resolve(null); // broken or hanging here: use jsQR from now on
      }
    }
    return (await getJsqr())(src);
  }

  function show(text: string, from: string) {
    result = { text, parsed: classify(text), from };
    confirmOpen = false;
    status = 'QR code found.';
  }

  async function decodeBlob(blob: Blob, from: string) {
    if (!blob.type.startsWith('image/')) { status = 'That file is not an image.'; return; }
    stopCamera();
    busy = true;
    status = 'Reading image…';
    try {
      const bmp = await createImageBitmap(blob);
      const text = await decode(bmp, true);
      bmp.close();
      if (text) show(text, from);
      else status = 'No QR code found in this image. Try a sharper, closer or better-lit picture.';
    } catch {
      status = 'Could not read this image. Try a PNG or JPEG.';
    } finally {
      busy = false;
    }
  }

  function onFile(e: Event) {
    const input = e.currentTarget as HTMLInputElement;
    const f = input.files?.[0];
    if (f) decodeBlob(f, 'image file');
    input.value = '';
  }

  let dragging = $state(false);
  function onDrop(e: DragEvent) {
    e.preventDefault();
    dragging = false;
    const f = [...(e.dataTransfer?.files ?? [])].find((x) => x.type.startsWith('image/'));
    if (f) decodeBlob(f, 'dropped image');
    else status = 'Drop an image file (PNG, JPEG, WebP…).';
  }

  // Samples: a known payload is encoded with uqr, drawn on a canvas and decoded like any image.
  const samples: Record<string, string> = {
    url: 'https://example.com/hello',
    wifi: wifiPayload({ ssid: 'HaloGuest', password: 'sunny-day-42', security: 'WPA', hidden: false }),
    vcard: vcardPayload({ first: 'Ana', last: 'Putri', org: 'Halo Tools', title: '', phone: '+62 812 3456 7890', email: 'ana@example.com', url: '', address: '', note: '' }),
    text: 'Decoded on your device. Nothing was uploaded.',
  };
  async function trySample(e: Event) {
    const key = (e.currentTarget as HTMLSelectElement).value;
    if (!samples[key]) return;
    stopCamera();
    busy = true;
    status = 'Decoding sample…';
    try {
      const { encode } = await import('uqr');
      const { data } = encode(samples[key], { ecc: 'M', border: 0 });
      const px = 6, m = 4, n = data.length + m * 2;
      const c = document.createElement('canvas');
      c.width = c.height = n * px;
      const ctx = c.getContext('2d')!;
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.fillStyle = '#000';
      data.forEach((row, y) => row.forEach((on, x) => { if (on) ctx.fillRect((x + m) * px, (y + m) * px, px, px); }));
      const text = await decode(c, true);
      if (text) show(text, 'sample image');
      else status = 'The sample could not be decoded.';
    } catch {
      status = 'The decoder failed to load. Reload the page.';
    } finally {
      busy = false;
    }
  }

  // Camera: started only by a click; every track is stopped when a code is found, on Stop,
  // on error, on pagehide and when the component is destroyed.
  let video: HTMLVideoElement;
  let stream: MediaStream | null = null;
  let gen = 0;
  let timer = 0;
  let camOn = $state(false);
  let cams = $state<{ id: string; label: string }[]>([]);
  let camId = $state('');

  function stopCamera() {
    gen++;
    clearTimeout(timer);
    stream?.getTracks().forEach((t) => t.stop());
    stream = null;
    if (video) video.srcObject = null;
    camOn = false;
  }

  async function startCamera() {
    stopCamera();
    const my = gen;
    status = 'Starting camera…';
    try {
      getNative().then((n) => n ?? getJsqr()).catch(() => {}); // warm up while the camera starts
      const st = await navigator.mediaDevices.getUserMedia({ audio: false, video: camId ? { deviceId: { exact: camId } } : { facingMode: 'environment' } });
      if (my !== gen) { st.getTracks().forEach((t) => t.stop()); return; }
      stream = st;
      camOn = true;
      await tick();
      video.srcObject = st;
      await video.play();
      const list = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'videoinput');
      cams = list.map((d, i) => ({ id: d.deviceId, label: d.label || `Camera ${i + 1}` }));
      camId = st.getVideoTracks()[0]?.getSettings().deviceId ?? camId;
      status = 'Point the camera at a QR code.';
      const loop = async () => {
        if (my !== gen) return;
        try {
          const text = await decode(video, false);
          if (text && my === gen) { stopCamera(); show(text, 'camera'); return; }
        } catch { /* a frame that is not ready yet */ }
        if (my === gen) timer = window.setTimeout(loop, 200);
      };
      loop();
    } catch (e) {
      if (my !== gen) return;
      stopCamera();
      const n = (e as DOMException)?.name;
      status = n === 'NotAllowedError' ? 'Camera access was blocked. Allow it in the browser’s site settings, or use an image instead.'
        : n === 'NotFoundError' || n === 'OverconstrainedError' ? 'No camera was found.'
        : n === 'NotReadableError' ? 'The camera is in use by another app.'
        : 'The camera could not be started.';
    }
  }

  function switchCamera(e: Event) {
    camId = (e.currentTarget as HTMLSelectElement).value;
    if (camOn) startCamera();
  }

  onMount(() => {
    const onPaste = (e: ClipboardEvent) => {
      const f = [...(e.clipboardData?.files ?? [])].find((x) => x.type.startsWith('image/'));
      if (f) { e.preventDefault(); decodeBlob(f, 'pasted image'); }
    };
    window.addEventListener('paste', onPaste);
    window.addEventListener('pagehide', stopCamera);
    return () => {
      window.removeEventListener('paste', onPaste);
      window.removeEventListener('pagehide', stopCamera);
      stopCamera();
    };
  });

  let canCamera = $state(true);
  onMount(() => { canCamera = !!navigator.mediaDevices?.getUserMedia; });
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,6fr)_minmax(0,6fr)] lg:items-start">
  <div class="grid gap-4 min-w-0">
    <div class="card p-5 grid gap-4">
      <div class="relative rounded-md overflow-hidden bg-subtle {camOn ? '' : 'hidden'}">
        <video bind:this={video} muted playsinline class="w-full max-h-96 object-cover" aria-label="Camera preview"></video>
        <div aria-hidden="true" class="pointer-events-none absolute inset-[18%] rounded-lg border-2 border-white/80"></div>
      </div>
      <div class="flex flex-wrap gap-2">
        {#if camOn}
          <button type="button" class="btn btn-primary" onclick={stopCamera}><span class="text-[16px] flex">{@html iStop}</span>Stop camera</button>
        {:else}
          <button type="button" class="btn btn-primary" onclick={startCamera} disabled={!canCamera}><span class="text-[16px] flex">{@html iCamera}</span>Scan with camera</button>
        {/if}
        <label class="btn btn-secondary cursor-pointer focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-primary">
          <input type="file" accept="image/*" class="sr-only" onchange={onFile} />
          <span class="text-[16px] flex">{@html iUpload}</span>Choose image
        </label>
      </div>
      {#if cams.length > 1}
        <div>
          <label class="label" for="qr-cam">Camera</label>
          <select id="qr-cam" class="input" value={camId} onchange={switchCamera}>
            {#each cams as c (c.id)}<option value={c.id}>{c.label}</option>{/each}
          </select>
        </div>
      {/if}
      <div role="region" aria-label="Drop an image here" class="rounded-md border-2 border-dashed p-6 text-center text-sm text-fg-2 transition-colors {dragging ? 'border-primary bg-tint' : 'border-line-strong'}"
        ondragover={(e) => { e.preventDefault(); dragging = true; }} ondragleave={() => (dragging = false)} ondrop={onDrop}>
        Drop an image here, or paste one with <kbd class="kbd">Ctrl</kbd> + <kbd class="kbd">V</kbd> (<kbd class="kbd">⌘</kbd> <kbd class="kbd">V</kbd> on Mac).
      </div>
      <p class="text-[13px] text-fg-2" aria-live="polite">{busy ? 'Working…' : status || 'Images and camera frames are decoded on this device. Nothing is uploaded.'}</p>
    </div>
    <div class="card p-5">
      <label class="label" for="qr-sample">Try a sample</label>
      <select id="qr-sample" class="input" bind:value={sample} onchange={trySample}>
        <option value="">Choose a sample code…</option>
        <option value="url">Link</option>
        <option value="wifi">Wi-Fi login</option>
        <option value="vcard">Contact card</option>
        <option value="text">Plain text</option>
      </select>
      <p class="hint">A sample QR image is drawn in this page and decoded the same way as your images.</p>
    </div>
  </div>

  <div class="grid gap-4 min-w-0">
    {#if result}
      <div class="card p-5 grid gap-4 bg-tint border-primary/20">
        <div class="flex items-start justify-between gap-3">
          <div>
            <p class="text-[13px] font-medium text-fg-2">Detected type</p>
            <p class="text-xl font-bold text-primary">{result.parsed.label}</p>
          </div>
          <button type="button" class="btn btn-ghost btn-sm w-9 px-0" aria-label="Clear result" title="Clear result" onclick={() => { result = null; sample = ''; status = ''; }}><span class="text-[15px] flex">{@html iX}</span></button>
        </div>
        {#if result.parsed.fields.length}
          <dl class="grid gap-2 text-sm">
            {#each result.parsed.fields as f, i (i)}
              <div class="grid grid-cols-[minmax(0,7rem)_minmax(0,1fr)] gap-3">
                <dt class="text-fg-2">{f.name}</dt><dd class="font-medium break-words whitespace-pre-wrap">{f.value}</dd>
              </div>
            {/each}
          </dl>
        {/if}
        <div>
          <p class="text-[13px] font-medium text-fg-2 mb-1">Decoded text</p>
          <pre class="rounded-md bg-surface border border-line p-3 text-sm font-mono whitespace-pre-wrap break-all max-h-64 overflow-auto">{result.text}</pre>
        </div>
        <div class="flex flex-wrap gap-2">
          <CopyButton text={result.text} label="Copy text" small />
          {#if result.parsed.href && !confirmOpen}
            <button type="button" class="btn btn-secondary btn-sm" onclick={() => (confirmOpen = true)}>Open link…</button>
          {/if}
        </div>
        {#if result.parsed.href && confirmOpen}
          <div class="rounded-md border border-line bg-surface p-3 grid gap-2 text-sm">
            <p>Check the address before you open it. QR codes can point anywhere.</p>
            <p class="font-mono break-all">{result.parsed.href}</p>
            <div class="flex flex-wrap gap-2">
              <a class="btn btn-primary btn-sm" href={result.parsed.href} target="_blank" rel="noreferrer noopener">Open in new tab</a>
              <button type="button" class="btn btn-ghost btn-sm" onclick={() => (confirmOpen = false)}>Cancel</button>
            </div>
          </div>
        {/if}
        <p class="text-[13px] text-fg-2">From {result.from}, decoded on this device.</p>
      </div>
    {:else}
      <div class="card p-5 text-sm text-fg-2">
        <p class="font-semibold text-fg mb-1">No code scanned yet</p>
        <p>Scan with the camera, choose or drop an image, or paste a screenshot. Links, Wi-Fi logins, contacts, email, phone and SMS codes are recognised.</p>
      </div>
    {/if}
  </div>
</div>
