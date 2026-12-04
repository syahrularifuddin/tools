import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'blur-image',
  name: 'Blur Image',
  description: 'Soften a whole photo with a smooth Gaussian-style blur, from a slight soften to a heavy blur.',
  category: 'images',
  keywords: ['blur', 'gaussian', 'soften', 'smooth', 'defocus', 'background'],
  aliases: ['buramkan foto', 'blur gambar', 'gaussian blur'],
  icon: 'droplet',
  related: ['image-effects', 'image-filters'],
  engine: 'image-effects',
  props: { effect: 'blur', blurb: 'To hide faces or text, use the image redactor instead: it guarantees nothing can be recovered.' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Three passes of a box blur in each direction approximate a Gaussian blur, so the cost does not grow with the radius. Edges are extended outward so the borders don't darken. The radius is in image pixels, so the preview (a scaled copy) looks the same as the full-size result.</p><p>A plain blur can sometimes be partly reversed; for hiding sensitive details use Redact Image.</p>`;

export const e2e: ToolExtras['e2e'] = { upload: { Image: 'sample.png' }, expect: ['sample-blur.png', '96 × 64'] };
