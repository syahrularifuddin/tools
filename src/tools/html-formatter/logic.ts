// A forgiving HTML tokenizer + tree builder for formatting and minifying. Markup is only
// rearranged as text: nothing is rendered, loaded or run. <pre>, <textarea> and <script>
// contents are kept verbatim; <style> contents go through the CSS formatter/minifier.
import { lineCol, problemAt, type Problem } from '../json-studio/logic';
import { formatCss, minifyCss, parseCss } from '../css-formatter/logic';

export type HNode =
  | { t: 'el'; name: string; lname: string; attrs: string[]; children: HNode[]; selfClose: boolean; end: boolean; at: number }
  | { t: 'text' | 'comment' | 'doctype' | 'raw'; v: string };
type El = Extract<HNode, { t: 'el' }>;

const VOID = new Set('area base br col embed hr img input link meta param source track wbr'.split(' '));
const RAW = new Set(['script', 'style', 'textarea', 'title', 'xmp']);
const VERBATIM = new Set(['pre', 'textarea', 'script', 'xmp', 'plaintext']);
const INLINE = new Set(('a abbr acronym audio b bdi bdo big br button canvas cite code data del dfn em font i iframe img input ins kbd label ' +
  'map mark meter noscript object output picture progress q ruby rp rt s samp select small span strike strong sub sup svg math ' +
  'textarea time tt u var video wbr').split(' '));
const OPTIONAL_END = new Set('p li dt dd option optgroup tr td th thead tbody tfoot colgroup caption rp rt html head body'.split(' '));
const P_CLOSERS = new Set(('address article aside blockquote details div dl fieldset figcaption figure footer form h1 h2 h3 h4 h5 h6 ' +
  'header hgroup hr main menu nav ol p pre section table ul').split(' '));
// Opening tag → open elements it ends implicitly (HTML's optional end tags).
const IMPLIED: Record<string, string[]> = {
  li: ['li'], dt: ['dt', 'dd'], dd: ['dt', 'dd'], option: ['option'], optgroup: ['optgroup', 'option'],
  tr: ['tr', 'td', 'th'], td: ['td', 'th'], th: ['td', 'th'], thead: ['tbody', 'tfoot'], tbody: ['thead', 'tbody', 'tfoot'], tfoot: ['thead', 'tbody'],
};

class Fail extends Error { constructor(m: string, public at: number) { super(m); } }

