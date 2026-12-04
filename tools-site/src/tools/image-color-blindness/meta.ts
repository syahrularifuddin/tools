import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'image-color-blindness',
  name: 'Image Color Blindness Check',
  description: 'Check a screenshot, chart or photo as people with colour vision deficiencies see it.',
  category: 'images',
  keywords: ['color blindness', 'colour blind', 'image', 'screenshot', 'chart', 'accessibility', 'deuteranopia', 'protanopia'],
  aliases: ['cek buta warna gambar', 'colorblind image', 'cvd image'],
  icon: 'scan-eye',
  related: ['color-blindness-simulator', 'image-effects'],
  engine: 'color-blindness-simulator',
  props: { focus: 'image' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Every pixel is converted to linear light and multiplied by the matrix for the chosen vision type (Machado, Oliveira and Fernandes 2009; full severity for the "-opia" types, 0.6 for the "-anomaly" types), then converted back. The preview runs on a scaled copy; the download is made at full size in a background worker.</p>
<p>Use it on charts, maps and interfaces: if two series or states merge into one colour, add labels, patterns or a lightness difference. Simulation is an approximation; individual vision varies.</p>`;

export const e2e: ToolExtras['e2e'] = { upload: { Image: 'sample.png' }, expect: ['sample-deuteranopia.png', '96 × 64'] };
