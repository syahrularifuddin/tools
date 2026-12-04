<script lang="ts">
  import { onMount } from 'svelte';
  import NumberInput from '../../components/NumberInput.svelte';
  import Select from '../../components/Select.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import CopyButton from '../../components/CopyButton.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum, fmtSig } from '../../lib/num';
  import { getSettings } from '../../lib/storage';
  import { currentHash } from '../../lib/url';
  import { iSwap } from '../../lib/icons';
  import { families, familyById, unitIn, convert, belowAbsoluteZero, type Family } from './logic';

  // `family` set = preset page (e.g. length-converter) locked to one family.
  let { slug, family: fixed = '' }: { slug: string; family?: string } = $props();
  const start = familyById[fixed || 'length'];

  const s = toolState(slug, { family: start.id, v: '1', from: start.defaultFrom, to: start.defaultTo });
  const fam: Family = $derived(familyById[fixed || s.family] ?? start);

  // Keep units valid when the family changes (or a link carries stale ids).
  $effect(() => {
    if (!unitIn(fam, s.from)) s.from = fam.defaultFrom;
    if (!unitIn(fam, s.to)) s.to = fam.defaultTo;
  });

  onMount(() => {
    if (getSettings().units === 'imperial' && !currentHash() && fam.imperialFrom && s.from === fam.defaultFrom && s.to === fam.defaultTo) {
      s.from = fam.imperialFrom;
      s.to = fam.imperialTo ?? s.to;
    }
  });

  const v = $derived(parseNum(s.v));
  const err = $derived(Number.isFinite(v) && belowAbsoluteZero(fam, s.from, v) ? 'Below absolute zero (−273.15 °C)' : '');
  const out = $derived(Number.isFinite(v) && !err ? convert(fam, s.from, s.to, v) : NaN);
  const fromU = $derived(unitIn(fam, s.from));
  const toU = $derived(unitIn(fam, s.to));

  const groups = $derived.by(() => {
    const gs = new Map<string, { value: string; label: string }[]>();
    for (const u of fam.units) {
      const g = u.group ?? '';
      if (!gs.has(g)) gs.set(g, []);
      gs.get(g)!.push({ value: u.id, label: `${u.name} (${u.symbol})` });
    }
    return [...gs].map(([label, options]) => ({ label: label || fam.name, options }));
  });
  const grouped = $derived(groups.length > 1);
  const all = $derived(Number.isFinite(v) && !err ? fam.units.map((u) => ({ u, val: convert(fam, s.from, u.id, v) })) : []);
  // Families where every unit has a group (data: bits / SI / binary) list results in sections.
  const sections = $derived(fam.units.every((u) => u.group)
    ? [...new Set(all.map((x) => x.u.group as string))].map((g) => ({ g, rows: all.filter((x) => x.u.group === g) }))
    : [{ g: '', rows: all }]);

  function swap() { [s.from, s.to] = [s.to, s.from]; }
</script>

<div class="grid gap-6">
  {#if !fixed}
    <div role="group" aria-label="Measurement" class="flex gap-2 overflow-x-auto pb-1 -mx-4 px-4 sm:mx-0 sm:px-0 sm:flex-wrap">
      {#each families as f (f.id)}
        <button type="button" class="chip shrink-0" aria-pressed={s.family === f.id} onclick={() => (s.family = f.id)}>{f.name}</button>
      {/each}
    </div>
  {/if}

  <div class="card p-5 grid gap-4 sm:grid-cols-[1fr_1fr_auto_1fr] sm:items-end">
    <NumberInput label="Value" bind:value={s.v} error={err} />
    {#if grouped}
      <Select label="From" bind:value={s.from} groups={groups} />
    {:else}
      <Select label="From" bind:value={s.from} options={groups[0]?.options ?? []} />
    {/if}
    <button type="button" class="btn btn-icon justify-self-start sm:mb-0" onclick={swap} aria-label="Swap units" title="Swap units"><span class="text-[18px] flex">{@html iSwap}</span></button>
    {#if grouped}
      <Select label="To" bind:value={s.to} groups={groups} />
    {:else}
      <Select label="To" bind:value={s.to} options={groups[0]?.options ?? []} />
    {/if}
  </div>

  <ResultCard label="{fromU?.name ?? ''} to {toU?.name ?? ''}" tone="primary"
    value={Number.isFinite(out) ? `${fmtSig(out, 12)} ${toU?.symbol ?? ''}` : '—'}
    copy={Number.isFinite(out) ? String(out) : null}
    sub={Number.isFinite(out) ? `${fmtSig(v, 12)} ${fromU?.symbol ?? ''} = ${fmtSig(out, 12)} ${toU?.symbol ?? ''}` : 'Enter a value to convert'} />

  {#if fam.id === 'data'}
    <div class="card p-4 text-[13px] text-fg-2 grid gap-1.5">
      <p><strong class="text-fg">Decimal (SI)</strong>: kB, MB, GB, TB step by 1000. Drive makers and network speeds use them.</p>
      <p><strong class="text-fg">Binary (IEC)</strong>: KiB, MiB, GiB, TiB step by 1024. RAM and many operating systems use them, often still labelled "GB", which is why a 500 GB drive shows as about 465 GiB.</p>
      <p><strong class="text-fg">Bits vs bytes</strong>: 1 byte = 8 bits. Speeds are quoted in bits (Mbit/s), file sizes in bytes (MB).</p>
    </div>
  {/if}

  {#if all.length}
    <section aria-labelledby="all-units-h">
      <h2 id="all-units-h" class="text-sm font-semibold mb-2">{fmtSig(v, 12)} {fromU?.symbol} in every {fam.name.toLowerCase()} unit</h2>
      <div class="grid gap-3">
        {#each sections as sec (sec.g)}
          <div>
            {#if sec.g}<h3 class="eyebrow mb-1.5">{sec.g}</h3>{/if}
            <ul class="card divide-y divide-line">
              {#each sec.rows as { u, val } (u.id)}
                <li class="flex items-center gap-3 px-4 py-2 min-h-12 {u.id === s.to ? 'bg-tint' : ''}">
                  <span class="flex-1 min-w-0 text-sm text-fg-2 truncate">{u.name}{#if u.group && !sec.g && !u.name.includes(u.group)}<span class="text-fg-3"> · {u.group}</span>{/if}</span>
                  <span class="font-medium tabular text-right break-all">{fmtSig(val, 12)} <span class="text-fg-3 font-normal">{u.symbol}</span></span>
                  <CopyButton text={String(val)} iconOnly label="Copy {u.name}" />
                </li>
              {/each}
            </ul>
          </div>
        {/each}
      </div>
    </section>
  {/if}
</div>
