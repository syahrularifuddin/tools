// Social image layout: sizes per platform, text wrapping and fitting, cover-fit for a background photo.
// Pure: text width comes from a `measure` callback so the canvas stays in Tool.svelte.

export interface SizePreset { id: string; label: string; w: number; h: number; file: string; safe?: { w: number; h: number } }

export const SIZES: SizePreset[] = [
  { id: 'og', label: 'Open Graph / link preview', w: 1200, h: 630, file: 'og-image' },
  { id: 'instagram-post', label: 'Instagram post (square)', w: 1080, h: 1080, file: 'instagram-post' },
  { id: 'instagram-portrait', label: 'Instagram post (portrait 4:5)', w: 1080, h: 1350, file: 'instagram-post' },
  { id: 'instagram-story', label: 'Instagram story / Reels', w: 1080, h: 1920, file: 'instagram-story', safe: { w: 1080, h: 1420 } },
  { id: 'x-post', label: 'X post (16:9)', w: 1600, h: 900, file: 'x-post' },
  { id: 'x-header', label: 'X header', w: 1500, h: 500, file: 'x-header' },
  { id: 'linkedin-post', label: 'LinkedIn post', w: 1200, h: 627, file: 'linkedin-post' },
  { id: 'linkedin-banner', label: 'LinkedIn banner', w: 1584, h: 396, file: 'linkedin-banner' },
  { id: 'youtube-thumbnail', label: 'YouTube thumbnail', w: 1280, h: 720, file: 'youtube-thumbnail' },
  { id: 'youtube-banner', label: 'YouTube channel banner', w: 2560, h: 1440, file: 'youtube-banner', safe: { w: 1546, h: 423 } },
  { id: 'custom', label: 'Custom size', w: 1200, h: 630, file: 'social-image' },
];

export const MAX_SIDE = 4096;

export function sizeFor(id: string, cw: number, ch: number): { w: number; h: number; file: string; safe?: { w: number; h: number } } | { error: string } {
  const p = SIZES.find((x) => x.id === id) ?? SIZES[0];
  if (p.id !== 'custom') return p;
  if (!Number.isInteger(cw) || !Number.isInteger(ch)) return { error: 'Width and height must be whole numbers of pixels.' };
  if (cw < 16 || ch < 16 || cw > MAX_SIDE || ch > MAX_SIDE) return { error: `Width and height must be between 16 and ${MAX_SIDE} px.` };
  return { w: cw, h: ch, file: p.file };
}

/** The box text must stay inside: the platform's safe area (centred) inset by padding, or the canvas inset by padding. */
export function contentBox(w: number, h: number, padding: number, safe?: { w: number; h: number }) {
  const bw = safe ? Math.min(w, safe.w) : w, bh = safe ? Math.min(h, safe.h) : h;
  const pad = Math.round(Math.min(bw, bh) * padding);
  return { x: (w - bw) / 2 + pad, y: (h - bh) / 2 + pad, w: Math.max(1, bw - pad * 2), h: Math.max(1, bh - pad * 2) };
}

/** Greedy word wrap. Words longer than the line are broken by character. Blank lines are kept. */
export function wrapText(text: string, maxWidth: number, measure: (s: string) => number): string[] {
  const out: string[] = [];
  for (const para of text.replace(/\r\n?/g, '\n').split('\n')) {
    const words = para.split(/[ \t]+/).filter(Boolean);
    if (!words.length) { out.push(''); continue; }
    let line = '';
    for (let word of words) {
      const tryLine = line ? `${line} ${word}` : word;
      if (measure(tryLine) <= maxWidth) { line = tryLine; continue; }
      if (line) { out.push(line); line = ''; }
      while (measure(word) > maxWidth && word.length > 1) {
        let n = word.length - 1;
        while (n > 1 && measure(word.slice(0, n)) > maxWidth) n--;
        out.push(word.slice(0, n));
        word = word.slice(n);
      }
      line = word;
    }
    out.push(line);
  }
  return out;
}

/** Text scale for a content box: 1 for an 860 px wide box; short wide banners are limited by height. */
export const textUnit = (box: { w: number; h: number }) => Math.min(box.w / 860, box.h / 320);

export interface TextBlock { lines: string[]; size: number; lineHeight: number }
export interface Layout { title: TextBlock; subtitle: TextBlock; footer: TextBlock; gap: number; height: number }