export function parseHtml(html: string): { nodes: HNode[]; warnings: string[] } | { problem: Problem } {
  const root: HNode[] = [];
  const stack: El[] = [];
  const warnings: string[] = [];
  const kids = () => (stack.length ? stack[stack.length - 1].children : root);
  const pos = (at: number) => { const p = lineCol(html, at); return `line ${p.line}, column ${p.col}`; };
  const warn = (m: string) => { if (warnings.length < 20) warnings.push(m); };
  let i = 0;
  try {
    while (i < html.length) {
      const start = i;
      if (html.startsWith('<!--', i)) {
        const e = html.indexOf('-->', i + 4);
        if (e === -1) throw new Fail('Unclosed comment: missing -->', start);
        i = e + 3;
        kids().push({ t: 'comment', v: html.slice(start, i) });
      } else if (/^<!doctype/i.test(html.slice(i, i + 9))) {
        const e = html.indexOf('>', i);
        if (e === -1) throw new Fail('Unclosed DOCTYPE', start);
        i = e + 1;
        kids().push({ t: 'doctype', v: html.slice(start, i).replace(/\s+/g, ' ') });
      } else if (html.startsWith('<![CDATA[', i)) {
        const e = html.indexOf(']]>', i);
        if (e === -1) throw new Fail('Unclosed CDATA section', start);
        i = e + 3;
        kids().push({ t: 'raw', v: html.slice(start, i) });
      } else if (/^<[!?]/.test(html.slice(i, i + 2))) {
        const e = html.indexOf('>', i);
        if (e === -1) throw new Fail('Unclosed <! or <? markup', start);
        i = e + 1;
        kids().push({ t: 'raw', v: html.slice(start, i) });
      } else if (/^<\/[A-Za-z]/.test(html.slice(i, i + 3))) {
        const e = html.indexOf('>', i);
        if (e === -1) throw new Fail('Unclosed end tag', start);
        const name = /^<\/([^\s/>]+)/.exec(html.slice(i, e + 1))![1];
        const lname = name.toLowerCase();
        i = e + 1;
        const k = stack.map((x) => x.lname).lastIndexOf(lname);
        if (k === -1) { warn(`</${name}> at ${pos(start)} has no matching open <${name}> and was kept as written.`); kids().push({ t: 'raw', v: html.slice(start, i) }); continue; }
        while (stack.length > k + 1) {
          const o = stack.pop()!;
          if (!OPTIONAL_END.has(o.lname)) warn(`<${o.name}> at ${pos(o.at)} is not closed before </${name}>.`);
        }
        stack.pop()!.end = true;
      } else if (/^<[A-Za-z]/.test(html.slice(i, i + 2))) {
        i++;
        const name = /^[^\s/>]+/.exec(html.slice(i, i + 200))![0];
        const lname = name.toLowerCase();
        i += name.length;
        const attrs: string[] = [];
        let selfClose = false;
        for (;;) {
          while (/\s/.test(html[i] ?? '')) i++;
          if (i >= html.length) throw new Fail(`Unclosed start tag <${name}`, start);
          if (html[i] === '>') { i++; break; }
          if (html.startsWith('/>', i)) { selfClose = true; i += 2; break; }
          if (html[i] === '/') { i++; continue; }
          const an = /^[^\s/>=]+|^=/.exec(html.slice(i, i + 500))![0];
          i += an.length;
          let j = i;
          while (/\s/.test(html[j] ?? '')) j++;
          if (html[j] !== '=') { attrs.push(an); continue; }
          j++;
          while (/\s/.test(html[j] ?? '')) j++;
          const q = html[j];
          if (q === '"' || q === "'") {
            const e = html.indexOf(q, j + 1);
            if (e === -1) throw new Fail(`Unclosed quote in attribute "${an}" of <${name}>`, j);
            attrs.push(`${an}=${html.slice(j, e + 1)}`);
            i = e + 1;
          } else {
            const v = /^[^\s>]*/.exec(html.slice(j))![0];
            attrs.push(`${an}=${v}`);
            i = j + v.length;
          }
        }
        const top = stack[stack.length - 1];
        if (top && (IMPLIED[lname]?.includes(top.lname) || (top.lname === 'p' && P_CLOSERS.has(lname)))) stack.pop();
        const el: El = { t: 'el', name, lname, attrs, children: [], selfClose, end: false, at: start };
        kids().push(el);
        if (VOID.has(lname) || selfClose) continue;
        if (RAW.has(lname)) {
          const m = new RegExp(`</${lname}[\\s>/]`, 'i').exec(html.slice(i));
          const e = m ? i + m.index : html.length;
          if (e > i) el.children.push({ t: 'text', v: html.slice(i, e) });
          if (!m) { warn(`<${name}> at ${pos(start)} is never closed.`); i = html.length; continue; }
          i = html.indexOf('>', e) + 1 || html.length;
          el.end = true;
          continue;
        }
        if (stack.length >= 1000) throw new Fail('Elements are nested too deeply', start);
        stack.push(el);
      } else {
        let e = i + 1;
        while (e < html.length && !(html[e] === '<' && /[A-Za-z!/?]/.test(html[e + 1] ?? ''))) e++;
        kids().push({ t: 'text', v: html.slice(i, e) });
        i = e;
      }
    }
    for (const o of stack) if (!OPTIONAL_END.has(o.lname)) warn(`<${o.name}> at ${pos(o.at)} is never closed.`);
    return { nodes: root, warnings };
  } catch (e) {
    if (!(e instanceof Fail)) throw e;
    const p = lineCol(html, e.at);
    return { problem: problemAt(html, e.message, p.line, p.col) };
  }
}

const openTag = (n: El, minify: boolean) => `<${n.name}${n.attrs.map((a) => ' ' + a).join('')}${n.selfClose ? (minify ? '/' : ' /') : ''}>`;
const closeTag = (n: El) => (n.end ? `</${n.name}>` : '');
const verbatim = (n: HNode): string => (n.t === 'el' ? openTag(n, false) + n.children.map(verbatim).join('') + closeTag(n) : n.v);
const isInlineEl = (n: El) => INLINE.has(n.lname) || n.lname.includes('-');

