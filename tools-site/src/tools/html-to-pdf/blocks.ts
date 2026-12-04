// Source (HTML, Markdown, DOCX) -> sanitised HTML -> block model for the layout engine.
// Every HTML string passes through DOMPurify; the sanitised string is parsed with DOMParser, which
// builds an inert document (nothing in it loads or runs).
import type { Config } from 'dompurify';
import type { Block, Run, TextStyle } from './logic';

// Same strict profile as src/tools/markdown-editor/render.ts (it only exports renderMarkdown).
const CONFIG: Config = {
  USE_PROFILES: { html: true },
  FORBID_TAGS: ['style', 'form', 'button', 'textarea', 'select', 'iframe', 'object', 'embed', 'link', 'meta', 'base', 'audio', 'video', 'source', 'track', 'picture'],
  FORBID_ATTR: ['style', 'srcset', 'ping', 'background', 'poster', 'formaction', 'action', 'xlink:href'],
};

export async function sanitize(html: string): Promise<string> {
  const purify = (await import('dompurify')).default;
  return purify.sanitize(html, CONFIG) as string;
}

export async function markdownToHtml(md: string): Promise<string> {
  const { renderMarkdown } = await import('../markdown-editor/render');
  return renderMarkdown(md); // already sanitised
}

export async function docxToHtml(buf: ArrayBuffer): Promise<{ html: string; warnings: number }> {
  const mammoth = (await import('mammoth')).default;
  // Images are left out of the PDF anyway: skip encoding them as data: URLs.
  const r = await mammoth.convertToHtml({ arrayBuffer: buf }, { convertImage: mammoth.images.imgElement(() => Promise.resolve({ src: '' })) });
  return { html: await sanitize(r.value), warnings: r.messages.filter((x) => x.type === 'warning').length };
}

export interface Parsed { blocks: Block[]; images: number }

const BULLETS = [String.fromCodePoint(0x2022), '-', String.fromCodePoint(0xb7)]; // bullet, dash, middle dot (all WinAnsi)
const INLINE_SKIP = new Set(['SCRIPT', 'STYLE', 'TEMPLATE', 'NOSCRIPT']);

