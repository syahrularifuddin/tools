// SVG parsing, inspection, optimisation and sizing. Pure string work: a small XML tokenizer
// builds a tree, the rules edit the tree, and the serializer writes it back. No DOM needed,
// so the same code runs in the browser and in Node tests. User SVG is never put into the page as markup.

export type Node =
  | { type: 'el'; name: string; attrs: [string, string][]; children: Node[] }
  | { type: 'text' | 'comment' | 'cdata' | 'pi' | 'doctype'; value: string };
type El = Extract<Node, { type: 'el' }>;

const NAME = /[^\s/>=]+/y;

/** Parse XML into a list of top-level nodes. Throws with a short message on malformed input. */
export function parse(src: string): Node[] {
  const root: El = { type: 'el', name: '#root', attrs: [], children: [] };
  const stack: El[] = [root];
  let i = 0;
  const top = () => stack[stack.length - 1];
  const until = (end: string, what: string) => {
    const j = src.indexOf(end, i);
    if (j < 0) throw new Error(`Unclosed ${what}.`);
    const v = src.slice(i, j);
    i = j + end.length;
    return v;
  };
  while (i < src.length) {
    if (src[i] !== '<') {
      const j = src.indexOf('<', i);
      const end = j < 0 ? src.length : j;
      top().children.push({ type: 'text', value: src.slice(i, end) });
      i = end;
    } else if (src.startsWith('<!--', i)) {
      i += 4; top().children.push({ type: 'comment', value: until('-->', 'comment') });
    } else if (src.startsWith('<![CDATA[', i)) {
      i += 9; top().children.push({ type: 'cdata', value: until(']]>', 'CDATA section') });
    } else if (src.startsWith('<?', i)) {
      i += 2; top().children.push({ type: 'pi', value: until('?>', 'processing instruction') });
    } else if (src.startsWith('<!', i)) {
      // DOCTYPE, possibly with an internal subset in [...]
      let depth = 0, j = i + 2;
      for (; j < src.length; j++) {
        if (src[j] === '[') depth++;
        else if (src[j] === ']') depth--;
        else if (src[j] === '>' && depth <= 0) break;
      }
      if (j >= src.length) throw new Error('Unclosed DOCTYPE.');
      top().children.push({ type: 'doctype', value: src.slice(i + 2, j) });
      i = j + 1;
    } else if (src[i + 1] === '/') {
      i += 2;
      const name = until('>', 'closing tag').trim();
      const open = stack.pop();
      if (!open || open === root || open.name !== name) throw new Error(`Unexpected </${name}>.`);
    } else {
      i++;
      NAME.lastIndex = i;
      const name = NAME.exec(src)?.[0];
      if (!name) throw new Error('A tag has no name.');
      i += name.length;
      const el: El = { type: 'el', name, attrs: [], children: [] };
      top().children.push(el);
      for (;;) {
        while (/\s/.test(src[i] ?? '')) i++;
        if (i >= src.length) throw new Error(`Unclosed <${name}> tag.`);
        if (src.startsWith('/>', i)) { i += 2; break; }
        if (src[i] === '>') { i++; stack.push(el); break; }
        NAME.lastIndex = i;
        const an = NAME.exec(src)?.[0];
        if (!an) throw new Error(`Bad attribute in <${name}>.`);
        i += an.length;
        while (/\s/.test(src[i] ?? '')) i++;
        let value = '';
        if (src[i] === '=') {
          i++;
          while (/\s/.test(src[i] ?? '')) i++;
          const q = src[i];
          if (q === '"' || q === "'") { i++; value = until(q, `attribute value in <${name}>`); }
          else { const m = /[^\s>]*/y; m.lastIndex = i; value = m.exec(src)![0].replace(/\/$/, ''); i += value.length; }
        }
        el.attrs.push([an, value]);
      }
    }
  }
  if (stack.length > 1) throw new Error(`<${top().name}> is never closed.`);
  return root.children;
}

export function serialize(nodes: Node[]): string {
  return nodes.map((n) => {
    switch (n.type) {
      case 'text': return n.value;
      case 'comment': return `<!--${n.value}-->`;
      case 'cdata': return `<![CDATA[${n.value}]]>`;
      case 'pi': return `<?${n.value}?>`;
      case 'doctype': return `<!${n.value}>`;
      case 'el': {
        const attrs = n.attrs.map(([k, v]) => (v.includes('"') ? ` ${k}='${v}'` : ` ${k}="${v}"`)).join('');
        return n.children.length ? `<${n.name}${attrs}>${serialize(n.children)}</${n.name}>` : `<${n.name}${attrs}/>`;
      }
    }
  }).join('');
}

const local = (name: string) => name.slice(name.indexOf(':') + 1);
function* walk(nodes: Node[]): Generator<El> {
  for (const n of nodes) if (n.type === 'el') { yield n; yield* walk(n.children); }
}
const findSvg = (nodes: Node[]) => nodes.find((n): n is El => n.type === 'el' && local(n.name) === 'svg');
const attr = (el: El, name: string) => el.attrs.find(([k]) => k === name)?.[1];

/** Parse and find the root <svg>, or say what's wrong. */
export function parseSvg(src: string): { nodes: Node[]; svg: El } | { error: string } {
  if (!src.trim()) return { error: 'Open an SVG file or paste SVG source.' };
  let nodes: Node[];
  try { nodes = parse(src); } catch (e) { return { error: `This isn't valid SVG/XML: ${(e as Error).message}` }; }
  const svg = findSvg(nodes);
  return svg ? { nodes, svg } : { error: 'No <svg> element found. Is this an SVG file?' };
}

const UNITS: Record<string, number> = { '': 1, px: 1, in: 96, cm: 96 / 2.54, mm: 96 / 25.4, pt: 4 / 3, pc: 16, em: 16, rem: 16 };
/** A width/height attribute in CSS pixels, or null for %, auto or junk. */
export function lengthPx(v: string | undefined): number | null {
  const m = /^\s*([+]?\d*\.?\d+(?:e[-+]?\d+)?)\s*([a-z]*)\s*$/i.exec(v ?? '');
  const k = m ? UNITS[m[2].toLowerCase()] : undefined;
  if (!m || k === undefined) return null;
  const n = Number(m[1]) * k;
  return n > 0 && Number.isFinite(n) ? n : null;
}

export function parseViewBox(v: string | undefined): [number, number, number, number] | null {
  const p = (v ?? '').trim().split(/[\s,]+/).map(Number);
  return p.length === 4 && p.every(Number.isFinite) && p[2] > 0 && p[3] > 0 ? (p as [number, number, number, number]) : null;
}

/** Intrinsic size: width/height, else the viewBox (keeping its ratio if one side is set), else the browser default 300×150. */
export function intrinsicSize(svg: El): { w: number; h: number; from: 'attributes' | 'viewBox' | 'default' } {
  const w = lengthPx(attr(svg, 'width')), h = lengthPx(attr(svg, 'height'));
  const vb = parseViewBox(attr(svg, 'viewBox'));
  if (w && h) return { w, h, from: 'attributes' };
  if (vb) {
    const r = vb[2] / vb[3];
    if (w) return { w, h: w / r, from: 'attributes' };
    if (h) return { w: h * r, h, from: 'attributes' };
    return { w: vb[2], h: vb[3], from: 'viewBox' };
  }
  return { w: w ?? 300, h: h ?? 150, from: 'default' };
}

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

/** A data: URL for showing SVG text as an image. */
export const svgDataUrl = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
