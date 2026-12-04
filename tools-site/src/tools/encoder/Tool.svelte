<script lang="ts">
  import { onMount } from 'svelte';
  import TextField from '../../components/TextField.svelte';
  import Select from '../../components/Select.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import CopyButton from '../../components/CopyButton.svelte';
  import FileDrop from '../../components/FileDrop.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { downloadBlob } from '../../lib/download';
  import { fmtBytes } from '../../lib/files';
  import { fmtInt } from '../../lib/num';
  import { iSwap, iDownload, iPlay, iStop, iX } from '../../lib/icons';
  import { codecs, codecById, convert, sample, bytesToBase64, dataUrl, morseTimeline, type CodecId, type Dir } from './logic';

  // Presets lock the codec (`codec`) and pick the starting direction (`dir`).
  let { slug, codec: fixed = '', dir: startDir = 'encode' }: { slug: string; codec?: string; dir?: string } = $props();
  const c0 = (fixed in codecById ? fixed : 'base64') as CodecId;
  const d0: Dir = startDir === 'decode' ? 'decode' : 'encode';

  const s = toolState(slug, {
    codec: c0, dir: d0 as string, text: sample(c0, d0),
    urlSafe: false, uriFull: false, plusSpace: true, htmlAll: false, keepAscii: false, sep: true, wpm: '20',
  });
  const codec = $derived(codecById[(fixed || s.codec) as CodecId] ?? codecById.base64);
  const dir: Dir = $derived(codec.symmetric || s.dir !== 'decode' ? 'encode' : 'decode');
  const r = $derived(convert(codec.id, dir, s.text, s));

  // Switching format or direction while the sample is untouched shows the matching sample.
  let lastKey = `${c0}:${d0}`;
  $effect(() => {
    const key = `${codec.id}:${dir}`;
    if (key === lastKey) return;
    const [pc, pd] = lastKey.split(':') as [CodecId, Dir];
    if (s.text === sample(pc, pd)) s.text = sample(codec.id, dir);
    lastKey = key;
  });

  function swap() {
    if (r.error || (r.bytes && !r.text)) return;
    const out = r.text;
    s.dir = dir === 'encode' ? 'decode' : 'encode';
    s.text = out;
  }

  // ---- Base64 of a file (kept in memory, never in tool state) ----
  const MAX_FILE = 25_000_000;
  let file = $state<{ name: string; type: string; bytes: Uint8Array } | null>(null);
  let fileErr = $state('');
  const fileMode = $derived(codec.id === 'base64' && dir === 'encode' && !!file);
  async function onfiles(files: File[]) {
    const f = files[0];
    fileErr = '';
    if (f.size > MAX_FILE) { fileErr = `That file is ${fmtBytes(f.size)}. Files up to ${fmtBytes(MAX_FILE)} can be encoded here.`; return; }
    file = { name: f.name, type: f.type, bytes: new Uint8Array(await f.arrayBuffer()) };
  }
  const fileB64 = $derived(fileMode && file ? bytesToBase64(file.bytes, s.urlSafe) : '');
  const fileUrl = $derived(fileMode && file ? dataUrl(file.bytes, file.type) : '');
  const PREVIEW = 4000;
  const preview = (t: string) => (t.length > PREVIEW ? `${t.slice(0, PREVIEW)}…` : t);

  function downloadDecoded() {
    if (r.bytes) downloadBlob(new Blob([r.bytes as Uint8Array<ArrayBuffer>]), `decoded.${r.ext ?? 'bin'}`);
  }

  // ---- Morse playback (Web Audio, started by a click, quiet and capped) ----
  let audio: AudioContext | null = null;
  let osc: OscillatorNode | null = null;
  let playing = $state(false);
  const morseCode = $derived(codec.id !== 'morse' ? '' : dir === 'encode' ? r.text : s.text.replace(/[•·∙]/g, '.').replace(/[−–—_]/g, '-'));
  function play() {
    stop();
    const { tones, total } = morseTimeline(morseCode);
    if (!tones.length) return;
    audio ??= new AudioContext();
    void audio.resume();
    const unit = 1.2 / (Number(s.wpm) || 20); // PARIS standard: dot length in seconds
    const t0 = audio.currentTime + 0.05;
    const o = audio.createOscillator();
    const g = audio.createGain();
    o.frequency.value = 600;
    g.gain.value = 0;
    for (const t of tones.slice(0, 3000)) {
      const a = t0 + t.start * unit, b = a + t.len * unit;
      g.gain.setValueAtTime(0, a);
      g.gain.linearRampToValueAtTime(0.2, a + 0.005);
      g.gain.setValueAtTime(0.2, b - 0.005);
      g.gain.linearRampToValueAtTime(0, b);
    }
    o.connect(g).connect(audio.destination);
    o.onended = () => { if (osc === o) { osc = null; playing = false; } };
    o.start(t0);
    o.stop(t0 + total * unit + 0.05);
    osc = o;
    playing = true;
  }
  function stop() {
    if (osc) { try { osc.stop(); } catch { /* already stopped */ } osc.disconnect(); osc = null; }
    playing = false;
  }
  onMount(() => {
    const onHide = () => stop();
    addEventListener('pagehide', onHide);
    return () => { removeEventListener('pagehide', onHide); stop(); void audio?.close(); };
  });

  const dirOptions = $derived([
    { value: 'encode', label: `${codec.plain} → ${codec.coded}` },
    { value: 'decode', label: `${codec.coded} → ${codec.plain}` },
  ]);
  const htmlHint = 'é becomes &#xE9; for ASCII-only files.';
  const uriHint = 'Leaves : / ? & = # as they are (for a whole URL).';
  const chars = (t: string) => [...t].length;
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4 min-w-0">
    {#if !fixed}
      <Select label="Format" bind:value={s.codec} options={codecs.map((c) => ({ value: c.id, label: c.name }))} />
    {/if}
    {#if !codec.symmetric}
      <Segmented label="Direction" bind:value={s.dir} options={dirOptions} />
    {/if}

    {#if codec.id === 'base64' && dir === 'encode'}
      <Toggle label="URL-safe alphabet" hint="Uses - and _ instead of + and /, without = padding." bind:checked={s.urlSafe} />
    {:else if codec.id === 'url' && dir === 'encode'}
      <Toggle label="Keep URL structure" hint={uriHint} bind:checked={s.uriFull} />
    {:else if codec.id === 'url'}
      <Toggle label="Treat + as a space" hint="Form data and many query strings write spaces as +." bind:checked={s.plusSpace} />
    {:else if codec.id === 'html' && dir === 'encode'}
      <Toggle label="Also encode non-ASCII characters" hint={htmlHint} bind:checked={s.htmlAll} />
    {:else if (codec.id === 'hex' || codec.id === 'binary' || codec.id === 'octal') && dir === 'encode'}
      <Toggle label="Separate bytes with spaces" bind:checked={s.sep} />
    {:else if codec.id === 'unicode' && dir === 'encode'}
      <Toggle label="Keep plain ASCII as is" hint="Only escape characters outside printable ASCII." bind:checked={s.keepAscii} />
    {/if}

    {#if fileMode && file}
      <div class="flex items-center gap-3 rounded-md border border-line bg-subtle px-3 py-2 min-w-0">
        <span class="flex-1 min-w-0 text-sm"><span class="font-medium break-all">{file.name}</span> <span class="text-fg-3">· {fmtBytes(file.bytes.length)}</span></span>
        <button type="button" class="btn btn-ghost btn-sm" onclick={() => (file = null)}><span class="text-[15px] flex">{@html iX}</span>Remove file</button>
      </div>
    {:else}
      <TextField label="Input" bind:value={s.text} rows={7} mono error={r.error ?? ''}
        placeholder={dir === 'encode' ? `${codec.plain} to encode` : `${codec.coded} to decode`} />
      <div class="flex flex-wrap items-center gap-2">
        {#if !codec.symmetric}
          <button type="button" class="btn btn-secondary btn-sm" onclick={swap} disabled={!!r.error || (!!r.bytes && !r.text)}>
            <span class="text-[15px] flex">{@html iSwap}</span>Swap input and output
          </button>
        {/if}
        <span class="text-[13px] text-fg-3">{chars(s.text)} characters</span>
      </div>
    {/if}

    {#if codec.id === 'base64' && dir === 'encode'}
      <FileDrop label="File" {onfiles} compact hint="Encode any file as Base64 and a data URL." />
      {#if fileErr}<p class="hint-error" role="status">{fileErr}</p>{/if}
    {/if}

    {#if codec.id === 'morse'}
      <div class="grid grid-cols-[1fr_auto] gap-3 items-end">
        <Select label="Speed" bind:value={s.wpm} options={['10', '15', '20', '25', '30'].map((v) => ({ value: v, label: `${v} words per minute` }))} />
        {#if playing}
          <button type="button" class="btn btn-secondary" onclick={stop}><span class="text-[16px] flex">{@html iStop}</span>Stop</button>
        {:else}
          <button type="button" class="btn btn-secondary" onclick={play} disabled={!morseCode.trim()}><span class="text-[16px] flex">{@html iPlay}</span>Play</button>
        {/if}
      </div>
    {/if}
  </div>

  <div class="grid gap-4 min-w-0">
    {#if fileMode}
      {#each [{ label: 'Base64', text: fileB64 }, { label: 'Data URL', text: fileUrl }] as o (o.label)}
        <section class="card p-5 grid gap-3 min-w-0" aria-label={o.label}>
          <div class="flex items-center justify-between gap-3">
            <h2 class="text-sm font-semibold">{o.label}</h2>
            <CopyButton text={o.text} label="Copy {o.label}" small />
          </div>
          <pre class="font-mono text-[13px] whitespace-pre-wrap break-all bg-subtle rounded-md p-3 max-h-60 overflow-auto" tabindex="0" aria-label="{o.label} preview">{preview(o.text)}</pre>
          <p class="text-[13px] text-fg-3">{fmtInt(o.text.length)} characters{o.text.length > PREVIEW ? ' (preview shortened; Copy takes all of it)' : ''}</p>
        </section>
      {/each}
    {:else}
      <section class="card p-5 grid gap-3 min-w-0 {r.error ? '' : 'border-primary/20'}" aria-label="Output">
        <div class="flex items-center justify-between gap-3">
          <h2 class="text-sm font-semibold">{dir === 'encode' ? codec.coded : codec.plain}</h2>
          <div class="flex gap-2">
            {#if r.bytes?.length && !r.error}
              <button type="button" class="btn btn-ghost btn-sm" onclick={downloadDecoded}><span class="text-[15px] flex">{@html iDownload}</span>Download file</button>
            {/if}
            <CopyButton text={r.error ? '' : r.text} label="Copy" small />
          </div>
        </div>
        <pre aria-live="polite" class="font-mono text-[13px] whitespace-pre-wrap break-all rounded-md p-3 max-h-[28rem] overflow-auto min-h-24 {r.error ? 'bg-subtle text-fg-3' : 'bg-tint'}" tabindex="0" aria-label="Result">{r.error ? 'Fix the input to see the result.' : r.text}</pre>
        {#if r.note}<p class="text-[13px] text-fg-2" role="status">{r.note}</p>{/if}
        {#if !r.error}<p class="text-[13px] text-fg-3">{chars(r.text)} characters{r.bytes ? ` · ${r.bytes.length} bytes` : ''}</p>{/if}
      </section>
    {/if}
  </div>
</div>
