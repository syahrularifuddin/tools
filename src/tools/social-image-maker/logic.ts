// Social image layout: sizes per platform, text wrapping and fitting, cover-fit for a background photo.
// Pure: text width comes from a `measure` callback so the canvas stays in draw.ts.

// Sizes live in sizes.ts (needed at first paint); the layout below loads with the drawing (draw.ts).
export { SIZES, MAX_SIDE, sizeFor, type SizePreset } from './sizes';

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

// Shared with code-to-image and background-generator, which load only that small module up front.
export { gradientLine, LOOKS, FONTS, type Look } from './looks';
