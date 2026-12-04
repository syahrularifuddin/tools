<script lang="ts">
  // Own SVG charts: bar/histogram (columns), line, scatter and pie. Values are listed below for screen readers.
  import { ticks, type ChartKind } from './chart';
  import { fmt } from '../../lib/num';

  let { kind, labels = [], values = [], points = [], xName, yName, label }: {
    kind: ChartKind; labels?: string[]; values?: number[]; points?: { x: number; y: number }[];
    xName: string; yName: string; label: string;
  } = $props();

  let width = $state(640);
  const H = 300, pad = { l: 56, r: 12, t: 12, b: 44 };
  const colors = ['var(--color-chart-1)', 'var(--color-chart-2)', 'var(--color-chart-3)'];
  const f = (n: number) => fmt(n, { max: 4, compact: Math.abs(n) >= 1e6 });

  const yVals = $derived(kind === 'scatter' ? points.map((p) => p.y) : values);
  const yT = $derived.by(() => {
    let lo = Infinity, hi = -Infinity;
    for (const v of yVals) { if (v < lo) lo = v; if (v > hi) hi = v; }
    if (kind !== 'scatter' && kind !== 'line') lo = Math.min(0, lo);
    return ticks(lo, hi);
  });
  const xT = $derived.by(() => {
    let lo = Infinity, hi = -Infinity;
    for (const p of points) { if (p.x < lo) lo = p.x; if (p.x > hi) hi = p.x; }
    return ticks(lo, hi);
  });
  const w = $derived(Math.max(200, width));
  const iw = $derived(w - pad.l - pad.r), ih = H - pad.t - pad.b;
  const y = (v: number) => pad.t + ih * (1 - (v - yT[0]) / (yT[yT.length - 1] - yT[0] || 1));
  const xs = (v: number) => pad.l + iw * ((v - xT[0]) / (xT[xT.length - 1] - xT[0] || 1));
  const n = $derived(labels.length);
  const band = $derived(iw / Math.max(1, n));
  const xi = (i: number) => (kind === 'line' ? pad.l + (n <= 1 ? iw / 2 : (i / (n - 1)) * iw) : pad.l + band * (i + 0.5));
  const every = $derived(Math.max(1, Math.ceil(n / Math.max(1, Math.floor(iw / 64)))));
  const short = (s: string) => (s.length > 10 ? `${s.slice(0, 9)}…` : s);

  const total = $derived(values.reduce((a, b) => a + Math.max(0, b), 0));
  const slices = $derived.by(() => {
    let a = -Math.PI / 2;
    return values.map((v, i) => {
      const span = total ? (Math.max(0, v) / total) * Math.PI * 2 : 0;
      const s = { a0: a, a1: a + span, i, color: colors[i % 3], opacity: 1 - Math.floor(i / 3) * 0.28 };
      a += span;
      return s;
    });
  });
  const R = $derived(Math.min(w / 2 - 16, H / 2 - 16));
  const arc = (a0: number, a1: number) => {
    const cx = w / 2, cy = H / 2;
    if (a1 - a0 >= Math.PI * 2 - 1e-9) return `M${cx - R},${cy}a${R},${R} 0 1,0 ${2 * R},0a${R},${R} 0 1,0 ${-2 * R},0`;
    const p = (a: number) => `${(cx + R * Math.cos(a)).toFixed(2)},${(cy + R * Math.sin(a)).toFixed(2)}`;
    return `M${cx},${cy}L${p(a0)}A${R},${R} 0 ${a1 - a0 > Math.PI ? 1 : 0},1 ${p(a1)}Z`;
  };
  const linePath = $derived(values.map((v, i) => `${i ? 'L' : 'M'}${xi(i).toFixed(1)},${y(v).toFixed(1)}`).join(''));
</script>

