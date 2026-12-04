// Output sizes per platform. Kept apart from the layout code so the page's first paint can show the size without it.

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
