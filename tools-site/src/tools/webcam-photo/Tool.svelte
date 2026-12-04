<script lang="ts">
  import { onMount, tick } from 'svelte';
  import Segmented from '../../components/Segmented.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { iCamera, iStop } from '../../lib/icons';
  import type ShotsType from './Shots.svelte';
  import { captureSize, countdownLeft, photoName } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, { mirror: true, countdown: '0', format: 'png' });

  type Shot = { id: number; blob: Blob; name: string; w: number; h: number };
  let shots = $state.raw<Shot[]>([]);
  // The gallery (and the canvas/ZIP helpers) load with the first photo, keeping the first page load small.
  let Shots = $state.raw<typeof ShotsType | null>(null);
  let nextId = 1;
  let status = $state('');
  let camOn = $state(false);
  let starting = $state(false);
  let left = $state(0);
  let supported = $state(true);
  onMount(() => { supported = !!navigator.mediaDevices?.getUserMedia; });

  let video = $state<HTMLVideoElement>();
  let stream: MediaStream | null = null;
  let gen = 0;
  let timer = 0;

  function stopCamera() {
    gen++;
    clearInterval(timer);
    left = 0;
    stream?.getTracks().forEach((t) => t.stop());
    stream = null;
    if (video) video.srcObject = null;
    camOn = false;
    starting = false;
  }

  async function startCamera() {
    stopCamera();
    const my = gen;
    starting = true;
    status = 'Starting camera…';
    try {
      const st = await navigator.mediaDevices.getUserMedia({ audio: false, video: { width: { ideal: 1920 }, height: { ideal: 1080 }, facingMode: 'user' } });
      if (my !== gen) { st.getTracks().forEach((t) => t.stop()); return; }
      stream = st;
      camOn = true;
      starting = false;
      await tick();
      if (video) { video.srcObject = st; await video.play(); }
      status = 'Camera on. Take a photo when you are ready.';
      import('../../lib/files').catch(() => {}); import('./Shots.svelte').catch(() => {}); // warm up for the first photo
    } catch (e) {
      if (my !== gen) return;
      stopCamera();
      const n = (e as DOMException)?.name;
      status = n === 'NotAllowedError' || n === 'SecurityError' ? 'Camera access was blocked. Allow it when the browser asks, or in the site settings, then try again.'
        : n === 'NotFoundError' || n === 'OverconstrainedError' ? 'No camera was found.'
        : n === 'NotReadableError' ? 'The camera is in use by another app.'
        : 'The camera could not be started.';
    }
  }

  async function capture() {
    const size = video && captureSize(video.videoWidth, video.videoHeight);
    if (!video || !size) { status = 'The camera is not ready yet.'; return; }
    const [{ canvasToBlob, makeCanvas }, gallery] = await Promise.all([import('../../lib/files'), Shots ?? import('./Shots.svelte').then((m) => m.default)]);
    Shots = gallery;
    if (!video || !camOn) return;
    const { canvas, ctx } = makeCanvas(size.w, size.h);
    if (s.mirror) { ctx.translate(size.w, 0); ctx.scale(-1, 1); }
    ctx.drawImage(video, 0, 0, size.w, size.h);
    const ext = s.format === 'jpeg' ? 'jpg' : 'png';
    try {
      const blob = await canvasToBlob(canvas, s.format === 'jpeg' ? 'image/jpeg' : 'image/png', 0.92);
      const now = new Date();
      const base = photoName(now, ext);
      const same = shots.filter((x) => x.name.startsWith(base.slice(0, -4))).length;
      const shot = { id: nextId++, blob, name: photoName(now, ext, same + 1), w: size.w, h: size.h };
      shots = [shot, ...shots];
      status = `Saved ${shot.name} in this tab.`;
    } catch (e) {
      status = e instanceof Error ? e.message : 'The photo could not be saved.';
    } finally { canvas.width = 0; }
  }

  function takePhoto() {
    const secs = Number(s.countdown);
    if (!secs) { capture(); return; }
    const t0 = performance.now(), my = gen;
    left = secs;
    clearInterval(timer);
    timer = window.setInterval(() => {
      if (my !== gen) { clearInterval(timer); return; }
      left = countdownLeft(t0, performance.now(), secs);
      if (!left) { clearInterval(timer); capture(); }
    }, 100);
  }

  onMount(() => {
    window.addEventListener('pagehide', stopCamera);
    return () => { window.removeEventListener('pagehide', stopCamera); stopCamera(); };
  });
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-start">
  <div class="card p-5 grid gap-4 min-w-0">
    {#if !supported}
      <p class="text-sm text-danger" role="status">This browser does not give web pages access to a camera. Use a current browser over a secure (https) connection.</p>
    {/if}
    <div class="relative rounded-md overflow-hidden bg-black {camOn ? '' : 'hidden'}">
      <video bind:this={video} muted playsinline aria-label="Camera preview" class="w-full max-h-[480px] object-contain {s.mirror ? '-scale-x-100' : ''}"></video>
      {#if left}
        <div class="absolute inset-0 grid place-items-center pointer-events-none" aria-live="assertive">
          <span class="text-7xl font-bold text-white drop-shadow-lg tabular">{left}</span>
        </div>
      {/if}
    </div>
    {#if !camOn}
      <div class="rounded-md bg-subtle grid place-items-center min-h-48 p-6 text-center text-sm text-fg-2">
        <p>{starting ? 'Waiting for the camera…' : 'The live picture appears here after you start the camera.'}</p>
      </div>
    {/if}
    <div class="flex flex-wrap gap-2">
      {#if camOn}
        <button type="button" class="btn btn-primary" onclick={takePhoto} disabled={left > 0}><span class="text-[16px] flex" aria-hidden="true">{@html iCamera}</span>{left ? `Taking photo in ${left}…` : 'Take photo'}</button>
        <button type="button" class="btn btn-secondary" onclick={stopCamera}><span class="text-[16px] flex" aria-hidden="true">{@html iStop}</span>Stop camera</button>
      {:else}
        <button type="button" class="btn btn-primary" onclick={startCamera} disabled={!supported || starting}><span class="text-[16px] flex" aria-hidden="true">{@html iCamera}</span>Start camera</button>
      {/if}
    </div>
    <p class="text-[13px] text-fg-2" aria-live="polite">{status || 'Your browser asks for the camera after you press Start camera.'}</p>
    <p class="hint">Photos are taken in this tab only. Nothing is uploaded; they stay in memory until you download them.</p>
  </div>

  <div class="grid gap-4 min-w-0">
    <div class="card p-5 grid gap-4">
      <Toggle label="Mirror" bind:checked={s.mirror} hint="Flip left and right, like a selfie camera. Applies to the preview and the photo." />
      <Segmented label="Countdown" bind:value={s.countdown} options={[{ value: '0', label: 'Off' }, { value: '3', label: '3 s' }, { value: '5', label: '5 s' }, { value: '10', label: '10 s' }]} />
      <Segmented label="Format" bind:value={s.format} options={[{ value: 'png', label: 'PNG' }, { value: 'jpeg', label: 'JPEG' }]} />
    </div>

    {#if Shots && shots.length}
      <Shots {shots} onremove={(id) => (shots = shots.filter((x) => x.id !== id))} />
    {:else}
      <div class="card p-5 text-sm text-fg-2">
        <p class="font-semibold text-fg mb-1">No photos yet</p>
        <p>Start the camera, choose a countdown if you want time to pose, and take as many photos as you like. Download them one by one or all at once as a ZIP.</p>
      </div>
    {/if}
  </div>
</div>
