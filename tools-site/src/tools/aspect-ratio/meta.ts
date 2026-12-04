import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'aspect-ratio',
  name: 'Aspect Ratio Calculator',
  description: 'Simplify width × height to a ratio, find the nearest common one and resize without distortion.',
  category: 'design',
  keywords: ['aspect ratio', 'ratio', '16:9', '4:3', '21:9', 'resize', 'dimensions', 'gcd'],
  aliases: ['ratio calculator', 'resize image ratio', 'rasio aspek'],
  icon: 'ratio',
  related: ['resolution-calculator', 'dpi-print-size', 'golden-ratio'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The ratio is <code>width ÷ g : height ÷ g</code>, where <code>g</code> is the greatest common divisor of the two sides (Euclid's algorithm). 1920 × 1080 has g = 120, giving 16:9. Decimal sides are scaled to whole numbers first.</p>
<p>The nearest common ratio is the one whose value is closest to <code>width ÷ height</code> on a logarithmic scale, with the error shown as a percentage. Portrait sizes are compared with the flipped ratios (9:16, 3:4…). Ultrawide "21:9" is taken as 64:27 (2560 × 1080).</p>
<p>Resizing keeps the ratio: <code>new height = new width × ratio height ÷ ratio width</code>.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Width: '2560', Height: '1080' }, expect: '64:27' };
