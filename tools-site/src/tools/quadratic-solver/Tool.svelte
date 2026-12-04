<script lang="ts">
  import NumberInput from '../../components/NumberInput.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum, fmtSig } from '../../lib/num';
  import { solve } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, { a: '1', b: '-3', c: '2' });

  const a = $derived(parseNum(s.a));
  const b = $derived(parseNum(s.b));
  const c = $derived(parseNum(s.c));
  const sol = $derived(solve(a, b, c));
  const f = (n: number) => fmtSig(n, 10);

  const equation = $derived.by(() => {
    if (![a, b, c].every(Number.isFinite)) return '';
    const parts: string[] = [];
    for (const [k, v] of [[a, 'x²'], [b, 'x'], [c, '']] as [number, string][]) {
      if (k === 0) continue;
      const mag = Math.abs(k) === 1 && v ? '' : f(Math.abs(k));
      parts.push(`${parts.length ? (k < 0 ? ' − ' : ' + ') : k < 0 ? '−' : ''}${mag}${v}`);
    }
    return `${parts.join('') || '0'} = 0`;
  });

  const rootsText = $derived.by(() => {
    if (sol.kind !== 'quadratic') return '';
    const r = sol.roots;
    if (r[0].im) return `x = ${f(r[0].re)} ± ${f(Math.abs(r[0].im))}i`;
    return r.length === 1 ? `x = ${f(r[0].re)} (double root)` : `x₁ = ${f(r[0].re)}, x₂ = ${f(r[1].re)}`;
  });

  // Small SVG plot around the vertex, wide enough to show the real roots.
  const W = 320, H = 180, P = 10;
  const plot = $derived.by(() => {
    if (sol.kind !== 'quadratic') return null;
    const [h, k] = sol.vertex;
    const real = sol.roots.filter((r) => r.im === 0).map((r) => r.re);
    let w = real.length ? Math.max(...real.map((x) => Math.abs(x - h))) * 1.6 : 0;
    if (!(w > 0)) w = Math.sqrt((3 * Math.max(Math.abs(k), 1)) / Math.abs(a));
    const x0 = h - w, x1 = h + w, y = (x: number) => a * x * x + b * x + c;
    const xs = Array.from({ length: 65 }, (_, i) => x0 + ((x1 - x0) * i) / 64);
    const ys = xs.map(y);
    const y0 = Math.min(0, ...ys), y1 = Math.max(0, ...ys);
    if (![x0, x1, y0, y1].every(Number.isFinite) || y1 === y0) return null;
    const sx = (x: number) => P + ((x - x0) / (x1 - x0)) * (W - 2 * P);
    const sy = (v: number) => H - P - ((v - y0) / (y1 - y0)) * (H - 2 * P);
    return {
      d: xs.map((x, i) => `${i ? 'L' : 'M'}${sx(x).toFixed(1)} ${sy(ys[i]).toFixed(1)}`).join(''),
      xAxis: sy(0), yAxis: x0 <= 0 && x1 >= 0 ? sx(0) : null,
      roots: real.map((x) => sx(x)), vertex: [sx(h), sy(k)],
    };
  });
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <p class="text-sm text-fg-2">ax² + bx + c = 0</p>
    <div class="grid grid-cols-3 gap-3">
      <NumberInput label="a" bind:value={s.a} />
      <NumberInput label="b" bind:value={s.b} />
      <NumberInput label="c" bind:value={s.c} />
    </div>
    {#if equation}<p class="font-mono text-sm break-words">{equation}</p>{/if}
  </div>

  <div class="grid gap-4 min-w-0">
    {#if sol.kind === 'quadratic'}
      <ResultCard label="Roots" value={rootsText} size="md" tone="primary" copy={sol.roots.map((r) => (r.im ? `${r.re}${r.im < 0 ? '-' : '+'}${Math.abs(r.im)}i` : String(r.re))).join(', ')}
        sub={sol.exact ? `Exact: x = ${sol.exact.join(', ')}` : ''} />
      <div class="grid grid-cols-2 gap-3">
        <ResultCard size="sm" label="Discriminant b² − 4ac" value={f(sol.disc)} copy={String(sol.disc)}
          sub={sol.disc > 0 ? 'Positive: two real roots' : sol.disc === 0 ? 'Zero: one double root' : 'Negative: two complex roots'} />
        <ResultCard size="sm" label="Vertex" value="({f(sol.vertex[0])}, {f(sol.vertex[1])})" copy={null}
          sub={a > 0 ? 'Minimum point' : 'Maximum point'} />
        <ResultCard size="sm" label="Axis of symmetry" value="x = {f(sol.vertex[0])}" copy={null} />
        <ResultCard size="sm" label="y-intercept" value="(0, {f(c)})" copy={null} />
      </div>
      {#if plot}
        <figure class="card p-4">
          <svg viewBox="0 0 {W} {H}" class="w-full h-auto" role="img" aria-label="Graph of y = {equation.replace(' = 0', '')}">
            <line x1="0" x2={W} y1={plot.xAxis} y2={plot.xAxis} stroke="currentColor" class="text-line-strong" stroke-width="1" />
            {#if plot.yAxis !== null}<line x1={plot.yAxis} x2={plot.yAxis} y1="0" y2={H} stroke="currentColor" class="text-line-strong" stroke-width="1" />{/if}
            <path d={plot.d} fill="none" stroke="currentColor" class="text-primary" stroke-width="2" />
            {#each plot.roots as x, i (i)}<circle cx={x} cy={plot.xAxis} r="4" fill="currentColor" class="text-primary" />{/each}
            <circle cx={plot.vertex[0]} cy={plot.vertex[1]} r="4" fill="none" stroke="currentColor" class="text-fg-2" stroke-width="2" />
          </svg>
          <figcaption class="hint mt-2">Filled dots: real roots. Ring: vertex.</figcaption>
        </figure>
      {/if}
    {:else if sol.kind === 'linear'}
      <ResultCard label="Root (linear, since a = 0)" value="x = {f(sol.root)}" tone="primary" copy={String(sol.root)} sub="bx + c = 0 gives x = −c / b" />
    {:else if sol.kind === 'none'}
      <div class="card p-5 text-fg-2" role="status">With a = b = 0 and c ≠ 0 the equation has no solution.</div>
    {:else if sol.kind === 'all'}
      <div class="card p-5 text-fg-2" role="status">With a = b = c = 0 every x is a solution.</div>
    {:else}
      <div class="card p-5 text-fg-2" role="status">{sol.error}</div>
    {/if}
  </div>
</div>
