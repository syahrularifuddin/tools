// What the background generator's first paint needs: the size and pattern menus and the file name.

export const SIZES = [
  { id: '1920x1080', label: 'Desktop Full HD · 1920 × 1080' },
  { id: '2560x1440', label: 'Desktop QHD · 2560 × 1440' },
  { id: '3840x2160', label: 'Desktop 4K · 3840 × 2160' },
  { id: '1440x900', label: 'Laptop · 1440 × 900' },
  { id: '1170x2532', label: 'Phone (tall) · 1170 × 2532' },
  { id: '1080x1920', label: 'Phone / story · 1080 × 1920' },
  { id: '1080x1080', label: 'Square · 1080 × 1080' },
  { id: '1200x630', label: 'Link preview · 1200 × 630' },
  { id: '512x512', label: 'Tile · 512 × 512' },
  { id: 'custom', label: 'Custom size' },
];

export const MAX_SIDE = 8192;
export const MAX_PIXELS = 40_000_000;

export function resolveSize(id: string, cw: number, ch: number): { w: number; h: number } | { error: string } {
  const m = /^(\d+)x(\d+)$/.exec(id);
  const [w, h] = m ? [Number(m[1]), Number(m[2])] : [cw, ch];
  if (!Number.isInteger(w) || !Number.isInteger(h)) return { error: 'Width and height must be whole pixels.' };
  if (w < 1 || h < 1 || w > MAX_SIDE || h > MAX_SIDE) return { error: `Width and height must be between 1 and ${MAX_SIDE} px.` };
  if (w * h > MAX_PIXELS) return { error: 'That is more than 40 megapixels, too big to draw in a browser tab.' };
  return { w, h };
}

export const PATTERNS = [
  { value: 'none', label: 'None' }, { value: 'dots', label: 'Dots' }, { value: 'grid', label: 'Grid' },
  { value: 'stripes', label: 'Stripes' }, { value: 'diagonal', label: 'Diagonal stripes' }, { value: 'checks', label: 'Checkerboard' },
  { value: 'zigzag', label: 'Zigzag' }, { value: 'plus', label: 'Plus signs' },
];

export const fileName = (prefix: string, w: number, h: number, ext: string) => `${prefix}-${w}x${h}.${ext}`;
