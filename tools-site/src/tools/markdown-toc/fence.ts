// Shared with markdown-link-extractor, which needs only this from markdown-toc.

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
