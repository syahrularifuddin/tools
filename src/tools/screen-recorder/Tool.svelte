<script lang="ts">
  import { onMount, tick } from 'svelte';
  import Segmented from '../../components/Segmented.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { iStop } from '../../lib/icons';
  import type TakesType from './Takes.svelte';
  import { MAX_MS, extFor, fmtClock, levelFromSamples, pickMime, recordingName, type Source } from './logic';

  let { slug, source = 'screen' }: { slug: string; source?: Source } = $props();
  // svelte-ignore state_referenced_locally
  const src = source;
  const s = toolState(slug, { mic: src !== 'screen', format: 'webm' });

  const what = { screen: 'screen sharing', camera: 'the camera', mic: 'the microphone' }[src];
  let supported = $state(true);
  let unsupportedMsg = $state('');
  onMount(() => {
    const md = navigator.mediaDevices;
    if (!('MediaRecorder' in window)) unsupportedMsg = 'This browser cannot record media (MediaRecorder is missing). Try a current Chrome, Edge, Firefox or Safari.';
    else if (src === 'screen' && !md?.getDisplayMedia) unsupportedMsg = 'Screen recording is not available in this browser. Most phones and tablets cannot share their screen with a web page; use a desktop browser.';
    else if (src !== 'screen' && !md?.getUserMedia) unsupportedMsg = `This browser does not give web pages access to ${what}. Use a current browser over a secure (https) connection.`;
    supported = !unsupportedMsg;
  });

  type Take = { id: number; blob: Blob; name: string; ms: number };
  let takes = $state.raw<Take[]>([]);
  // The player/download list loads with the first recording, keeping the page's first load small.
  let Takes = $state.raw<typeof TakesType | null>(null);
  let nextId = 1;
  let status = $state('');
  let starting = $state(false);
  let recording = $state(false);
  let converting = $state(false);
  let elapsed = $state(0);
  let level = $state(0);

  let video = $state<HTMLVideoElement>();
  let streams: MediaStream[] = [];
  let ac: AudioContext | null = null;
  let rec: MediaRecorder | null = null;
  let timer = 0;
  let raf = 0;
  let gen = 0;

  // Stops every capture track and the audio graph; the recorder (if any) finishes its file.
  function release() {
    gen++;
    clearInterval(timer);
    cancelAnimationFrame(raf);
    if (rec && rec.state !== 'inactive') rec.stop();
    rec = null;
    for (const st of streams) st.getTracks().forEach((t) => t.stop());
    streams = [];
    ac?.close().catch(() => {});
    ac = null;
    if (video) video.srcObject = null;
    recording = false;
    starting = false;
    level = 0;
  }

  function failMessage(e: unknown): string {
    const n = (e as DOMException)?.name;
    if (n === 'NotAllowedError' || n === 'SecurityError') return `Access to ${what} was blocked. Allow it when the browser asks, or in the site settings, then try again.`;
    if (n === 'NotFoundError' || n === 'OverconstrainedError') return src === 'mic' ? 'No microphone was found.' : src === 'camera' ? 'No camera was found.' : 'Nothing was selected to share.';
    if (n === 'NotReadableError') return `${what[0].toUpperCase()}${what.slice(1)} is in use by another app.`;
    if (n === 'AbortError') return 'Recording was cancelled.';
    return 'Recording could not start in this browser.';
  }

  async function start() {
    release();
    const my = gen;
    starting = true;
    status = src === 'screen' ? 'Choose a screen, window or tab to record…' : `Starting ${what}…`;
    // Created inside the click so the browser lets it run.
    const wantAc = src === 'mic' || (src === 'screen' && s.mic);
    const ctx = wantAc ? new AudioContext() : null;
    const got: MediaStream[] = [];
    const drop = () => { for (const st of got) st.getTracks().forEach((t) => t.stop()); ctx?.close().catch(() => {}); };
    try {
      const md = navigator.mediaDevices;
      let videoTracks: MediaStreamTrack[] = [];
      let audioTracks: MediaStreamTrack[] = [];
      let note = '';
      if (src === 'screen') {
        const disp = await md.getDisplayMedia({ video: true, audio: true });
        got.push(disp);
        videoTracks = disp.getVideoTracks();
        audioTracks = disp.getAudioTracks();
        if (s.mic && my === gen) {
          try {
            const m = await md.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
            got.push(m);
            if (audioTracks.length && ctx) {
              const dest = ctx.createMediaStreamDestination();
              ctx.createMediaStreamSource(disp).connect(dest);
              ctx.createMediaStreamSource(m).connect(dest);
              audioTracks = dest.stream.getAudioTracks();
            } else audioTracks = m.getAudioTracks();
          } catch { note = ' The microphone was not available, so only the screen is recorded.'; }
        }
      } else {
        const st = await md.getUserMedia(src === 'camera'
          ? { video: { width: { ideal: 1280 }, height: { ideal: 720 } }, audio: s.mic }
          : { audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
        got.push(st);
        videoTracks = st.getVideoTracks();
        audioTracks = st.getAudioTracks();
      }
      if (my !== gen) { drop(); return; }
      streams = got;
      ac = ctx;

      if (videoTracks.length) {
        await tick();
        if (video) { video.srcObject = new MediaStream(videoTracks); video.play().catch(() => {}); }
        videoTracks[0].addEventListener('ended', stop); // "Stop sharing" in the browser's own bar
      }
      if (src === 'mic' && ac) {
        const an = ac.createAnalyser();
        an.fftSize = 2048;
        ac.createMediaStreamSource(streams[0]).connect(an);
        const buf = new Float32Array(an.fftSize);
        const loop = () => { an.getFloatTimeDomainData(buf); level = levelFromSamples(buf); raf = requestAnimationFrame(loop); };
        loop();
      }

      const mime = pickMime(src, (t) => MediaRecorder.isTypeSupported(t));
      const r = new MediaRecorder(new MediaStream([...videoTracks, ...audioTracks]), mime ? { mimeType: mime } : undefined);
      const chunks: Blob[] = [];
      const t0 = performance.now();
      r.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
      r.onstop = () => finish(new Blob(chunks, { type: r.mimeType || mime }), performance.now() - t0);
      r.start(1000);
      rec = r;
      recording = true;
      starting = false;
      elapsed = 0;
      status = `Recording.${note}`;
      timer = window.setInterval(() => {
        elapsed = performance.now() - t0;
        if (elapsed >= MAX_MS) { stop(); status = 'Stopped automatically after 60 minutes.'; }
      }, 250);
    } catch (e) {
      if (my !== gen) { drop(); return; }
      streams = got;
      ac = ctx;
      release();
      status = failMessage(e);
    }
  }

  function stop() {
    if (!recording && !starting) return;
    release();
  }

  async function finish(blob: Blob, ms: number) {
    if (!blob.size) { status = 'Nothing was recorded.'; return; }
    let out = blob;
    let ext = extFor(blob.type, src);
    if (src === 'mic' && s.format === 'wav') {
      converting = true;
      status = 'Converting to WAV…';
      try {
        const [{ encodeWav }, decoded] = await Promise.all([
          import('../audio-editor/logic'),
          new OfflineAudioContext(1, 1, 48000).decodeAudioData(await blob.arrayBuffer()),
        ]);
        const channels = Array.from({ length: decoded.numberOfChannels }, (_, c) => decoded.getChannelData(c));
        out = new Blob([encodeWav({ rate: decoded.sampleRate, channels })], { type: 'audio/wav' });
        ext = 'wav';
      } catch {
        status = 'WAV conversion failed in this browser, so the recording is kept as WebM.';
      } finally { converting = false; }
    }
    Takes ??= (await import('./Takes.svelte')).default;
    const take = { id: nextId++, blob: out, name: recordingName(src, new Date(), ext), ms };
    takes = [take, ...takes];
    if (!status.startsWith('WAV')) status = `Saved ${take.name} in this tab.`;
  }

  onMount(() => {
    window.addEventListener('pagehide', stop);
    return () => { window.removeEventListener('pagehide', stop); release(); };
  });

</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    {#if !supported}
      <p class="text-sm text-danger" role="status">{unsupportedMsg}</p>
    {/if}
    {#if src === 'screen'}
      <Toggle label="Include microphone" bind:checked={s.mic} hint="Your voice is mixed with any tab or system sound you choose to share." />
    {:else if src === 'camera'}
      <Toggle label="Record sound" bind:checked={s.mic} hint="Uses the microphone together with the camera." />
    {:else}
      <Segmented label="Save as" bind:value={s.format} options={[{ value: 'webm', label: 'WebM (Opus, small)' }, { value: 'wav', label: 'WAV (uncompressed)' }]} />
    {/if}

    <div class="flex flex-wrap items-center gap-3">
      {#if recording || starting}
        <button type="button" class="btn btn-primary" onclick={stop}><span class="text-[16px] flex" aria-hidden="true">{@html iStop}</span>Stop recording</button>
      {:else}
        <button type="button" class="btn btn-primary" onclick={start} disabled={!supported || converting}>
          <span aria-hidden="true" class="h-3 w-3 rounded-full bg-danger ring-2 ring-white/80"></span>Start recording
        </button>
      {/if}
      {#if recording}
        <span class="inline-flex items-center gap-2 text-sm font-semibold tabular" role="timer" aria-label="Recording time">
          <span aria-hidden="true" class="h-2.5 w-2.5 rounded-full bg-danger motion-safe:animate-pulse"></span>REC {fmtClock(elapsed)}
        </span>
      {/if}
    </div>

    {#if src === 'mic' && recording}
      <div>
        <p class="label" id="lvl-label">Input level</p>
        <div role="meter" aria-labelledby="lvl-label" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(level * 100)} class="h-3 rounded-full bg-subtle border border-line overflow-hidden">
          <div class="h-full rounded-full transition-[width] duration-75 {level > 0.92 ? 'bg-danger' : level > 0.75 ? 'bg-warn' : 'bg-success'}" style:width="{Math.round(level * 100)}%"></div>
        </div>
      </div>
    {/if}

    <p class="text-[13px] text-fg-2" aria-live="polite">{status || (src === 'screen' ? 'Your browser asks what to share after you press Start. Pick a tab to include its sound.' : `Your browser asks for ${what} after you press Start.`)}</p>
    <p class="hint">Recorded in this tab only. Nothing is uploaded. The recording stays in memory until you download it, and is gone when you close the page.</p>
  </div>

  <div class="grid gap-4 min-w-0">
    {#if src !== 'mic'}
      <div class="rounded-lg overflow-hidden bg-subtle {recording || starting ? '' : 'hidden'}">
        <video bind:this={video} muted playsinline aria-label="Live preview" class="w-full max-h-96 object-contain bg-black"></video>
      </div>
    {/if}
    {#if Takes && takes.length}
      <Takes {takes} audio={src === 'mic'} ondiscard={(id) => (takes = takes.filter((x) => x.id !== id))} />
    {:else}
      {#if !recording && !starting}
        <div class="card p-5 text-sm text-fg-2">
          <p class="font-semibold text-fg mb-1">No recording yet</p>
          <p>{src === 'screen' ? 'Record a screen, a window or a single browser tab, with its sound and optionally your microphone. Saved as WebM (or MP4 where the browser records it).' : src === 'camera' ? 'Record video from your webcam, with or without sound, and download it as WebM (or MP4 where the browser records it).' : 'Record your voice with a live level meter, then download it as compact WebM/Opus or uncompressed WAV.'}</p>
        </div>
      {/if}
    {/if}
  </div>
</div>
