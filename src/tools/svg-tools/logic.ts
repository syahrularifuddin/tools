// SVG inspection, optimisation and PNG sizing, working on the tree from parse.ts (which holds the
// parser, so the page's first paint doesn't need this file). Pure string work, no DOM.
import { attr, findSvg, intrinsicSize, local, parseSvg, parseViewBox, serialize, walk, type El, type Node } from './parse';
export { parse, serialize, parseSvg, lengthPx, parseViewBox, intrinsicSize, svgDataUrl, type Node } from './parse';

export interface Inspection {
  width: string | null;
  height: string | null;
  viewBox: string | null;
  size: { w: number; h: number; from: string };
  elements: { tag: string; count: number }[];
  total: number;
  scripts: number;
  handlers: string[];
  externalRefs: string[];
  foreignObjects: number;
  embeddedImages: number;
}

const isLocalRef = (v: string) => /^\s*(#|data:)/i.test(v);
const URL_IN_CSS = /url\(\s*(['"]?)([^'")]*)\1\s*\)|@import\s+(?:url\()?\s*['"]?([^'");\s]+)/gi;

function cssRefs(css: string): string[] {
  const out: string[] = [];
  for (const m of css.matchAll(URL_IN_CSS)) {
    const v = (m[2] ?? m[3] ?? '').trim();
    if (m[3] !== undefined || (v && !isLocalRef(v))) out.push(v);
  }
  return out;
}

export function inspect(svg: El): Inspection {
  const counts = new Map<string, number>();
  const handlers = new Set<string>();
  const refs = new Set<string>();
  let scripts = 0, foreignObjects = 0, embeddedImages = 0, total = 0;
  for (const el of [svg, ...walk(svg.children)]) {
    total++;
    const tag = local(el.name);
    counts.set(tag, (counts.get(tag) ?? 0) + 1);
    if (tag === 'script') scripts++;
    if (tag === 'foreignObject') foreignObjects++;
    for (const [k, v] of el.attrs) {
      if (/^on/i.test(k)) handlers.add(`${k} on <${tag}>`);
      if (local(k) === 'href') {
        if (/^\s*javascript:/i.test(v)) handlers.add(`javascript: link on <${tag}>`);
        else if (!isLocalRef(v)) refs.add(v);
        else if (tag === 'image' && /^\s*data:/i.test(v)) embeddedImages++;
      }
      if (k === 'style') cssRefs(v).forEach((r) => refs.add(r));
    }
    if (tag === 'style') for (const c of el.children) if (c.type === 'text' || c.type === 'cdata') cssRefs(c.value).forEach((r) => refs.add(r));
  }
  return {
    width: attr(svg, 'width') ?? null,
    height: attr(svg, 'height') ?? null,
    viewBox: attr(svg, 'viewBox') ?? null,
    size: intrinsicSize(svg),
    elements: [...counts].map(([tag, count]) => ({ tag, count })).sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag)),
    total, scripts, handlers: [...handlers], externalRefs: [...refs], foreignObjects, embeddedImages,
  };
}

const NUM = /[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/gi;
/**
 * Round every number in an attribute value to `p` decimals. Separators are kept; a space is added
 * where two numbers would otherwise merge ("1.96.5" → "2 0.5"). Numbers written with a leading zero
 * and another digit ("01", arc flags in compact paths) are left alone.
 */
export function roundNumbers(s: string, p: number): string {
  let out = '', last = 0;
  for (const m of s.matchAll(NUM)) {
    out += s.slice(last, m.index);
    last = m.index + m[0].length;
    if (/^[-+]?0\d/.test(m[0])) { out += m[0]; continue; }
    const n = String(Number(Number(m[0]).toFixed(p)));
    if (/[\d.]$/.test(out) && !n.startsWith('-')) out += ' ';
    out += n;
  }
  return out + s.slice(last);
}

const EDITOR = /^(inkscape|sodipodi|sketch|serif)$/;
const NUMERIC = new Set(['d', 'points', 'transform', 'viewBox', 'x', 'y', 'x1', 'y1', 'x2', 'y2', 'cx', 'cy', 'r', 'rx', 'ry', 'fx', 'fy',
  'width', 'height', 'stroke-width', 'stroke-dasharray', 'stroke-dashoffset', 'opacity', 'fill-opacity', 'stroke-opacity', 'offset', 'font-size',
  'gradientTransform', 'patternTransform', 'stdDeviation', 'dx', 'dy']);
const KEEP_SPACE = new Set(['text', 'tspan', 'textPath', 'style', 'title', 'desc', 'pre']);

export interface OptimizeOptions {
  /** Decimals for numbers; -1 leaves numbers untouched. */
  precision: number;
  keepTitle: boolean;
}

/** Optimise an SVG. Also removes scripts, event handlers and javascript: links, so the result is safe to share. */
export function optimize(src: string, opts: OptimizeOptions): { output: string } | { error: string } {
  const p = parseSvg(src);
  if ('error' in p) return p;
  const prefixOf = (n: string) => (n.includes(':') ? n.slice(0, n.indexOf(':')) : '');
  const clean = (nodes: Node[], keepSpace: boolean): Node[] => {
    const out: Node[] = [];
    for (const n of nodes) {
      if (n.type === 'comment' || n.type === 'pi' || n.type === 'doctype') continue;
      if (n.type === 'cdata') { out.push(n); continue; }
      if (n.type === 'text') {
        if (keepSpace) out.push(n);
        else if (n.value.trim()) out.push({ type: 'text', value: n.value.replace(/\s+/g, ' ') });
        continue;
      }
      if (n.type !== 'el') continue;
      const tag = local(n.name);
      if (EDITOR.test(prefixOf(n.name)) || ['metadata', 'script', 'desc'].includes(tag) || (tag === 'title' && !opts.keepTitle)) continue;
      const attrs = n.attrs.flatMap(([k, v]): [string, string][] => {
        if (EDITOR.test(prefixOf(k)) || /^xmlns:/.test(k) && EDITOR.test(k.slice(6)) || /^on/i.test(k)) return [];
        if (local(k) === 'href' && /^\s*javascript:/i.test(v)) return [];
        if (NUMERIC.has(k)) {
          let val = v.replace(/\s+/g, ' ').trim();
          if (opts.precision >= 0) val = roundNumbers(val, opts.precision);
          return [[k, val]];
        }
        return [[k, v]];
      });
      const children = clean(n.children, keepSpace || KEEP_SPACE.has(tag));
      if ((tag === 'g' || tag === 'defs') && !children.length) continue;
      out.push({ type: 'el', name: n.name, attrs, children });
    }
    return out;
  };
  const nodes = clean(p.nodes, false);
  // Drop xmlns:xlink when nothing uses the prefix any more.
  const svg = findSvg(nodes)!;
  const usesXlink = [...walk(nodes)].some((el) => el.attrs.some(([k]) => k.startsWith('xlink:')));
  if (!usesXlink) svg.attrs = svg.attrs.filter(([k]) => k !== 'xmlns:xlink');
  return { output: serialize(nodes).trim() };
}

/**
 * Give the root <svg> explicit pixel width/height (adding a viewBox first if it has none, so it scales
 * instead of cropping). Browsers rasterise this reliably, including SVGs that only had a viewBox.
 */
export function withSize(nodes: Node[], w: number, h: number): string {
  const copy = structuredClone(nodes);
  const svg = findSvg(copy)!;
  const own = intrinsicSize(svg);
  if (!parseViewBox(attr(svg, 'viewBox'))) svg.attrs.push(['viewBox', `0 0 ${own.w} ${own.h}`]);
  svg.attrs = svg.attrs.filter(([k]) => k !== 'width' && k !== 'height');
  svg.attrs.push(['width', String(w)], ['height', String(h)]);
  return serialize(copy);
}

export const MAX_SIDE = 16384;
export const MAX_PIXELS = 50_000_000;

/** Output size for a PNG export: a scale factor, or a target width keeping the ratio. */
export function pngSize(size: { w: number; h: number }, scale: number | null, width: number | null): { w: number; h: number } | { error: string } {
  let w: number, h: number;
  if (width !== null) {
    if (!Number.isFinite(width) || width < 1) return { error: 'Enter a width of at least 1 px.' };
    w = Math.round(width); h = Math.max(1, Math.round((width * size.h) / size.w));
  } else {
    const k = scale ?? 1;
    w = Math.max(1, Math.round(size.w * k)); h = Math.max(1, Math.round(size.h * k));
  }
  if (w > MAX_SIDE || h > MAX_SIDE) return { error: `That's ${w} × ${h} px; the largest side allowed is ${MAX_SIDE} px.` };
  if (w * h > MAX_PIXELS) return { error: `That's ${(w * h / 1e6).toFixed(0)} megapixels; the limit is 50.` };
  return { w, h };
}
