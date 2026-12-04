// Place a photo on a platform-sized canvas: fill (crop to cover) or fit (whole photo, bars or a
// blurred copy behind). Pure maths; sizes come from social-image-maker.
import type { Rect } from '../image-resize/logic';
import { ratioCrop, type Anchor } from '../image-transform/logic';

export type Fit = 'fill' | 'fit' | 'blur';

/** Which part of the source to draw (`crop`) and where on the W × H canvas (`dst`). Whole pixels. */
export function placement(iw: number, ih: number, W: number, H: number, fit: Fit, anchor: Anchor = 'center'): { crop: Rect; dst: Rect } {
  if (fit === 'fill') return { crop: ratioCrop(iw, ih, W / H, anchor), dst: { x: 0, y: 0, w: W, h: H } };
  const k = Math.min(W / iw, H / ih);
  const w = Math.max(1, Math.min(W, Math.round(iw * k))), h = Math.max(1, Math.min(H, Math.round(ih * k)));
  return { crop: { x: 0, y: 0, w: iw, h: ih }, dst: { x: Math.round((W - w) / 2), y: Math.round((H - h) / 2), w, h } };
}


/** Tool options (toolState defaults). */
export const defaults = () => ({ size: 'instagram-post', w: '1200', h: '630', fit: 'fill', anchor: 'center', background: '#ffffff', format: 'jpeg', quality: 90 });
export type State = ReturnType<typeof defaults>;