/** Convert sanitised HTML into blocks. `linkUrls` appends " (address)" after link text. */
export function htmlToBlocks(html: string, linkUrls: boolean): Parsed {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const blocks: Block[] = [];
  let images = 0;

  interface Ctx { indent: number; quote: boolean }
  let pending: Run[] = [];

  const inline = (node: Node, st: Omit<Run, 'text'>, out: Run[]) => {
    if (node.nodeType === 3) { out.push({ ...st, text: (node.textContent ?? '').replace(/\s+/g, ' ') }); return; }
    if (node.nodeType !== 1) return;
    const el = node as Element;
    const tag = el.tagName;
    if (INLINE_SKIP.has(tag)) return;
    if (tag === 'BR') { out.push({ ...st, text: '\n' }); return; }
    if (tag === 'IMG') { images++; return; }
    const next = { ...st };
    if (tag === 'STRONG' || tag === 'B' || tag === 'TH') next.bold = true;
    if (tag === 'EM' || tag === 'I' || tag === 'CITE') next.italic = true;
    if (tag === 'CODE' || tag === 'KBD' || tag === 'SAMP' || tag === 'TT') next.code = true;
    for (const c of el.childNodes) inline(c, next, out);
    if (tag === 'A' && linkUrls) {
      const href = el.getAttribute('href') ?? '';
      const text = (el.textContent ?? '').trim();
      if (/^(https?:|mailto:)/i.test(href) && href !== text && href.replace(/^mailto:/i, '') !== text) out.push({ ...st, text: ` (${href.replace(/^mailto:/i, '')})` });
    }
  };

  const trim = (runs: Run[]): Run[] => {
    const r = runs.filter((x) => x.text);
    if (r.length) { r[0] = { ...r[0], text: r[0].text.replace(/^[ ]+/, '') }; const l = r.length - 1; r[l] = { ...r[l], text: r[l].text.replace(/[ ]+$/, '') }; }
    return r.filter((x) => x.text);
  };

  const pushText = (style: TextStyle, runs: Run[], ctx: Ctx, marker?: string) => {
    const t = trim(runs);
    if (!t.length && !marker) return;
    blocks.push({ type: 'text', style, runs: t, indent: ctx.indent, quote: ctx.quote || undefined, marker });
  };

  const flush = (ctx: Ctx) => { if (pending.length) { pushText('p', pending, ctx); pending = []; } };

  const BLOCK = /^(P|H[1-6]|UL|OL|LI|PRE|BLOCKQUOTE|HR|TABLE|DIV|SECTION|ARTICLE|MAIN|HEADER|FOOTER|NAV|ASIDE|FIGURE|FIGCAPTION|DL|DT|DD|ADDRESS|DETAILS|SUMMARY|CENTER)$/;

  const list = (el: Element, ctx: Ctx, depth: number) => {
    const ordered = el.tagName === 'OL';
    let n = Number(el.getAttribute('start') ?? '1');
    if (!Number.isFinite(n)) n = 1;
    for (const li of el.children) {
      if (li.tagName !== 'LI') { block(li, ctx); continue; }
      const marker = ordered ? `${n++}.` : BULLETS[(depth - 1) % BULLETS.length];
      const inner: Ctx = { indent: ctx.indent + 1, quote: ctx.quote };
      const runs: Run[] = [];
      const nested: Element[] = [];
      for (const c of li.childNodes) {
        if (c.nodeType === 1 && /^(UL|OL)$/.test((c as Element).tagName)) nested.push(c as Element);
        else if (c.nodeType === 1 && (c as Element).tagName === 'INPUT') runs.push({ text: (c as HTMLInputElement).hasAttribute('checked') ? '[x] ' : '[ ] ' });
        else if (c.nodeType === 1 && (c as Element).tagName === 'P') { inline(c, {}, runs); runs.push({ text: ' ' }); }
        else inline(c, {}, runs);
      }
      const t = trim(runs);
      blocks.push({ type: 'text', style: 'li', runs: t, indent: inner.indent, quote: ctx.quote || undefined, marker });
      for (const l of nested) list(l, inner, depth + 1);
    }
  };

  const block = (node: Node, ctx: Ctx) => {
    if (node.nodeType === 3) { inline(node, {}, pending); return; }
    if (node.nodeType !== 1) return;
    const el = node as Element;
    const tag = el.tagName;
    if (!BLOCK.test(tag)) { inline(el, {}, pending); return; }
    flush(ctx);
    if (/^H[1-6]$/.test(tag)) { const r: Run[] = []; inline(el, {}, r); pushText(tag.toLowerCase() as TextStyle, r, ctx); return; }
    if (tag === 'P' || tag === 'DT' || tag === 'FIGCAPTION' || tag === 'SUMMARY') {
      const r: Run[] = []; inline(el, tag === 'DT' ? { bold: true } : tag === 'FIGCAPTION' ? { italic: true } : {}, r); pushText('p', r, ctx); return;
    }
    if (tag === 'UL' || tag === 'OL') { list(el, ctx, 1); return; }
    if (tag === 'PRE') { blocks.push({ type: 'code', text: el.textContent ?? '', indent: ctx.indent, quote: ctx.quote || undefined }); return; }
    if (tag === 'HR') { blocks.push({ type: 'hr' }); return; }
    if (tag === 'TABLE') {
      for (const tr of el.querySelectorAll('tr')) {
        const runs: Run[] = [];
        [...tr.children].forEach((cell, i) => {
          if (i) runs.push({ text: '  |  ' });
          inline(cell, cell.tagName === 'TH' ? { bold: true } : {}, runs);
        });
        pushText('li', runs, ctx);
      }
      blocks.push({ type: 'text', style: 'p', runs: [], indent: ctx.indent });
      return;
    }
    const inner: Ctx = tag === 'BLOCKQUOTE' ? { indent: ctx.indent + 1, quote: true } : tag === 'DD' ? { indent: ctx.indent + 1, quote: ctx.quote } : ctx;
    for (const c of el.childNodes) block(c, inner);
    flush(inner);
  };

  const root: Ctx = { indent: 0, quote: false };
  for (const c of doc.body.childNodes) block(c, root);
  flush(root);
  // Drop the empty spacer paragraphs that end up last.
  while (blocks.length) {
    const b = blocks[blocks.length - 1];
    if (b.type === 'text' && !b.runs.length && !b.marker) blocks.pop(); else break;
  }
  return { blocks, images };
}