<figure class="min-w-0" bind:clientWidth={width}>
  <svg viewBox="0 0 {w} {H}" width="100%" height={H} role="img" aria-label={label} class="block">
    {#if kind === 'pie'}
      {#each slices as s (s.i)}
        {#if s.a1 > s.a0}<path d={arc(s.a0, s.a1)} fill={s.color} fill-opacity={s.opacity} stroke="var(--color-surface)" stroke-width="1.5" />{/if}
      {/each}
    {:else}
      {#each yT as t (t)}
        <line x1={pad.l} x2={w - pad.r} y1={y(t)} y2={y(t)} stroke="var(--color-line)" />
        <text x={pad.l - 8} y={y(t)} dy="0.32em" text-anchor="end" class="fill-fg-3 text-[11px] tabular">{f(t)}</text>
      {/each}
      {#if kind === 'scatter'}
        {#each xT as t (t)}
          <text x={xs(t)} y={H - pad.b + 16} text-anchor="middle" class="fill-fg-3 text-[11px] tabular">{f(t)}</text>
        {/each}
        {#each points as p, i (i)}<circle cx={xs(p.x)} cy={y(p.y)} r="3.5" fill="var(--color-chart-1)" fill-opacity="0.6" />{/each}
      {:else}
        {#each labels as l, i (i)}
          {#if i % every === 0}<text x={xi(i)} y={H - pad.b + 16} text-anchor="middle" class="fill-fg-3 text-[11px]">{short(l)}</text>{/if}
        {/each}
        {#if kind === 'line'}
          <path d={linePath} fill="none" stroke="var(--color-chart-1)" stroke-width="2" stroke-linejoin="round" />
          {#if n <= 60}{#each values as v, i (i)}<circle cx={xi(i)} cy={y(v)} r="3" fill="var(--color-surface)" stroke="var(--color-chart-1)" stroke-width="2" />{/each}{/if}
        {:else}
          {#each values as v, i (i)}
            {@const bw = Math.max(1, band * (kind === 'histogram' ? 0.96 : 0.7))}
            <rect x={xi(i) - bw / 2} width={bw} y={Math.min(y(v), y(Math.max(0, yT[0])))} height={Math.abs(y(v) - y(Math.max(0, yT[0])))} rx="2" fill="var(--color-chart-1)" />
          {/each}
        {/if}
      {/if}
      <text x={pad.l + iw / 2} y={H - 6} text-anchor="middle" class="fill-fg-2 text-[12px]">{xName}</text>
    {/if}
  </svg>
  <figcaption class="mt-3 text-[13px] text-fg-2">
    {#if kind === 'pie'}
      <ul class="grid gap-1 sm:grid-cols-2">
        {#each slices as s (s.i)}
          <li class="flex items-center gap-2 min-w-0"><span class="h-2.5 w-2.5 shrink-0 rounded-sm" style:background={s.color} style:opacity={s.opacity}></span>
            <span class="truncate">{labels[s.i]}</span><span class="ml-auto pl-2 tabular font-medium text-fg">{f(values[s.i])} ({total ? fmt((Math.max(0, values[s.i]) / total) * 100, { max: 1 }) : 0}%)</span></li>
        {/each}
      </ul>
    {:else if kind === 'scatter'}
      {points.length.toLocaleString('en')} points · x: {xName} · y: {yName}
    {:else}
      <!-- svelte-ignore a11y_no_noninteractive_tabindex (keyboard users must be able to scroll it) -->
      <details>
        <summary class="cursor-pointer pointer-coarse:py-2.5">y: {yName} · {n} {kind === 'histogram' ? 'bins' : 'points'} · show values</summary>
        <ul class="mt-2 grid gap-0.5 sm:grid-cols-2 max-h-48 overflow-auto" tabindex="0" aria-label="Chart values">
          {#each labels as l, i (i)}<li class="flex gap-2"><span class="truncate">{l}</span><span class="ml-auto tabular text-fg">{f(values[i])}</span></li>{/each}
        </ul>
      </details>
    {/if}
  </figcaption>
</figure>
