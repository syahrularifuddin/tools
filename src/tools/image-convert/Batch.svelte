<script lang="ts">
  // Shared file list for the image tools: pick files, run `process` on each (again whenever it
  // changes), preview the selected result, download one or all (ZIP). Files never leave memory.
  import FileDrop from '../../components/FileDrop.svelte';
  import Preview from './Preview.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import { downloadFiles, fmtBytes } from '../../lib/files';
  import { downloadBlob } from '../../lib/download';
  import { fmtPercent } from '../../lib/num';
  import { iDownload, iX } from '../../lib/icons';
  import { ACCEPT } from './formats';
  import { change } from './logic';
  import type { Done } from './image';

  let {
    process, multiple = true, label = 'Images', hint = 'PNG, JPEG, WebP, GIF, BMP, AVIF or SVG.',
    empty = 'Choose images to start.', zipName = 'images.zip', compare = false, initial = [],
  }: {
    process: ((f: File, index: number, count: number) => Promise<Done>) | null; multiple?: boolean; label?: string; hint?: string;
    empty?: string; zipName?: string; compare?: boolean; initial?: File[];
  } = $props();

  type Status = { state: 'waiting' | 'working' | 'done' | 'error'; out?: Done; error?: string };
  let files = $state.raw<{ id: number; file: File }[]>([]);
  let res = $state<Record<number, Status>>({});
  let sel = $state(0);
  let show = $state('result');
  let nextId = 1;
  let gen = 0;
  const doneWith = new Map<number, unknown>(); // id -> process that produced the current result

  function add(list: File[]) {
    const items = list.map((file) => ({ id: nextId++, file }));
    files = multiple ? [...files, ...items] : items;
    if (!multiple) sel = 0;
  }
  function remove(id: number) {
    const i = files.findIndex((f) => f.id === id);
    files = files.filter((f) => f.id !== id);
    delete res[id]; doneWith.delete(id);
    if (sel >= files.length || i < sel) sel = Math.max(0, sel - 1);
  }

  add(initial); // files picked before this component was loaded (see Lazy.svelte)

  $effect(() => {
    const fn = process, list = files;
    const g = ++gen;
    if (!fn) return;
    const t = setTimeout(async () => {
      for (const [i, { id, file }] of list.entries()) {
        if (g !== gen) return;
        if (doneWith.get(id) === fn) continue;
        res[id] = { ...res[id], state: 'working' };
        try {
          const out = await fn(file, i, list.length);
          if (g !== gen) return;
          res[id] = { state: 'done', out }; doneWith.set(id, fn);
        } catch (e) {
          if (g !== gen) return;
          res[id] = { state: 'error', error: e instanceof Error ? e.message : 'This file could not be processed.' }; doneWith.set(id, fn);
        }
      }
    }, 150);
    return () => clearTimeout(t);
  });

  const outs = $derived(files.map((f) => res[f.id]?.out).filter((o): o is Done => !!o));
  const ready = $derived(files.filter((f) => res[f.id]?.state === 'done').length);
  const before = $derived(files.reduce((a, f) => a + (res[f.id]?.state === 'done' ? f.file.size : 0), 0));
  const after = $derived(files.reduce((a, f) => a + (res[f.id]?.state === 'done' ? res[f.id].out!.blob.size : 0), 0));
  const cur = $derived(files[sel] ? { ...files[sel], st: res[files[sel].id] } : null);

  const dims = (w?: number, h?: number) => (w && h ? `${w} × ${h}` : '');
  const pct = (a: number, b: number) => { const c = change(a, b); return `${c > 0 ? '+' : ''}${fmtPercent(c, 0)}`; };
  const all = () => downloadFiles(outs.map((o) => ({ name: o.name, data: o.blob })), zipName);
</script>

