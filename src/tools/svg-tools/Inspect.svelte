<script lang="ts">
  // Inspect panel: size, element counts and safety checks. Loaded when the panel is shown.
  import ResultCard from '../../components/ResultCard.svelte';
  import DataTable from '../../components/DataTable.svelte';
  import { baseName, fmtBytes } from '../../lib/files';
  import { fmt, fmtInt } from '../../lib/num';
  import { iCheck, iX } from '../../lib/icons';
  import { inspect } from './logic';
  import type { El } from './parse';

  let { svg, bytes, fileName }: { svg: El; bytes: number; fileName: string } = $props();
  const base = $derived(fileName ? baseName(fileName) : 'image');
  const info = $derived(inspect(svg));
  const dims = (w: number, h: number) => `${fmt(w, { max: 2 })} × ${fmt(h, { max: 2 })}`;
</script>

<div class="grid gap-4 min-w-0">
  <div class="grid grid-cols-2 gap-3">
    <ResultCard size="sm" tone="primary" label="Size" value="{dims(info.size.w, info.size.h)} px" copy={null}
      sub={info.size.from === 'viewBox' ? 'From the viewBox' : info.size.from === 'default' ? 'No size set (300 × 150)' : (fileName || 'From width and height')} />
    <ResultCard size="sm" label="Elements" value={fmtInt(info.total)} copy={null} sub={fmtBytes(bytes)} />
    <ResultCard size="sm" label="viewBox" value={info.viewBox ?? 'None'} copy={info.viewBox} />
    <ResultCard size="sm" label="width × height" value="{info.width ?? 'auto'} × {info.height ?? 'auto'}" copy={null} />
  </div>
  <div class="card p-5 grid gap-2">
    <p class="text-sm font-semibold">Safety checks</p>
    <ul class="grid gap-2 text-sm">
      {#each [
        { ok: !info.scripts, yes: 'No scripts', no: `${info.scripts} script ${info.scripts === 1 ? 'element' : 'elements'}`, list: [] },
        { ok: !info.handlers.length, yes: 'No event handlers', no: 'Event handlers', list: info.handlers },
        { ok: !info.externalRefs.length, yes: 'No external references', no: 'External references (not loaded when shown as an image)', list: info.externalRefs },
        { ok: !info.foreignObjects, yes: 'No foreignObject', no: `${info.foreignObjects} foreignObject (HTML inside SVG)`, list: [] },
      ] as c (c.yes)}
        <li class="flex gap-2">
          <span class="text-[16px] flex mt-0.5 {c.ok ? 'text-success' : 'text-danger'}" aria-hidden="true">{@html c.ok ? iCheck : iX}</span>
          <span class="min-w-0">
            {c.ok ? c.yes : c.no}
            {#if !c.ok && c.list.length}<span class="block text-fg-2 font-mono text-xs break-all">{c.list.slice(0, 20).join(' · ')}{c.list.length > 20 ? ` · and ${c.list.length - 20} more` : ''}</span>{/if}
          </span>
        </li>
      {/each}
    </ul>
    {#if info.embeddedImages}<p class="hint">{info.embeddedImages} embedded {info.embeddedImages === 1 ? 'image' : 'images'} (data: URLs).</p>{/if}
    {#if info.scripts || info.handlers.length}<p class="hint">The Optimise tab removes scripts and event handlers.</p>{/if}
  </div>
  <DataTable caption="Elements by tag" columns={[{ key: 'tag', label: 'Tag' }, { key: 'count', label: 'Count', align: 'right' }]}
    rows={info.elements.map((e) => ({ tag: e.tag, count: fmtInt(e.count) }))} csvRows={info.elements} filename="{base}-elements.csv" maxHeight="20rem" />
</div>
