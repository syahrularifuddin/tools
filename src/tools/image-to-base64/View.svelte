<script lang="ts">
  import FileDrop from '../../components/FileDrop.svelte';
  import Select from '../../components/Select.svelte';
  import CopyButton from '../../components/CopyButton.svelte';
  import { fmtBytes, baseName } from '../../lib/files';
  import { downloadText } from '../../lib/download';
  import { iDownload } from '../../lib/icons';
  import Preview from '../image-convert/Preview.svelte';
  import { ACCEPT, MIME, FORMAT_NAMES } from '../image-convert/formats';
  import { toBase64, base64Length, snippet, altFromName, SNIPPETS, type Snippet } from './logic';

  let { s, initial = [] }: { s: { kind: string }; initial?: File[] } = $props();
  const MAX = 20_000_000, SHOW = 100_000;

  let file = $state<File | null>(null);
  let data = $state.raw<{ b64: string; mime: string; format: string; w?: number; h?: number } | null>(null);
  let error = $state('');

  async function open(files: File[]) {
    const f = files[0];
    file = f; data = null; error = '';
    if (f.size > MAX) { error = `This file is ${fmtBytes(f.size)}. Base64 is meant for small images; the limit here is ${fmtBytes(MAX)}.`; return; }
    const [bytes, { readHeader }] = [new Uint8Array(await f.arrayBuffer()), await import('../image-convert/logic')];
    if (file !== f) return;
    const h = readHeader(bytes.subarray(0, 512 * 1024));
    if (!h) { error = 'Not an image file this tool recognises.'; return; }
    data = { b64: toBase64(bytes), mime: MIME[h.format], format: FORMAT_NAMES[h.format], w: h.width ?? undefined, h: h.height ?? undefined };
  }
  if (initial.length) open(initial);
  const text = $derived(data && file ? snippet(s.kind as Snippet, data.mime, data.b64, { alt: altFromName(file.name), width: data.w, height: data.h }) : '');
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="grid gap-4 min-w-0">
    <div class="card p-5 grid gap-4">
      <FileDrop label="Image" accept={ACCEPT} onfiles={open} hint="Small images work best: icons, logos, placeholders." />
      <Select label="Output" bind:value={s.kind} options={SNIPPETS} />
    </div>
    {#if file && data}
      <div class="card p-4 grid gap-2">
        <div class="rounded-md bg-subtle grid place-items-center min-h-24 p-2 overflow-hidden">
          <Preview blob={file} label="Preview of {file.name}" class="max-h-48 max-w-full w-auto h-auto" />
        </div>
        <p class="text-sm text-fg-2 break-all"><strong class="text-fg">{file.name}</strong> · {data.format}{data.w ? ` · ${data.w} × ${data.h}` : ''}</p>
      </div>
    {/if}
  </div>

  <div class="grid gap-4 min-w-0">
    {#if !file}
      <div class="card p-5 text-fg-2">Choose an image to get it as Base64 text: a data URI, a CSS background, an HTML &lt;img&gt; tag, Markdown or JSON. It's encoded in this tab; nothing is uploaded.</div>
    {:else if error}
      <div class="card p-5 text-fg-2" role="status">{error}</div>
    {:else if !data}
      <div class="card p-5 text-fg-2" role="status">Encoding…</div>
    {:else}
      <div class="rounded-lg border border-primary/20 bg-tint p-4 grid gap-1" aria-live="polite">
        <p class="text-[13px] font-medium text-fg-2">Encoded size</p>
        <p class="text-2xl font-bold text-primary tabular">{fmtBytes(text.length)}</p>
        <p class="text-[13px] text-fg-2">{text.length.toLocaleString('en-US')} characters from {fmtBytes(file.size)} (Base64 adds a third: {fmtBytes(base64Length(file.size))}).</p>
        {#if file.size > 10_000}<p class="text-[13px] text-fg-2">Over about 10 kB, a separate image file usually loads faster: inline data can't be cached on its own.</p>{/if}
      </div>
      <div class="card p-4 grid gap-3 min-w-0">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <label class="label mb-0" for="b64-out">{SNIPPETS.find((x) => x.value === s.kind)?.label}</label>
          <div class="flex gap-2">
            <CopyButton text={text} label="Copy" small />
            <button type="button" class="btn btn-secondary btn-sm" onclick={() => downloadText(text, `${baseName(file!.name)}-base64.txt`)}><span class="text-[16px] flex" aria-hidden="true">{@html iDownload}</span>Download .txt</button>
          </div>
        </div>
        <textarea id="b64-out" class="input font-mono text-xs h-64 py-2 break-all" readonly spellcheck="false" value={text.length > SHOW ? `${text.slice(0, SHOW)}…` : text}></textarea>
        {#if text.length > SHOW}<p class="hint">Showing the first {SHOW.toLocaleString('en-US')} characters. Copy and Download give the full text.</p>{/if}
      </div>
    {/if}
  </div>
</div>
