<script lang="ts">
  // Shared "open a PDF" control for the PDF tools: file picker, "Opening…" status, password
  // prompt for protected files, and inline errors. Hands the opened pdf.js document to `onopen`
  // together with the original bytes (for pdf-lib) and the password that worked.
  // The parent owns the document: call destroy(old) from ./pdfjs when a new one arrives, and drop
  // it with its results in `onclear`, which runs as soon as another file is chosen (so a file that
  // then fails to open never shows the previous file's output).
  import { onMount } from 'svelte';
  import FileDrop from '../../components/FileDrop.svelte';
  import TextField from '../../components/TextField.svelte';
  import { fmtBytes } from '../../lib/files';
  import { openPdf, destroy, errorMessage, PdfError, type Opened } from './pdfjs';

  let {
    label = 'PDF file', onopen, onclear, hint = '', compact = false, initial = [],
  }: {
    label?: string; onopen: (o: Opened) => void; onclear?: () => void; hint?: string; compact?: boolean;
    /** Files chosen in LazyPdf before this view loaded: opened on mount. */
    initial?: File[];
  } = $props();

  let pending = $state<{ file: File; bytes: Uint8Array } | null>(null);
  let password = $state('');
  let needPassword = $state(false);
  let busy = $state(false);
  let error = $state('');
  let opened = $state<{ name: string; size: number; pages: number } | null>(null);
  let seq = 0;

  async function attempt(file: File, bytes: Uint8Array, pw: string) {
    const id = ++seq;
    busy = true; error = '';
    try {
      const doc = await openPdf(bytes, { password: pw });
      if (id !== seq) { destroy(doc); return; }
      needPassword = false; pending = null; password = '';
      opened = { name: file.name, size: file.size, pages: doc.numPages };
      onopen({ file, bytes, doc, password: pw });
    } catch (e) {
      if (id !== seq) return;
      if (e instanceof PdfError && (e.code === 'password' || e.code === 'wrong-password')) {
        needPassword = true; pending = { file, bytes };
        error = e.code === 'wrong-password' ? e.message : '';
      } else { needPassword = false; pending = null; error = errorMessage(e); }
    } finally { if (id === seq) busy = false; }
  }

  async function take(files: File[]) {
    const file = files[0];
    if (!file) return;
    password = ''; needPassword = false; error = ''; opened = null;
    onclear?.();
    if (!/\.pdf$/i.test(file.name) && file.type && file.type !== 'application/pdf') {
      error = `${file.name} is not a PDF.`; return;
    }
    await attempt(file, new Uint8Array(await file.arrayBuffer()), '');
  }

  onMount(() => { if (initial.length) take(initial); });

  function unlock() { if (pending && password) attempt(pending.file, pending.bytes, password); }
</script>

<div class="grid gap-3">
  <FileDrop {label} accept="application/pdf,.pdf" onfiles={take} compact={compact || !!opened}
    hint={hint || 'PDF, up to 500 pages.'} />
  {#if busy}
    <p class="text-sm text-fg-2" role="status">Opening the PDF…</p>
  {:else if opened && !needPassword && !error}
    <p class="text-sm text-fg-2" role="status"><span class="font-medium text-fg break-all">{opened.name}</span> · {opened.pages} page{opened.pages === 1 ? '' : 's'} · {fmtBytes(opened.size)}</p>
  {/if}
  {#if needPassword}
    <div class="grid gap-2 rounded-lg border border-line p-3">
      <p class="text-sm">This PDF is password-protected. The password is used only here to open it.</p>
      <div class="flex flex-wrap items-end gap-2">
        <div class="min-w-0 flex-1"
          role="presentation" onkeydown={(e) => { if (e.key === 'Enter') unlock(); }}>
          <TextField label="PDF password" type="password" bind:value={password} {error} />
        </div>
        <button type="button" class="btn btn-primary" disabled={!password || busy} onclick={unlock}>Unlock</button>
      </div>
    </div>
  {:else if error}
    <p class="hint-error" role="alert">{error}</p>
  {/if}
</div>
