// SVG parsing and sizing: a small XML tokenizer builds a tree and the serializer writes it back.
// No DOM needed, so the same code runs in the browser and in Node tests. User SVG is never put
// into the page as markup. Inspection and optimisation build on this in logic.ts.

export type Node =
  | { type: 'el'; name: string; attrs: [string, string][]; children: Node[] }
  | { type: 'text' | 'comment' | 'cdata' | 'pi' | 'doctype'; value: string };
export type El = Extract<Node, { type: 'el' }>;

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

export const local = (name: string) => name.slice(name.indexOf(':') + 1);
export function* walk(nodes: Node[]): Generator<El> {
  for (const n of nodes) if (n.type === 'el') { yield n; yield* walk(n.children); }
}
export const findSvg = (nodes: Node[]) => nodes.find((n): n is El => n.type === 'el' && local(n.name) === 'svg');
export const attr = (el: El, name: string) => el.attrs.find(([k]) => k === name)?.[1];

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

/** A data: URL for showing SVG text as an image. */
export const svgDataUrl = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
