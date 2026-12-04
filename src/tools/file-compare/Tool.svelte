<script lang="ts">
  import FileDrop from '../../components/FileDrop.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import { fmtBytes } from '../file-inspector/bytes';
  import { fmtInt, fmtPercent } from '../../lib/num';
  import { sha256 } from '../duplicate-files/hash';
  import { combine, contextWindow, diffBytes, type Compared, type Diff } from './logic';

  let _p: { slug: string } = $props();

  const CHUNK = 4 << 20;
  let a = $state<File | null>(null);
  let b = $state<File | null>(null);
  let progress = $state(0);
  let result = $state<Compared | null>(null);
  let ctx = $state<{ start: number; a: Uint8Array; b: Uint8Array } | null>(null);
  let hashes = $state<[string, string] | null>(null);
  let error = $state('');

  $effect(() => {
    const fa = a, fb = b;
    result = null; ctx = null; hashes = null; error = ''; progress = 0;
    if (!fa || !fb) return;
    let live = true;
    (async () => {
      const common = Math.min(fa.size, fb.size);
      const chunks: { offset: number; diff: Diff }[] = [];
      for (let o = 0; o < common && live; o += CHUNK) {
        const [x, y] = await Promise.all([fa.slice(o, o + CHUNK).arrayBuffer(), fb.slice(o, o + CHUNK).arrayBuffer()]);
        chunks.push({ offset: o, diff: diffBytes(new Uint8Array(x), new Uint8Array(y)) });
        progress = Math.min(1, (o + CHUNK) / common);
      }
      if (!live) return;
      const r = combine(chunks, fa.size, fb.size);
      if (r.first !== null) {
        const [s, e] = contextWindow(r.first, Math.max(fa.size, fb.size));
        const [x, y] = await Promise.all([fa.slice(s, e).arrayBuffer(), fb.slice(s, e).arrayBuffer()]);
        if (live) ctx = { start: s, a: new Uint8Array(x), b: new Uint8Array(y) };
      }
      if (live) result = r;
      const h = await Promise.all([sha256(fa), sha256(fb)]);
      if (live) hashes = h;
    })().catch(() => { if (live) error = 'Could not read one of the files. It may have been moved or changed.'; });
    return () => { live = false; };
  });

  const hx = (n: number, w = 2) => n.toString(16).padStart(w, '0');
  const at = (n: number) => `${fmtInt(n)} (0x${n.toString(16).toUpperCase()})`;
  const rowsOf = (start: number, len: number) => Array.from({ length: Math.ceil(len / 16) }, (_, i) => start + i * 16);
</script>

{#snippet dump(name: string, mine: Uint8Array, other: Uint8Array, start: number)}
  <div class="min-w-0">
    <p class="text-[13px] font-medium text-fg-2 mb-1 break-all">{name}</p>
    <div class="font-mono text-xs leading-6">
      {#each rowsOf(start, Math.max(mine.length, other.length)) as r (r)}
        <div class="flex gap-3 whitespace-nowrap">
          <span class="text-fg-3">{hx(r, 8)}</span>
          <span>
            {#each Array.from({ length: 16 }, (_, i) => r - start + i) as k (k)}
              {@const v = mine[k]}
              {#if v === undefined}<span class="inline-block w-[2.5ch]">{k < other.length ? '--' : ''}</span>{:else}<span
                class="inline-block w-[2.5ch] {v !== other[k] ? 'bg-warn-soft text-warn font-bold underline' : ''}">{hx(v)}</span>{/if}
            {/each}
          </span>
        </div>
      {/each}
    </div>
  </div>
{/snippet}

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <FileDrop label="First file" compact onfiles={(f) => (a = f[0])} hint={a ? `${a.name} · ${fmtBytes(a.size)}` : 'Any type and size.'} />
    <FileDrop label="Second file" compact onfiles={(f) => (b = f[0])} hint={b ? `${b.name} · ${fmtBytes(b.size)}` : 'Any type and size.'} />
  </div>

  <div class="grid gap-4 min-w-0">
    {#if !a || !b}
      <div class="card p-5 text-fg-2">Choose two files to check whether they are exactly the same, byte for byte, and where they first differ. Files are read in this tab and never uploaded.</div>
    {:else if error}
      <div class="card p-5 text-fg-2" role="status">{error}</div>
    {:else if !result}
      <div class="card p-5 grid gap-2" role="status">
        <p class="text-sm">Comparing… {fmtPercent(progress, 0)}</p>
        <div class="h-2 rounded-full bg-subtle overflow-hidden"><div class="h-full bg-primary" style:width="{progress * 100}%"></div></div>
      </div>
    {:else}
      <ResultCard tone="primary" label="Result" copy={null}
        value={result.identical ? 'Identical' : 'Different'}
        sub={result.identical ? `Every one of the ${fmtInt(a.size)} bytes matches.` : `First difference at byte ${at(result.first ?? 0)}`} />
      <div class="grid grid-cols-2 gap-3">
        <ResultCard size="sm" label="Sizes" value="{fmtBytes(a.size)} · {fmtBytes(b.size)}" sub={a.size === b.size ? 'Same size' : `${fmtInt(result.extra)} bytes apart`} copy={null} />
        <ResultCard size="sm" label="Differing bytes" value={fmtInt(result.differing)} sub="In the first {fmtBytes(Math.min(a.size, b.size))} (common length)" copy={null} />
      </div>
      {#if ctx}
        <!-- svelte-ignore a11y_no_noninteractive_tabindex (keyboard users must be able to scroll it) -->
        <div class="card p-4 grid gap-4 overflow-x-auto" tabindex="0" role="region" aria-label="Around the first difference">
          <p class="text-sm font-semibold">Around the first difference</p>
          {@render dump(`First: ${a.name}`, ctx.a, ctx.b, ctx.start)}
          {@render dump(`Second: ${b.name}`, ctx.b, ctx.a, ctx.start)}
          <p class="hint">Differing bytes are highlighted and underlined; <code>--</code> means the file has already ended.</p>
        </div>
      {/if}
      {#if hashes}
        <ResultCard size="sm" label="SHA-256 of {a.name}" value={hashes[0]} />
        <ResultCard size="sm" label="SHA-256 of {b.name}" value={hashes[1]} />
      {:else}
        <div class="card p-4 text-sm text-fg-2" role="status">Calculating SHA-256…</div>
      {/if}
    {/if}
  </div>
</div>
