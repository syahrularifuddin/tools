// Colour looks, font stacks and the CSS-angle gradient helper shared by the image generators.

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
