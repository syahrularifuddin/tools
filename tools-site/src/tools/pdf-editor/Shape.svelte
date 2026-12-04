<script lang="ts">
  // One overlay object drawn over the page preview, in view points (the SVG viewBox is the page).
  import BlobImg from '../../components/BlobImg.svelte';
  import { ASCENT, FONT_CSS, HIGHLIGHT_ALPHA, LINE_HEIGHT, NOTE_PAD, arrowHead, pathOf, penPoints, toPercent, type Obj, type Size } from './logic';

  let { o, view, lines = [], blob = null }: { o: Obj; view: Size; lines?: string[]; blob?: Blob | null } = $props();
  const size = $derived(o.size ?? 12);
  const pad = $derived(o.kind === 'note' ? NOTE_PAD : 0);
</script>

{#if o.kind === 'image' || o.kind === 'signature'}
  {@const p = toPercent(o, view)}
  <div class="absolute pointer-events-none" style:left={p.left} style:top={p.top} style:width={p.width} style:height={p.height}>
    {#if blob}<BlobImg {blob} alt="" class="block w-full h-full" />{/if}
  </div>
{:else}
  <svg class="absolute inset-0 w-full h-full overflow-visible pointer-events-none" viewBox="0 0 {view.width} {view.height}"
    preserveAspectRatio="none" aria-hidden="true" style:mix-blend-mode={o.kind === 'highlight' ? 'multiply' : undefined}>
    {#if o.kind === 'rect'}
      <rect x={o.x} y={o.y} width={o.w} height={o.h} fill="none" stroke={o.color} stroke-width={o.width} />
    {:else if o.kind === 'whiteout'}
      <rect x={o.x} y={o.y} width={o.w} height={o.h} fill="#ffffff" stroke="#9aa0a8" stroke-width="1" stroke-dasharray="3 3" vector-effect="non-scaling-stroke" />
    {:else if o.kind === 'highlight'}
      <rect x={o.x} y={o.y} width={o.w} height={o.h} fill={o.color} fill-opacity={HIGHLIGHT_ALPHA} />
    {:else if o.kind === 'underline' || o.kind === 'strike'}
      {@const y = o.kind === 'strike' ? o.y + o.h / 2 : o.y + o.h - o.width / 2}
      <line x1={o.x} y1={y} x2={o.x + o.w} y2={y} stroke={o.color} stroke-width={o.width} />
    {:else if o.kind === 'ellipse'}
      <ellipse cx={o.x + o.w / 2} cy={o.y + o.h / 2} rx={o.w / 2} ry={o.h / 2} fill="none" stroke={o.color} stroke-width={o.width} />
    {:else if o.kind === 'line' || o.kind === 'arrow'}
      <line x1={o.x} y1={o.y} x2={o.x + o.w} y2={o.y + o.h} stroke={o.color} stroke-width={o.width} stroke-linecap="round" />
      {#if o.kind === 'arrow'}<path d="{pathOf(arrowHead(o.x, o.y, o.x + o.w, o.y + o.h, o.width))} Z" fill={o.color} />{/if}
    {:else if o.kind === 'pen'}
      <path d={pathOf(penPoints(o))} fill="none" stroke={o.color} stroke-width={o.width} stroke-linecap="round" stroke-linejoin="round" />
    {:else}
      {#if o.kind === 'note'}
        <rect x={o.x} y={o.y} width={o.w} height={o.h} fill="#fff6bf" stroke={o.color} stroke-width="1" />
      {/if}
      <text font-family={FONT_CSS[o.font ?? 'helvetica']} font-size={size} fill={o.kind === 'note' ? '#1f2329' : o.color} style:white-space="pre">
        {#each lines as line, i (i)}<tspan x={o.x + pad} y={o.y + pad + i * size * LINE_HEIGHT + size * ASCENT}>{line}</tspan>{/each}
      </text>
    {/if}
  </svg>
{/if}
