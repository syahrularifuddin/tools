// A small XML 1.0 well-formedness checker and serialiser. It reads the text itself (no DOMParser),
// so errors carry exact line and column numbers in every browser and nothing is ever loaded or run.
import { lineCol } from '../json-studio/logic';

export type XNode =
  | { t: 'el'; name: string; attrs: string[]; children: XNode[]; selfClose: boolean }
  | { t: 'text'; v: string }
  | { t: 'cdata' | 'comment' | 'pi' | 'doctype'; v: string };
type El = Extract<XNode, { t: 'el' }>;

export interface XmlStats { elements: number; attributes: number; depth: number; root: string }
export type XmlResult = { ok: true; nodes: XNode[]; stats: XmlStats } | { ok: false; message: string; line: number; col: number };

const NAME = /[A-Za-z_:À-￿][\w.\-:·À-￿]*/y;
const MAX_DEPTH = 2000;
const PREDEFINED = new Set(['amp', 'lt', 'gt', 'quot', 'apos']);

class Fail extends Error { constructor(m: string, public at: number) { super(m); } }

export function parseXml(text: string): XmlResult {
  let i = text.charCodeAt(0) === 0xfeff ? 1 : 0;
  const fail = (m: string, at = i): never => { throw new Fail(m, at); };
  const top: XNode[] = [];
  const stack: { el: El; at: number }[] = [];
  const stats: XmlStats = { elements: 0, attributes: 0, depth: 0, root: '' };
  let rootDone = false;
  let anyEntities = false; // a DOCTYPE with an internal subset may declare entities
  const out = () => (stack.length ? stack[stack.length - 1].el.children : top);
  const name = () => { NAME.lastIndex = i; const m = NAME.exec(text); if (!m) return null; i += m[0].length; return m[0]; };
  const where = (at: number) => { const p = lineCol(text, at); return `line ${p.line}, column ${p.col}`; };

  // Check character and entity references inside text or an attribute value.
  const refs = (s: string, base: number) => {
    for (let k = s.indexOf('&'); k !== -1; k = s.indexOf('&', k + 1)) {
      const m = /^&(#x[0-9a-fA-F]+|#\d+|[A-Za-z_:][\w.\-:]*);/.exec(s.slice(k, k + 40));
      if (!m) fail("A bare & must be written as &amp;", base + k);
      const r = m![1];
      if (r[0] === '#') {
        const cp = r[1] === 'x' ? parseInt(r.slice(2), 16) : parseInt(r.slice(1), 10);
        const okCp = cp === 9 || cp === 10 || cp === 13 || (cp >= 0x20 && cp <= 0xd7ff) || (cp >= 0xe000 && cp <= 0xfffd) || (cp >= 0x10000 && cp <= 0x10ffff);
        if (!okCp) fail(`&${r}; is not an allowed character in XML`, base + k);
      } else if (!PREDEFINED.has(r) && !anyEntities) fail(`Unknown entity &${r}; (XML only predefines &amp; &lt; &gt; &quot; &apos;; use a number such as &#160; instead)`, base + k);
    }
  };

  const endOf = (close: string, what: string, from: number) => {
    const e = text.indexOf(close, i);
    if (e === -1) fail(`Unclosed ${what}: missing ${close}`, from);
    return e;
  };

  try {
    while (i < text.length) {
      const start = i;
      if (text[i] !== '<') {
        let e = text.indexOf('<', i);
        if (e === -1) e = text.length;
        const v = text.slice(i, e);
        if (!stack.length) {
          if (v.trim()) fail(rootDone ? 'Text after the root element; a document has exactly one root' : 'Text before the root element', i + v.search(/\S/));
        } else {
          const bad = v.indexOf(']]>');
          if (bad !== -1) fail("']]>' is not allowed in text", i + bad);
          refs(v, i);
        }
        out().push({ t: 'text', v });
        i = e;
        continue;
      }
      if (text.startsWith('<!--', i)) {
        const e = endOf('-->', 'comment', start);
        const body = text.slice(i + 4, e);
        const dd = body.indexOf('--');
        if (dd !== -1 || body.endsWith('-')) fail("'--' is not allowed inside a comment", dd !== -1 ? i + 4 + dd : e - 1);
        out().push({ t: 'comment', v: text.slice(i, e + 3) });
        i = e + 3;
      } else if (text.startsWith('<![CDATA[', i)) {
        if (!stack.length) fail('CDATA sections are only allowed inside an element');
        const e = endOf(']]>', 'CDATA section', start);
        out().push({ t: 'cdata', v: text.slice(i, e + 3) });
        i = e + 3;
      } else if (text.startsWith('<?', i)) {
        i += 2;
        const target = name();
        if (!target) fail('Expected a name after <?');
        const e = endOf('?>', 'processing instruction', start);
        if (target!.toLowerCase() === 'xml' && start !== (text.charCodeAt(0) === 0xfeff ? 1 : 0)) fail('The <?xml ...?> declaration must be at the very start of the document', start);
        out().push({ t: 'pi', v: text.slice(start, e + 2) });
        i = e + 2;
      } else if (text.startsWith('<!DOCTYPE', i)) {
        if (stack.length || rootDone || stats.root) fail('DOCTYPE must come before the root element');
        let k = i + 9, bracket = 0, q = '';
        for (; k < text.length; k++) {
          const c = text[k];
          if (q) { if (c === q) q = ''; }
          else if (c === '"' || c === "'") q = c;
          else if (c === '[') { bracket++; anyEntities = true; }
          else if (c === ']') bracket--;
          else if (c === '>' && bracket <= 0) break;
        }
        if (k >= text.length) fail('Unclosed DOCTYPE', start);
        top.push({ t: 'doctype', v: text.slice(i, k + 1) });
        i = k + 1;
      } else if (text.startsWith('</', i)) {
        i += 2;
        const n = name();
        if (!n) fail('Expected an element name after </');
        while (/\s/.test(text[i] ?? '')) i++;
        if (text[i] !== '>') fail(`Expected > to end </${n}`);
        i++;
        const open = stack.pop();
        if (!open) fail(`Closing tag </${n}> has no matching opening tag`, start);
        if (open!.el.name !== n) fail(`Expected </${open!.el.name}> (opened at ${where(open!.at)}) but found </${n}>`, start);
        if (!stack.length) rootDone = true;
      } else if (text.startsWith('<!', i)) {
        fail('Unknown markup <!; expected <!-- comment -->, <![CDATA[ ]]> or <!DOCTYPE');
      } else {
        i++;
        const n = name();
        if (!n) fail(/\s/.test(text[i] ?? '') ? 'No space is allowed after <' : 'Expected an element name after <; write a literal < as &lt;');
        if (!stack.length && rootDone) fail(`Second root element <${n}>; a document has exactly one root`, start);
        const el: El = { t: 'el', name: n!, attrs: [], children: [], selfClose: false };
        const seen = new Set<string>();
        for (;;) {
          const before = i;
          while (/\s/.test(text[i] ?? '')) i++;
          if (text[i] === '>' || text.startsWith('/>', i)) break;
          if (i >= text.length) fail(`Unclosed start tag <${n}`, start);
          if (i === before) fail(`Expected a space before the next attribute in <${n}>`);
          const an = name();
          if (!an) fail(`Unexpected '${text[i]}' in <${n}>`);
          if (seen.has(an!)) fail(`Attribute "${an}" appears twice in <${n}>`, i - an!.length);
          seen.add(an!);
          while (/\s/.test(text[i] ?? '')) i++;
          if (text[i] !== '=') fail(`Attribute "${an}" needs a value: ${an}="…"`);
          i++;
          while (/\s/.test(text[i] ?? '')) i++;
          const q = text[i];
          if (q !== '"' && q !== "'") fail(`Attribute values need quotes: ${an}="…"`);
          const e = text.indexOf(q, i + 1);
          if (e === -1) fail(`Unclosed quote in attribute "${an}"`);
          const v = text.slice(i + 1, e);
          const lt = v.indexOf('<');
          if (lt !== -1) fail("'<' is not allowed in an attribute value; write &lt;", i + 1 + lt);
          refs(v, i + 1);
          el.attrs.push(`${an}=${q}${v}${q}`);
          i = e + 1;
        }
        stats.elements++;
        stats.attributes += el.attrs.length;
        if (!stats.root) stats.root = n!;
        out().push(el);
        if (text[i] === '/') { el.selfClose = true; i += 2; if (!stack.length) rootDone = true; }
        else {
          i++;
          if (stack.length >= MAX_DEPTH) fail(`Nesting deeper than ${MAX_DEPTH} levels`, start);
          stack.push({ el, at: start });
          stats.depth = Math.max(stats.depth, stack.length);
        }
      }
    }
    if (stack.length) { const o = stack[stack.length - 1]; fail(`<${o.el.name}> opened at ${where(o.at)} is never closed`, text.length); }
    if (!stats.root) fail(text.trim() ? 'No root element found' : 'The input is empty', text.length);
    return { ok: true, nodes: top, stats };
  } catch (e) {
    if (!(e instanceof Fail)) throw e;
    const at = Math.min(e.at, text.length);
    return { ok: false, message: e.message, ...lineCol(text, at) };
  }
}

const isBlank = (n: XNode) => n.t === 'text' && !n.v.trim();
const preserves = (el: El) => el.attrs.some((a) => /^xml:space=["']preserve["']$/.test(a));

/** Exactly as read (used for mixed content and xml:space="preserve"). */
function raw(n: XNode): string {
  if (n.t !== 'el') return n.v;
  const open = `<${n.name}${n.attrs.map((a) => ' ' + a).join('')}`;
  return n.selfClose ? `${open}/>` : `${open}>${n.children.map(raw).join('')}</${n.name}>`;
}

export interface XmlFormat { indent: string; comments: boolean }

/** Pretty-print. Element-only content is re-indented; text and mixed content stay exactly as written. */
export function prettyXml(nodes: XNode[], o: XmlFormat): string {
  const lines: string[] = [];
  const walk = (n: XNode, ind: string) => {
    if (n.t === 'comment' && !o.comments) return;
    if (n.t === 'text') { if (n.v.trim()) lines.push(ind + n.v.trim()); return; }
    if (n.t !== 'el') { lines.push(ind + n.v); return; }
    const kids = n.children.filter((c) => o.comments || c.t !== 'comment');
    const elementOnly = kids.every((c) => c.t === 'el' || c.t === 'comment' || c.t === 'pi' || isBlank(c));
    const head = `<${n.name}${n.attrs.map((a) => ' ' + a).join('')}`;
    if (n.selfClose) lines.push(`${ind}${head}/>`);
    else if (!kids.length || preserves(n) || !elementOnly || kids.every(isBlank)) lines.push(ind + raw({ ...n, children: kids.every(isBlank) && !preserves(n) ? [] : kids }));
    else {
      lines.push(`${ind}${head}>`);
      for (const c of kids) walk(c, ind + o.indent);
      lines.push(`${ind}</${n.name}>`);
    }
  };
  for (const n of nodes) walk(n, '');
  return lines.join('\n') + '\n';
}

/** Minify: drop whitespace between elements (not inside text or mixed content) and, optionally, comments. */
export function minifyXml(nodes: XNode[], o: Pick<XmlFormat, 'comments'>): string {
  const walk = (n: XNode): string => {
    if (n.t === 'comment') return o.comments ? n.v : '';
    if (n.t !== 'el') return n.v;
    if (n.selfClose) return raw(n);
    const kids = n.children.filter((c) => o.comments || c.t !== 'comment');
    const elementOnly = kids.every((c) => c.t !== 'text' && c.t !== 'cdata' || isBlank(c));
    if (preserves(n) || !elementOnly) return raw({ ...n, children: kids });
    return `<${n.name}${n.attrs.map((a) => ' ' + a).join('')}>${kids.filter((c) => !isBlank(c)).map(walk).join('')}</${n.name}>`;
  };
  return nodes.filter((n) => !isBlank(n)).map(walk).join('');
}