/**
 * Wrap title, subtitle and footer into the box and shrink all three together until they fit.
 * `measure(text, px, role)` returns the width of `text` at font size `px`.
 * `scale` is the user's text size multiplier (1 = default).
 */
export function fitText(
  parts: { title: string; subtitle: string; footer: string },
  box: { w: number; h: number },
  measure: (s: string, px: number, role: 'title' | 'subtitle' | 'footer') => number,
  scale = 1,
): Layout {
  const unit = textUnit(box);
  let k = Math.max(0.1, scale);
  let last: Layout | null = null;
  for (let i = 0; i < 60; i++) {
    const tSize = Math.max(8, Math.round(76 * unit * k));
    const sSize = Math.max(6, Math.round(34 * unit * k));
    const fSize = Math.max(6, Math.round(24 * unit * Math.min(k, 1.4)));
    const block = (text: string, size: number, lh: number, role: 'title' | 'subtitle' | 'footer'): TextBlock => ({
      lines: text.trim() ? wrapText(text.trim(), box.w, (s) => measure(s, size, role)) : [], size, lineHeight: Math.round(size * lh),
    });
    const title = block(parts.title, tSize, 1.15, 'title');
    const subtitle = block(parts.subtitle, sSize, 1.35, 'subtitle');
    const footer = block(parts.footer, fSize, 1.3, 'footer');
    const gap = Math.round(sSize * 0.8);
    const h = (b: TextBlock) => b.lines.length * b.lineHeight;
    const height = h(title) + (subtitle.lines.length ? gap + h(subtitle) : 0) + (footer.lines.length ? gap * 2 + h(footer) : 0);
    last = { title, subtitle, footer, gap, height };
    if (height <= box.h || tSize <= 8) break;
    k *= 0.92;
  }
  return last!;
}

/** Source rectangle that covers a w×h target with an iw×ih image, centred (CSS object-fit: cover). */
export function coverRect(iw: number, ih: number, w: number, h: number) {
  const s = Math.max(w / iw, h / ih);
  const sw = w / s, sh = h / s;
  return { sx: (iw - sw) / 2, sy: (ih - sh) / 2, sw, sh };
}

/** Canvas gradient endpoints matching CSS linear-gradient(<angle>deg): 0 points up, 90 right. */
export function gradientLine(w: number, h: number, angleDeg: number) {
  const a = (angleDeg * Math.PI) / 180;
  const dx = Math.sin(a), dy = -Math.cos(a);
  const half = (Math.abs(w * dx) + Math.abs(h * dy)) / 2;
  const cx = w / 2, cy = h / 2;
  const r = (n: number) => Math.round(n * 1e6) / 1e6 + 0; // + 0 turns -0 into 0
  return { x0: r(cx - dx * half), y0: r(cy - dy * half), x1: r(cx + dx * half), y1: r(cy + dy * half) };
}

export interface Look { id: string; label: string; bg1: string; bg2: string; fg: string; accent: string }
export const LOOKS: Look[] = [
  { id: 'ink', label: 'Ink', bg1: '#111827', bg2: '#1e293b', fg: '#f8fafc', accent: '#60a5fa' },
  { id: 'ocean', label: 'Ocean', bg1: '#1d4ed8', bg2: '#0891b2', fg: '#ffffff', accent: '#a5f3fc' },
  { id: 'sunset', label: 'Sunset', bg1: '#f97316', bg2: '#db2777', fg: '#ffffff', accent: '#fde68a' },
  { id: 'paper', label: 'Paper', bg1: '#faf7f0', bg2: '#efe8da', fg: '#1f2329', accent: '#c2410c' },
  { id: 'forest', label: 'Forest', bg1: '#064e3b', bg2: '#15803d', fg: '#f0fdf4', accent: '#bef264' },
  { id: 'grape', label: 'Grape', bg1: '#4c1d95', bg2: '#be185d', fg: '#fdf4ff', accent: '#f9a8d4' },
];

export const FONTS: Record<string, string> = {
  sans: 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
  serif: 'ui-serif, Georgia, Cambria, "Times New Roman", Times, serif',
  mono: 'ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace',
  rounded: 'ui-rounded, "SF Pro Rounded", "Nunito", "Segoe UI", system-ui, sans-serif',
};
