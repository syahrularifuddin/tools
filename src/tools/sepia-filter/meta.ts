import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'sepia-filter',
  name: 'Sepia Filter',
  description: 'Give a photo a warm brown, old-print sepia tone, from a hint to the full effect.',
  category: 'images',
  keywords: ['sepia', 'brown', 'old photo', 'antique', 'vintage', 'tone'],
  aliases: ['efek sepia', 'foto jadul', 'sepia tone'],
  icon: 'sun-dim',
  related: ['image-effects', 'image-filters'],
  engine: 'image-effects',
  props: { effect: 'sepia' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The classic sepia matrix is applied to each pixel: <code>R′ = 0.393 R + 0.769 G + 0.189 B</code>, <code>G′ = 0.349 R + 0.686 G + 0.168 B</code>, <code>B′ = 0.272 R + 0.534 G + 0.131 B</code> (clipped to 255). It is the same transform as CSS <code>sepia()</code>.</p><p>Strength blends the toned image with the original.</p>`;

export const e2e: ToolExtras['e2e'] = { upload: { Image: 'sample.png' }, expect: ['sample-sepia.png', '96 × 64'] };
