<script lang="ts">
  import { onMount } from 'svelte';
  import CopyButton from '../../components/CopyButton.svelte';
  import { iCheck, iX } from '../../lib/icons';
  import { sections, toText, type Snapshot } from './logic';

  // Read-only: everything is read from this browser when the page opens and nothing is stored or sent.
  let snap = $state<Snapshot | null>(null);

  function features(): Record<string, boolean> {
    let webgl = false, webgl2 = false;
    try {
      const c = document.createElement('canvas');
      webgl2 = !!c.getContext('webgl2');
      webgl = webgl2 || !!c.getContext('webgl');
    } catch { /* no WebGL */ }
    const css = (q: string) => { try { return CSS.supports(q); } catch { return false; } };
    return {
      WebAssembly: typeof WebAssembly === 'object',
      'Web Crypto': !!globalThis.crypto?.subtle,
      'Web workers': typeof Worker !== 'undefined',
      'Service workers': 'serviceWorker' in navigator,
      WebGL: webgl,
      'WebGL 2': webgl2,
      WebGPU: 'gpu' in navigator,
      OffscreenCanvas: typeof OffscreenCanvas !== 'undefined',
      'Clipboard API': 'clipboard' in navigator,
      'Web Share': 'share' in navigator,
      'Screen Wake Lock': 'wakeLock' in navigator,
      Notifications: 'Notification' in window,
      Vibration: 'vibrate' in navigator,
      Gamepad: 'getGamepads' in navigator,
      'Web Bluetooth': 'bluetooth' in navigator,
      WebUSB: 'usb' in navigator,
      'Web MIDI': 'requestMIDIAccess' in navigator,
      'File System Access': 'showOpenFilePicker' in window,
      'Pointer events': 'PointerEvent' in window,
      IndexedDB: 'indexedDB' in window,
      'View transitions': 'startViewTransition' in document,
      Popover: 'popover' in HTMLElement.prototype,
      'CSS :has()': css('selector(:has(a))'),
      'CSS container queries': css('container-type: inline-size'),
      'CSS nesting': css('selector(&)'),
    };
  }

  function read(feats: Record<string, boolean>): Snapshot {
    const nav = navigator as Navigator & { deviceMemory?: number };
    const mq = (q: string) => matchMedia(q).matches;
    return {
      userAgent: nav.userAgent,
      languages: [...(nav.languages ?? [nav.language])],
      timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      tzOffsetMin: new Date().getTimezoneOffset(),
      screenW: screen.width, screenH: screen.height, availW: screen.availWidth, availH: screen.availHeight,
      dpr: window.devicePixelRatio || 1, viewportW: window.innerWidth, viewportH: window.innerHeight,
      colorDepth: screen.colorDepth, orientation: screen.orientation?.type ?? '',
      touchPoints: nav.maxTouchPoints ?? 0,
      pointer: mq('(pointer: coarse)') ? 'coarse' : mq('(pointer: fine)') ? 'fine' : 'none',
      hover: mq('(hover: hover)'),
      dark: mq('(prefers-color-scheme: dark)'), reducedMotion: mq('(prefers-reduced-motion: reduce)'), moreContrast: mq('(prefers-contrast: more)'),
      cores: nav.hardwareConcurrency || null, memoryGB: nav.deviceMemory ?? null,
      cookies: nav.cookieEnabled, online: nav.onLine, features: feats,
    };
  }

  onMount(() => {
    const feats = features();
    const update = () => (snap = read(feats));
    update();
    window.addEventListener('resize', update);
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
    };
  });

  const secs = $derived(snap ? sections(snap) : []);
  const text = $derived(snap ? toText(snap) : '');
</script>

{#if !snap}
  <div class="card p-5 text-fg-2" role="status">Reading your browser's details…</div>
{:else}
  <div class="grid gap-4">
    <div class="card p-4 flex items-start gap-3 min-w-0">
      <div class="flex-1 min-w-0">
        <p class="text-[13px] font-medium text-fg-2">User agent</p>
        <p class="font-mono text-[13px] [overflow-wrap:anywhere] mt-1">{snap.userAgent}</p>
      </div>
      <CopyButton {text} small label="Copy all" />
    </div>

    <div class="grid gap-4 md:grid-cols-2 md:items-start">
      {#each secs as sec (sec.title)}
        <section class="card p-4" aria-labelledby="bi-{sec.title.replace(/\W+/g, '-')}">
          <h2 id="bi-{sec.title.replace(/\W+/g, '-')}" class="text-sm font-semibold mb-2">{sec.title}</h2>
          <dl class="grid gap-x-4 gap-y-1.5 text-sm grid-cols-[minmax(0,auto)_minmax(0,1fr)]">
            {#each sec.rows as r (r.label)}
              <dt class="text-fg-2">{r.label}</dt>
              <dd class="font-medium tabular text-right [overflow-wrap:anywhere]">{r.value}</dd>
            {/each}
          </dl>
        </section>
      {/each}
    </div>

    <section class="card p-4" aria-labelledby="bi-features">
      <h2 id="bi-features" class="text-sm font-semibold mb-2">Features this browser supports</h2>
      <ul class="grid gap-x-4 gap-y-1.5 text-sm sm:grid-cols-2 lg:grid-cols-3">
        {#each Object.entries(snap.features) as [name, ok] (name)}
          <li class="flex items-center gap-2 {ok ? '' : 'text-fg-3'}">
            <span class="text-[16px] flex {ok ? 'text-success' : ''}" aria-hidden="true">{@html ok ? iCheck : iX}</span>
            <span>{name}<span class="sr-only">: {ok ? 'supported' : 'not supported'}</span></span>
          </li>
        {/each}
      </ul>
    </section>
  </div>
{/if}
