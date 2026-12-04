// Find every link in Markdown: inline links and images, reference links and definitions, autolinks,
// HTML <a>/<img>, and bare URLs. Fenced code blocks and inline code are skipped.
import { fencedMask } from '../markdown-toc/fence';

export type Kind = 'link' | 'image' | 'reference' | 'autolink' | 'bare';
export interface Found { kind: Kind; text: string; url: string; line: number }

export const KIND_LABEL: Record<Kind, string> = {
  link: 'Link', image: 'Image', reference: 'Reference definition', autolink: 'Autolink', bare: 'Bare URL',
};

// A URL may contain one level of balanced parentheses, e.g. Wikipedia links.
const DEST = String.raw`<([^<>\n]*)>|((?:[^\s()<>]|\([^\s()]*\))+)`;
const TITLE = String.raw`(?:\s+(?:"[^"]*"|'[^']*'|\([^)]*\)))?`;
const IMAGE = new RegExp(String.raw`!\[([^\]]*)\]\(\s*(?:${DEST})${TITLE}\s*\)`, 'g');
const LINK = new RegExp(String.raw`\[((?:[^\[\]]|\[[^\]]*\])*)\]\(\s*(?:${DEST})${TITLE}\s*\)`, 'g');
const REF_USE = /\[((?:[^[\]]|\[[^\]]*\])+)\]\[([^\]]*)\]/g;
const DEF = /^ {0,3}\[([^\]]+)\]:\s*(?:<([^<>]*)>|(\S+))(?:\s+(?:"[^"]*"|'[^']*'|\([^)]*\)))?\s*$/;
const AUTOLINK = /<((?:https?|ftp|mailto):[^\s<>]+|[^\s<>@"]+@[^\s<>@"]+\.[^\s<>"]+)>/gi;
const HTML_A = /<a\s[^>]*?href\s*=\s*(?:"([^"]*)"|'([^']*)')[^>]*>([\s\S]*?)<\/a>/gi;
const HTML_IMG = /<img\s[^>]*?src\s*=\s*(?:"([^"]*)"|'([^']*)')[^>]*>/gi;
const BARE = /\b(?:https?:\/\/|www\.)[^\s<>]+/gi;

const norm = (label: string) => label.trim().replace(/\s+/g, ' ').toLowerCase();
const blank = (s: string) => ' '.repeat(s.length);

/** GFM trims trailing punctuation and unbalanced closing parentheses from bare URLs. */
export function trimBare(url: string): string {
  let u = url.replace(/[.,:;!?'"*_~]+$/, '');
  while (u.endsWith(')') && (u.match(/\)/g) ?? []).length > (u.match(/\(/g) ?? []).length) u = u.slice(0, -1).replace(/[.,:;!?'"*_~]+$/, '');
  return u;
}

export function extractLinks(md: string): Found[] {
  const lines = md.replace(/\r\n?/g, '\n').split('\n');
  const code = fencedMask(lines);
  const defs = new Map<string, string>();
  const isDef: boolean[] = lines.map((l, i) => {
    const m = !code[i] && DEF.exec(l);
    if (m && !defs.has(norm(m[1]))) defs.set(norm(m[1]), m[2] ?? m[3]);
    return !!m;
  });

  const out: Found[] = [];
  lines.forEach((raw, i) => {
    if (code[i]) return;
    const line = i + 1;
    const add = (kind: Kind, text: string, url: string) => { if (url.trim()) out.push({ kind, text: text.trim(), url: url.trim(), line }); };
    if (isDef[i]) {
      const m = DEF.exec(raw)!;
      add('reference', m[1], m[2] ?? m[3]);
      return;
    }
    let l = raw.replace(/(`+)[^`]*?\1/g, blank);
    l = l.replace(HTML_IMG, (m, a, b) => { add('image', '', a ?? b); return blank(m); });
    l = l.replace(HTML_A, (m, a, b, text) => { add('link', text.replace(/<[^>]+>/g, ''), a ?? b); return blank(m); });
    // Images first, so a linked image [![alt](img)](url) yields the image and then the link.
    l = l.replace(IMAGE, (m, alt, angle, plain) => { add('image', alt, angle ?? plain); return alt + blank(m).slice(alt.length); });
    l = l.replace(LINK, (m, text, angle, plain) => { add('link', text, angle ?? plain); return blank(m); });
    l = l.replace(REF_USE, (m, text, id) => {
      const url = defs.get(norm(id || text));
      if (url) add('link', text, url);
      return url ? blank(m) : m;
    });
    l = l.replace(AUTOLINK, (m, url: string) => { add('autolink', '', url.includes(':') ? url : `mailto:${url}`); return blank(m); });
    for (const m of l.matchAll(BARE)) add('bare', '', trimBare(m[0]));
  });
  return out;
}

export function dedupe(list: Found[]): Found[] {
  const seen = new Set<string>();
  return list.filter((f) => !seen.has(f.url) && !!seen.add(f.url));
}
