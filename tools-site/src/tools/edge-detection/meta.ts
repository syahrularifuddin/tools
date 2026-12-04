import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'edge-detection',
  name: 'Edge Detection',
  description: 'Find the outlines in a photo with the Sobel operator: light edges on black, or dark lines on white.',
  category: 'images',
  keywords: ['edge', 'sobel', 'outline', 'contour', 'lines', 'computer vision'],
  aliases: ['deteksi tepi', 'garis tepi', 'sobel filter'],
  icon: 'scan-line',
  related: ['image-effects', 'image-filters'],
  engine: 'image-effects',
  props: { effect: 'edges' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The Sobel operator measures how fast brightness changes at each pixel. Two 3 × 3 kernels give the horizontal and vertical gradients <code>Gx</code> and <code>Gy</code>; the edge strength is <code>√(Gx² + Gy²)</code>, capped at 255. Flat areas are 0 (black), sharp edges bright.</p><p>"Dark lines on white" inverts the result, which prints better and looks like a line drawing.</p>`;

export const e2e: ToolExtras['e2e'] = { upload: { Image: 'sample.png' }, expect: ['sample-edges.png', '96 × 64'] };