/** Inline content: text and inline elements all the way down (no blocks, no verbatim elements). */
function inlineOnly(n: HNode): boolean {
  if (n.t === 'text' || n.t === 'comment' || n.t === 'raw') return true;
  if (n.t !== 'el') return false;
  return isInlineEl(n) && !VERBATIM.has(n.lname) && n.children.every(inlineOnly);
}

function inlineText(list: HNode[], comments: boolean): string {
  return list.map((n) => {
    if (n.t === 'text') return n.v.replace(/\s+/g, ' ');
    if (n.t === 'comment') return comments ? n.v : '';
    if (n.t !== 'el') return n.v;
    if (RAW.has(n.lname)) return verbatim(n);
    return openTag(n, false) + inlineText(n.children, comments) + closeTag(n);
  }).join('');
}

export interface HtmlFormat { indent: string; comments: boolean }

export function formatHtml(nodes: HNode[], o: HtmlFormat): string {
  const lines: string[] = [];
  const styleBody = (n: El, ind: string): string[] | null => {
    const css = n.children.map((c) => (c.t === 'text' ? c.v : '')).join('');
    if (!css.trim()) return [];
    const r = parseCss(css);
    return 'nodes' in r ? formatCss(r.nodes, o.indent).trimEnd().split('\n').map((l) => (l ? ind + l : l)) : null;
  };
  const block = (list: HNode[], ind: string) => {
    let run: HNode[] = [];
    const flush = () => {
      const t = inlineText(run, o.comments).trim();
      if (t) lines.push(ind + t);
      run = [];
    };
    for (const n of list) {
      if (n.t === 'comment' && !o.comments) continue;
      if (n.t === 'text' || n.t === 'raw' || (n.t === 'el' && inlineOnly(n))) { run.push(n); continue; }
      flush();
      if (n.t !== 'el') { lines.push(ind + n.v.trim()); continue; }
      if (VERBATIM.has(n.lname)) { lines.push(ind + verbatim(n)); continue; }
      if (n.lname === 'style') {
        const body = styleBody(n, ind + o.indent);
        if (body && body.length) { lines.push(ind + openTag(n, false), ...body, ind + closeTag(n)); continue; }
        lines.push(ind + verbatim(n));
        continue;
      }
      const inner = n.children.filter((c) => o.comments || c.t !== 'comment');
      if (inner.every(inlineOnly)) {
        const t = inlineText(inner, o.comments).trim();
        lines.push(ind + openTag(n, false) + t + closeTag(n));
        continue;
      }
      lines.push(ind + openTag(n, false));
      block(inner, ind + o.indent);
      if (n.end) lines.push(ind + closeTag(n));
    }
    flush();
  };
  block(nodes, '');
  return lines.join('\n') + '\n';
}

export function minifyHtml(nodes: HNode[], o: { comments: boolean }): string {
  const isBlock = (n: HNode | undefined) => !n || (n.t === 'el' && !isInlineEl(n)) || n.t === 'doctype';
  const walk = (list: HNode[]): string => {
    const kept = list.filter((n) => !(n.t === 'comment' && !o.comments && !/^<!--\[if/i.test(n.v)));
    return kept.map((n, k) => {
      if (n.t === 'text') {
        let v = n.v.replace(/\s+/g, ' ');
        if (isBlock(kept[k - 1])) v = v.trimStart();
        if (isBlock(kept[k + 1])) v = v.trimEnd();
        return v;
      }
      if (n.t !== 'el') return n.v;
      if (VERBATIM.has(n.lname) || n.lname === 'title') return openTag(n, true) + n.children.map(verbatim).join('') + closeTag(n);
      if (n.lname === 'style') {
        const css = n.children.map((c) => (c.t === 'text' ? c.v : '')).join('');
        const r = parseCss(css);
        return openTag(n, true) + ('nodes' in r ? minifyCss(r.nodes) : css) + closeTag(n);
      }
      return openTag(n, true) + walk(n.children) + closeTag(n);
    }).join('');
  };
  return walk(nodes);
}
