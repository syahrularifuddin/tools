<script lang="ts">
  import FileDrop from '../../components/FileDrop.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import TextField from '../../components/TextField.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import SecretCard from '../secret-generator/SecretCard.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { fmtPercent } from '../../lib/num';
  import { ALGOS, compareChecksum, fmtSize as fmtBytes, normalizeChecksum, type Algo } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, { algo: 'SHA-256', expected: '' });

  // The file stays in memory (not tool state); hashing runs in a worker, one job at a time.
  let file = $state<File | null>(null);
  let progress = $state(0);
  let result = $state<{ hex: string; base64: string; algo: string; name: string } | null>(null);
  let error = $state('');

  $effect(() => {
    const f = file, algo = s.algo as Algo;
    if (!f) return;
    result = null; error = ''; progress = 0;
    const w = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
    w.onmessage = (e: MessageEvent<{ progress?: number; hex?: string; base64?: string; error?: string }>) => {
      const m = e.data;
      if (m.progress !== undefined) progress = m.progress;
      else if (m.error) { error = m.error; w.terminate(); }
      else { result = { hex: m.hex!, base64: m.base64!, algo, name: f.name }; w.terminate(); }
    };
    w.onerror = () => { error = 'Hashing failed in this browser.'; w.terminate(); };
    w.postMessage({ file: f, algo });
    return () => w.terminate();
  });

  const expected = $derived(normalizeChecksum(s.expected));
  const check = $derived(result ? compareChecksum(expected, result.hex, result.algo as Algo) : null);
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <FileDrop label="File" onfiles={(f) => (file = f[0])} hint="Any type and size. Read in pieces, so big files work too." />
    <Segmented label="Algorithm" bind:value={s.algo} options={ALGOS} />
    <TextField label="Expected checksum" bind:value={s.expected} mono placeholder="Paste the checksum from the download page" hint="Optional. Also accepts sha256sum and shasum output lines." />
  </div>

  <div class="grid gap-4 min-w-0">
    {#if !file}
      <div class="card p-5 text-fg-2">Choose a file to see its checksum. The file is read in this tab and never uploaded.</div>
    {:else if error}
      <div class="card p-5 text-fg-2" role="status">{error}</div>
    {:else if !result}
      <div class="card p-5 grid gap-2" role="status">
        <p class="text-sm">Hashing <strong class="break-all">{file.name}</strong> ({fmtBytes(file.size)})… {fmtPercent(progress, 0)}</p>
        <div class="h-2 rounded-full bg-subtle overflow-hidden"><div class="h-full bg-primary" style:width="{progress * 100}%"></div></div>
      </div>
    {:else}
      <SecretCard label="{result.algo} of {result.name}" value={result.hex} sub="{fmtBytes(file.size)}{result.algo === 'MD5' || result.algo === 'SHA-1' ? ` · ${result.algo} is fine for spotting corrupted downloads, not for proving a file wasn't tampered with` : ''}" />
      {#if check === 'match' || check === 'differs'}
        <div class="rounded-lg border p-4 font-semibold {check === 'match' ? 'border-success bg-success-soft text-success' : 'border-danger bg-danger-soft text-danger'}" role="status">
          {check === 'match' ? 'Match: the file has the expected checksum.' : 'No match: this file is different from the expected one.'}
        </div>
      {:else if check}
        {@const other = check}
        <div class="card p-4 flex flex-wrap items-center gap-3 text-sm text-fg-2" role="status">
          <span>This looks like a {other} checksum. Choose {other} to compare.</span>
          <button type="button" class="btn btn-secondary btn-sm" onclick={() => (s.algo = other)}>Use {other}</button>
        </div>
      {/if}
      <ResultCard size="sm" label="Base64" value={result.base64} />
    {/if}
  </div>
</div>
