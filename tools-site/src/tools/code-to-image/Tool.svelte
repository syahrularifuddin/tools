<script lang="ts">
  import TextField from '../../components/TextField.svelte';
  import NumberInput from '../../components/NumberInput.svelte';
  import Select from '../../components/Select.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum, fmtInt } from '../../lib/num';
  import { fmtBytes, canvasToBlob } from '../../lib/files';
  import { downloadBlob } from '../../lib/download';
  import { iDownload } from '../../lib/icons';
  import { LOOKS, gradientLine, FONTS } from '../social-image-maker/logic';
  import { LANGS, THEMES, MONO, tokenize, toLines, prepare, validate, frame } from './logic';

  let { slug }: { slug: string } = $props();
  const SAMPLE = `// Sum the prices in a cart
interface Item { name: string; price: number; qty: number }

export function total(items: Item[]): number {
  return items.reduce((sum, i) => sum + i.price * i.qty, 0);
}

console.log(total([{ name: "Tea", price: 4.5, qty: 2 }])); // 9`;
  const s = toolState(slug, {
    code: SAMPLE, lang: 'typescript', theme: 'night', backdrop: 'ocean', title: 'cart.ts',
    fontSize: '18', padding: '48', tab: '2', lineNumbers: true, chrome: true, scale: '2',
  });

  const tab = $derived(Number(s.tab) || 2);
  const code = $derived(prepare(s.code, tab));
  const error = $derived(validate(code));
  const lines = $derived(error ? [] : toLines(tokenize(code, s.lang)));
  const fs = $derived(Math.min(40, Math.max(10, Math.round(parseNum(s.fontSize)) || 18)));
  const pad = $derived(Math.min(160, Math.max(0, Math.round(parseNum(s.padding)) || 0)));
  const theme = $derived(THEMES.find((t) => t.id === s.theme) ?? THEMES[0]);

  let canvas = $state<HTMLCanvasElement>();
  let out = $state<Blob | null>(null);
  let px = $state({ w: 0, h: 0 });

  $effect(() => {
    if (!canvas || error) { out = null; return; }
    const c = canvas, ctx = c.getContext('2d')!;
    const font = `${fs}px ${MONO}`;
    ctx.font = font;
    const codeW = Math.max(fs * 10, ...lines.map((l) => ctx.measureText(l.map((t) => t.v).join('')).width));
    const f = frame({ codeW, lines: lines.length, fontSize: fs, lineNumbers: s.lineNumbers, chrome: s.chrome, padding: pad, digitW: ctx.measureText('0').width });
    // Keep the bitmap within what browsers can allocate (16k per side, ~64 MP).
    const k = Math.max(0.25, Math.min(Number(s.scale) || 1, 16000 / f.w, 16000 / f.h, Math.sqrt(64e6 / (f.w * f.h))));
    c.width = Math.round(f.w * k); c.height = Math.round(f.h * k);
    px = { w: c.width, h: c.height };
    ctx.setTransform(k, 0, 0, k, 0, 0);
    ctx.clearRect(0, 0, f.w, f.h);

    const look = LOOKS.find((l) => l.id === s.backdrop);
    if (look) {
      const g = gradientLine(f.w, f.h, 135);
      const grad = ctx.createLinearGradient(g.x0, g.y0, g.x1, g.y1);
      grad.addColorStop(0, look.bg1); grad.addColorStop(1, look.bg2);
      ctx.fillStyle = grad; ctx.fillRect(0, 0, f.w, f.h);
    }
    const radius = pad ? 12 : 0;
    ctx.save();
    if (look && pad) { ctx.shadowColor = 'rgba(0,0,0,0.35)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 16; }
    ctx.fillStyle = theme.bg;
    ctx.beginPath(); ctx.roundRect(pad, pad, f.winW, f.winH, radius); ctx.fill();
    ctx.restore();

    if (s.chrome) {
      ctx.fillStyle = theme.chrome;
      ctx.beginPath(); ctx.roundRect(pad, pad, f.winW, f.bar, [radius, radius, 0, 0]); ctx.fill();
      const r = fs * 0.32;
      ['#ff5f57', '#febc2e', '#28c840'].forEach((col, i) => {
        ctx.fillStyle = col; ctx.beginPath(); ctx.arc(pad + f.inner + r + i * r * 3.2, pad + f.bar / 2, r, 0, Math.PI * 2); ctx.fill();
      });
      if (s.title.trim()) {
        ctx.font = `500 ${Math.round(fs * 0.8)}px ${FONTS.sans}`;
        ctx.fillStyle = theme.gutter; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(s.title.trim(), pad + f.winW / 2, pad + f.bar / 2, Math.max(10, f.winW - fs * 8));
      }
    }

    ctx.font = font; ctx.textBaseline = 'middle';
    const x0 = pad + f.inner + f.gutter, y0 = pad + f.bar + f.inner;
    lines.forEach((line, n) => {
      const y = y0 + n * f.lineH + f.lineH / 2;
      if (s.lineNumbers) {
        ctx.textAlign = 'right'; ctx.fillStyle = theme.gutter;
        ctx.fillText(String(n + 1), x0 - fs * 0.8, y);
      }
      ctx.textAlign = 'left';
      let x = x0;
      for (const t of line) { ctx.fillStyle = theme.colors[t.t]; ctx.fillText(t.v, x, y); x += ctx.measureText(t.v).width; }
    });

    out = null;
    const timer = setTimeout(() => canvasToBlob(c).then((b) => (out = b)), 250);
    return () => clearTimeout(timer);
  });
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="grid gap-4 min-w-0">
    <div class="card p-5 grid gap-4">
      <TextField label="Code" bind:value={s.code} rows={12} mono error={error && s.code.trim() ? error : ''} />
      <div class="grid grid-cols-2 gap-3">
        <Select label="Language" bind:value={s.lang} options={Object.entries(LANGS).map(([value, l]) => ({ value, label: l.label }))} />
        <Select label="Theme" bind:value={s.theme} options={THEMES.map((t) => ({ value: t.id, label: `${t.label} (${t.dark ? 'dark' : 'light'})` }))} />
      </div>
    </div>
    <details class="card" open>
      <summary class="flex items-center px-5 min-h-12 font-semibold text-sm cursor-pointer">Frame</summary>
      <div class="px-5 pb-5 grid gap-4">
        <Select label="Backdrop" bind:value={s.backdrop} options={[...LOOKS.map((l) => ({ value: l.id, label: `${l.label} gradient` })), { value: 'none', label: 'None (transparent)' }]} />
        <div class="grid grid-cols-2 gap-3">
          <NumberInput label="Font size" bind:value={s.fontSize} suffix="px" integer min={10} max={40} />
          <NumberInput label="Padding" bind:value={s.padding} suffix="px" integer min={0} max={160} />
        </div>
        <Toggle label="Window bar" bind:checked={s.chrome} />
        {#if s.chrome}<TextField label="Window title" bind:value={s.title} placeholder="file name" />{/if}
        <Toggle label="Line numbers" bind:checked={s.lineNumbers} />
        <div class="flex flex-wrap gap-x-6 gap-y-4">
          <Segmented label="Tab width" bind:value={s.tab} options={['2', '4', '8']} />
          <Segmented label="Export scale" bind:value={s.scale} options={[{ value: '1', label: '1×' }, { value: '2', label: '2×' }, { value: '3', label: '3×' }]} />
        </div>
      </div>
    </details>
  </div>

  <div class="grid gap-4 min-w-0 lg:sticky lg:top-20">
    {#if error}<div class="card p-5 text-fg-2" role="status">{error}</div>{/if}
    <div class="card p-3 overflow-auto {error ? 'hidden' : ''}">
      <canvas bind:this={canvas} class="block mx-auto max-w-full h-auto" role="img" aria-label="Image of the code, {LANGS[s.lang]?.label ?? 'plain text'}"></canvas>
    </div>
    {#if !error}
      <ResultCard tone="primary" label="code.png" value={out ? fmtBytes(out.size) : 'Rendering…'} copy={null}
        sub="{fmtInt(lines.length)} {lines.length === 1 ? 'line' : 'lines'} · {px.w} × {px.h} px">
        <button type="button" class="btn btn-primary mt-3" disabled={!out} onclick={() => out && downloadBlob(out, 'code.png')}>
          <span class="text-[18px] flex">{@html iDownload}</span>Download PNG
        </button>
      </ResultCard>
    {/if}
  </div>
</div>
