import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'resolution-calculator',
  name: 'Screen Resolution Calculator',
  description: 'Megapixels, aspect ratio and pixel count of a resolution, plus PPI and dot pitch for a screen size.',
  category: 'design',
  keywords: ['resolution', 'ppi', 'dpi', 'pixel density', 'megapixels', 'dot pitch', 'screen size', '4k', '1080p', 'monitor'],
  aliases: ['ppi calculator', 'pixel density calculator', 'megapixel calculator', 'resolusi layar'],
  icon: 'monitor',
  related: ['aspect-ratio', 'dpi-print-size', 'viewport-units'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Total pixels = <code>width × height</code>; megapixels = total ÷ 1,000,000. The aspect ratio is both sides divided by their greatest common divisor.</p>
<p>Pixel density uses the diagonal: <code>PPI = √(width² + height²) ÷ diagonal in inches</code>. Dot pitch is the distance between pixel centres, <code>25.4 mm ÷ PPI</code>, and the panel's width and height are <code>pixels ÷ PPI</code>. A diagonal in centimetres is divided by 2.54 first. Square pixels are assumed.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Width: '3840', Height: '2160', 'Screen diagonal': '27' }, expect: ['8.29 MP', '163.2 PPI'] };