<div class="grid gap-4 min-w-0">
  <FileDrop {label} {multiple} accept={ACCEPT} {hint} onfiles={add} compact={files.length > 0} />

  {#if !files.length}
    <div class="card p-5 text-fg-2">{empty}</div>
  {:else}
    {#if cur}
      {@const out = cur.st?.out}
      <div class="card p-4 grid gap-3 min-w-0">
        {#if compare && out}<Segmented label="Preview" hideLabel bind:value={show} options={[{ value: 'result', label: 'Result' }, { value: 'original', label: 'Original' }]} />{/if}
        <div class="rounded-md bg-subtle grid place-items-center min-h-40 p-2 overflow-hidden">
          {#if cur.st?.state === 'error'}
            <p class="text-sm text-danger p-4 text-center" role="status">{cur.st.error}</p>
          {:else if out || show === 'original'}
            <Preview blob={show === 'original' || !out ? cur.file : out.blob} label="Preview of {show === 'original' || !out ? cur.file.name : out.name}" class="max-h-[420px] max-w-full w-auto h-auto" />
          {:else}
            <p class="text-sm text-fg-2" role="status">Working…</p>
          {/if}
        </div>
        {#if out}
          <div class="rounded-lg border border-primary/20 bg-tint p-4 grid gap-1" aria-live="polite">
            <p class="text-[13px] font-medium text-fg-2 break-all">{out.name}</p>
            <p class="text-2xl font-bold text-primary tabular">{fmtBytes(out.blob.size)}<span class="ml-2 text-base font-semibold text-fg-2">· {dims(out.width, out.height)}</span></p>
            <p class="text-[13px] text-fg-2">Was {fmtBytes(cur.file.size)}{out.inWidth ? `, ${dims(out.inWidth, out.inHeight)}` : ''} · {pct(cur.file.size, out.blob.size)}{out.notes?.length ? ` · ${out.notes.join(' · ')}` : ''}</p>
            <div class="mt-2"><button type="button" class="btn btn-primary btn-sm" onclick={() => downloadBlob(out.blob, out.name)}><span class="text-[16px] flex" aria-hidden="true">{@html iDownload}</span>Download {out.name}</button></div>
          </div>
        {/if}
      </div>
    {/if}

    {#if multiple}
      <div class="card min-w-0">
        <div class="flex flex-wrap items-center justify-between gap-3 p-4 border-b border-line">
          <p class="text-sm" aria-live="polite"><strong>{ready} of {files.length} ready</strong>{#if ready}<span class="text-fg-2"> · {fmtBytes(before)} → {fmtBytes(after)} ({pct(before, after)})</span>{/if}</p>
          <div class="flex gap-2">
            <button type="button" class="btn btn-ghost btn-sm" onclick={() => { files = []; res = {}; doneWith.clear(); sel = 0; }}>Clear</button>
            {#if outs.length > 1}<button type="button" class="btn btn-secondary btn-sm" onclick={all}><span class="text-[16px] flex" aria-hidden="true">{@html iDownload}</span>Download all (ZIP)</button>{/if}
          </div>
        </div>
        <ul class="divide-y divide-line max-h-96 overflow-auto">
          {#each files as f, i (f.id)}
            {@const st = res[f.id]}
            <li class="flex items-center gap-2 px-4 py-2.5 {i === sel ? 'bg-tint' : ''}">
              <button type="button" class="min-w-0 flex-1 text-left py-1" aria-current={i === sel ? 'true' : undefined} onclick={() => (sel = i)}>
                <span class="block truncate text-sm font-medium">{st?.out?.name ?? f.file.name}</span>
                <span class="block text-xs text-fg-2 tabular">
                  {#if st?.state === 'done' && st.out}{dims(st.out.inWidth, st.out.inHeight)}{st.out.inWidth ? ' → ' : ''}{dims(st.out.width, st.out.height)} · {fmtBytes(f.file.size)} → {fmtBytes(st.out.blob.size)} ({pct(f.file.size, st.out.blob.size)})
                  {:else if st?.state === 'error'}<span class="text-danger">{st.error}</span>
                  {:else}{fmtBytes(f.file.size)} · {st?.state === 'working' ? 'Working…' : 'Waiting'}{/if}
                </span>
              </button>
              {#if st?.out}{@const o = st.out}<button type="button" class="btn btn-icon btn-ghost btn-sm" aria-label="Download {o.name}" onclick={() => downloadBlob(o.blob, o.name)}><span class="text-[18px] flex" aria-hidden="true">{@html iDownload}</span></button>{/if}
              <button type="button" class="btn btn-icon btn-ghost btn-sm" aria-label="Remove {f.file.name}" onclick={() => remove(f.id)}><span class="text-[18px] flex" aria-hidden="true">{@html iX}</span></button>
            </li>
          {/each}
        </ul>
      </div>
    {/if}
  {/if}
</div>
