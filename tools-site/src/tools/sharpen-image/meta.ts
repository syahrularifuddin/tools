import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'sharpen-image',
  name: 'Sharpen Image',
  description: 'Make a soft photo crisper with an unsharp mask: choose the amount and radius.',
  category: 'images',
  keywords: ['sharpen', 'unsharp mask', 'crisp', 'detail', 'clarity', 'enhance'],
  aliases: ['pertajam foto', 'tajamkan gambar', 'unsharp mask'],
  icon: 'zap',
  related: ['image-effects', 'image-filters'],
  engine: 'image-effects',
  props: { effect: 'sharpen' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Unsharp masking: a blurred copy is subtracted from the original to find the fine detail, which is then added back, amplified: <code>out = original + amount × (original − blurred)</code>. The radius sets how fine the detail is (1–2 px for crispness, larger for local contrast). Too much amount gives bright halos along edges.</p>`;

export const e2e: ToolExtras['e2e'] = { upload: { Image: 'sample.png' }, expect: ['sample-sharpen.png', '96 × 64'] };
