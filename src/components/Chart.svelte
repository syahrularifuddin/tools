<script lang="ts">
  // Hand-written SVG line/area chart. No chart library.
  // series: one array of values per series, all the same length as xLabels.
  type Series = { label: string; values: number[]; color?: string };
  let { series, xLabels, yFormat = (n: number) => String(n), label, stacked = false, height = 240 }: {
    series: Series[]; xLabels: string[]; yFormat?: (n: number) => string; label: string; stacked?: boolean; height?: number;
  } = $props();

  let width = $state(640);
  let hover = $state<number | null>(null);
  const pad = { l: 64, r: 12, t: 12, b: 28 };
  const colors = ['var(--color-chart-1)', 'var(--color-chart-2)', 'var(--color-chart-3)'];

  // Stacked: each series is drawn on top of the previous ones.
  const layers = $derived.by(() => {
    const base = new Array(xLabels.length).fill(0);
    return series.map((s, i) => {
      const lo = stacked ? base.slice() : new Array(xLabels.length).fill(0);
      const hi = s.values.map((v, j) => (stacked ? (base[j] += v) : v));
      return { ...s, color: s.color ?? colors[i % colors.length], lo, hi };
    });
  });

  function niceStep(range: number, ticks: number) {
    const raw = range / ticks;
    const mag = 10 ** Math.floor(Math.log10(raw || 1));
    const n = raw / mag;
    return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * mag;
  }
  const yMax = $derived.by(() => {
    const m = Math.max(0, ...layers.flatMap((l) => l.hi.filter(Number.isFinite)));
    const step = niceStep(m, 4);
    return Math.max(step, Math.ceil(m / step) * step);
  });
  const yTicks = $derived.by(() => {
    const step = niceStep(yMax, 4);
    const t: number[] = [];
    for (let v = 0; v <= yMax + step / 2; v += step) t.push(v);
    return t;
  });
  const n = $derived(xLabels.length);
  const x = (i: number) => pad.l + (n <= 1 ? 0 : (i / (n - 1)) * (width - pad.l - pad.r));
  const y = (v: number) => pad.t + (1 - v / yMax) * (height - pad.t - pad.b);
  const line = (vals: number[]) => vals.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join('');
  const area = (lo: number[], hi: number[]) =>
    `${line(hi)}L${lo.map((v, i) => [i, v] as const).reverse().map(([i, v]) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join('L')}Z`;
  const xEvery = $derived(Math.max(1, Math.ceil(n / Math.max(2, Math.floor(width / 70)))));

  function move(e: PointerEvent) {
    const r = (e.currentTarget as SVGElement).getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * width;
    hover = Math.max(0, Math.min(n - 1, Math.round(((px - pad.l) / (width - pad.l - pad.r)) * (n - 1))));
  }
</script>

<figure class="relative" bind:clientWidth={width}>
  <svg viewBox="0 0 {width} {height}" width="100%" {height} role="img" aria-label={label}
    onpointermove={move} onpointerleave={() => (hover = null)} class="block overflow-visible touch-pan-y">
    {#each yTicks as t (t)}
      <line x1={pad.l} x2={width - pad.r} y1={y(t)} y2={y(t)} stroke="var(--color-line)" />
      <text x={pad.l - 8} y={y(t)} dy="0.32em" text-anchor="end" class="fill-fg-3 text-[11px] tabular">{yFormat(t)}</text>
    {/each}
    {#each xLabels as l, i (i)}
      {#if i % xEvery === 0 || i === n - 1}
        <text x={x(i)} y={height - 8} text-anchor="middle" class="fill-fg-3 text-[11px] tabular">{l}</text>
      {/if}
    {/each}
    {#each layers as s (s.label)}
      <path d={area(s.lo, s.hi)} fill={s.color} opacity="0.14" />
      <path d={line(s.hi)} fill="none" stroke={s.color} stroke-width="2" stroke-linejoin="round" />
    {/each}
    {#if hover !== null}
      <line x1={x(hover)} x2={x(hover)} y1={pad.t} y2={height - pad.b} stroke="var(--color-line-strong)" stroke-dasharray="3 3" />
      {#each layers as s (s.label)}<circle cx={x(hover)} cy={y(s.hi[hover])} r="4" fill="var(--color-surface)" stroke={s.color} stroke-width="2" />{/each}
    {/if}
  </svg>
  {#if hover !== null}
    <div class="pointer-events-none absolute top-2 z-10 card shadow-pop px-3 py-2 text-[13px] min-w-36"
      style:left="{Math.min(x(hover) + 12, width - 180)}px">
      <p class="font-semibold mb-1">{xLabels[hover]}</p>
      {#each layers.toReversed() as s (s.label)}
        <p class="flex items-center gap-2"><span class="h-2 w-2 rounded-full" style:background={s.color}></span>{s.label}<span class="ml-auto pl-3 font-medium tabular">{yFormat(s.values[hover])}</span></p>
      {/each}
    </div>
  {/if}
  <figcaption class="flex flex-wrap gap-4 mt-2 text-[13px] text-fg-2">
    {#each layers as s (s.label)}<span class="flex items-center gap-2"><span class="h-2.5 w-2.5 rounded-sm" style:background={s.color}></span>{s.label}</span>{/each}
  </figcaption>
</figure>
