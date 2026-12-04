// What the code-to-image page needs at first paint: the menus and the input checks. The highlighter
// and the drawing (logic.ts, draw.ts) load after the page does.

export const LANG_OPTIONS = [
  { value: 'typescript', label: 'TypeScript' },
  { value: 'javascript', label: 'JavaScript' },
  { value: 'python', label: 'Python' },
  { value: 'html', label: 'HTML / XML' },
  { value: 'css', label: 'CSS' },
  { value: 'json', label: 'JSON' },
  { value: 'bash', label: 'Shell (Bash)' },
  { value: 'sql', label: 'SQL' },
  { value: 'go', label: 'Go' },
  { value: 'rust', label: 'Rust' },
  { value: 'java', label: 'Java / C#' },
  { value: 'c', label: 'C / C++' },
  { value: 'php', label: 'PHP' },
  { value: 'plain', label: 'Plain text' },
];

export const THEME_OPTIONS = [
  { value: 'night', label: 'Night (dark)' },
  { value: 'dusk', label: 'Dusk (dark)' },
  { value: 'day', label: 'Day (light)' },
  { value: 'paper', label: 'Paper (light)' },
];

/** Expand tabs to spaces, drop \r, trim trailing blank lines, and remove the common indent. */
export function prepare(code: string, tabWidth: number): string {
  const lines = code.replace(/\r\n?/g, '\n').split('\n').map((l) => {
    let col = 0, s = '';
    for (const ch of l) {
      if (ch === '\t') { const n = tabWidth - (col % tabWidth); s += ' '.repeat(n); col += n; } else { s += ch; col++; }
    }
    return s.replace(/\s+$/, '');
  });
  while (lines.length > 1 && !lines[lines.length - 1]) lines.pop();
  while (lines.length > 1 && !lines[0]) lines.shift();
  const indent = Math.min(...lines.filter((l) => l.trim()).map((l) => /^ */.exec(l)![0].length));
  return Number.isFinite(indent) && indent > 0 ? lines.map((l) => l.slice(indent)).join('\n') : lines.join('\n');
}

export const MAX_LINES = 400;
export const MAX_COLS = 240;

export function validate(code: string): string | null {
  if (!code.trim()) return 'Paste some code to make an image.';
  const lines = code.split('\n');
  if (lines.length > MAX_LINES) return `That's ${lines.length} lines; an image fits ${MAX_LINES} at most. Pick the part that matters.`;
  if (lines.some((l) => l.length > MAX_COLS)) return `A line is longer than ${MAX_COLS} characters. Wrap it, or it will be unreadable in an image.`;
  return null;
}
