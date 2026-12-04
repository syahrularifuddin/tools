// Table of contents for Markdown, with GitHub-style heading anchors.

/** For each line: true if it belongs to a fenced code block (fence lines included). */
export function fencedMask(lines: string[]): boolean[] {
  const out: boolean[] = [];
  let fence = '';
  for (const l of lines) {
    const m = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(l);
    if (fence) {
      out.push(true);
      if (m && m[1][0] === fence[0] && m[1].length >= fence.length && !m[2].trim()) fence = '';
    } else if (m && !(m[1][0] === '`' && m[2].includes('`'))) {
      fence = m[1];
      out.push(true);
    } else out.push(false);
  }
  return out;
}

export interface Heading { level: number; text: string; slug: string; line: number }

/** Heading text as it reads once rendered: no links, emphasis, code ticks, tags or escapes. */
export function plainHeading(s: string): string {
  return s
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]*)\]\[[^\]]*\]/g, '$1')
    .replace(/<[^>]+>/g, '')
    .replace(/`+([^`]*?)`+/g, '$1')
    .replace(/~~(.+?)~~/g, '$1')
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/(?<![\p{L}\p{N}])__(.+?)__(?![\p{L}\p{N}])/gu, '$1')
    .replace(/\*(.+?)\*/g, '$1')
    .replace(/(?<![\p{L}\p{N}])_(.+?)_(?![\p{L}\p{N}])/gu, '$1')
    .replace(/\\([\\`*_{}[\]()#+\-.!|~<>])/g, '$1')
    .trim();
}

/** GitHub's anchor rule (as github-slugger): lowercase, drop punctuation and symbols, each space becomes "-". */
export function githubSlug(text: string): string {
  return text.toLowerCase().replace(/[^\p{L}\p{M}\p{N}\p{Pc} -]/gu, '').replace(/ /g, '-');
}

/** Dedupe like GitHub: "intro", "intro-1", "intro-2". */
export function slugger(): (text: string) => string {
  const seen = new Map<string, number>();
  return (text) => {
    const base = githubSlug(text);
    let slug = base;
    while (seen.has(slug)) {
      const n = seen.get(base)! + 1;
      seen.set(base, n);
      slug = `${base}-${n}`;
    }
    seen.set(slug, 0);
    return slug;
  };
}

const ATX = /^ {0,3}(#{1,6})(?:[ \t]+(.*?))?[ \t]*$/;
const SETEXT = /^ {0,3}(=+|-+)[ \t]*$/;
const NOT_PARA = /^ {0,3}(?:[>#]|[-*+][ \t]|\d+[.)][ \t]|(?:[-*_][ \t]*){3,}$)/;

export function headings(md: string): Heading[] {
  const lines = md.replace(/\r\n?/g, '\n').split('\n');
  const code = fencedMask(lines);
  const slug = slugger();
  const out: Heading[] = [];
  lines.forEach((l, i) => {
    if (code[i]) return;
    const a = ATX.exec(l);
    if (a) {
      const text = plainHeading((a[2] ?? '').replace(/(^|[ \t]+)#+$/, ''));
      out.push({ level: a[1].length, text, slug: slug(text), line: i + 1 });
      return;
    }
    const prev = lines[i - 1];
    const sx = SETEXT.exec(l);
    if (sx && i > 0 && !code[i - 1] && prev.trim() && !NOT_PARA.test(prev) && !/^ {4}/.test(prev)) {
      const text = plainHeading(prev);
      out.push({ level: sx[1][0] === '=' ? 1 : 2, text, slug: slug(text), line: i });
    }
  });
  return out;
}

export interface TocOpts { min: number; max: number; marker: '-' | '*' | '1.'; indent: number }

export function toc(list: Heading[], o: TocOpts): string {
  const picked = list.filter((h) => h.level >= o.min && h.level <= o.max && h.text);
  if (!picked.length) return '';
  const top = Math.min(...picked.map((h) => h.level));
  // Ordered items need at least 3 spaces so nested lists stay nested.
  const unit = o.marker === '1.' ? Math.max(o.indent, 3) : o.indent;
  return picked
    .map((h) => `${' '.repeat((h.level - top) * unit)}${o.marker} [${h.text.replace(/([[\]])/g, '\\$1')}](#${h.slug})`)
    .join('\n');
}

const BLOCK = /<!--\s*toc\s*-->[\s\S]*?<!--\s*tocstop\s*-->/i;

/** Put the TOC between <!-- toc --> and <!-- tocstop --> (replacing an older one), or after the first H1, or at the top. */
export function insertToc(md: string, tocText: string): string {
  const block = `<!-- toc -->\n\n${tocText}\n\n<!-- tocstop -->`;
  if (BLOCK.test(md)) return md.replace(BLOCK, () => block);
  const marker = /<!--\s*toc\s*-->/i;
  if (marker.test(md)) return md.replace(marker, () => block);
  const h1 = headings(md).find((h) => h.level === 1);
  if (!h1) return `${block}\n\n${md}`;
  const lines = md.replace(/\r\n?/g, '\n').split('\n');
  const at = SETEXT.test(lines[h1.line] ?? '') && !ATX.test(lines[h1.line - 1]) ? h1.line + 1 : h1.line;
  return [...lines.slice(0, at), '', block, '', ...lines.slice(at).join('\n').replace(/^\n+/, '').split('\n')].join('\n');
}
