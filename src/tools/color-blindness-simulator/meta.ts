import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'color-blindness-simulator',
  name: 'Color Blindness Simulator',
  description: 'See a palette or an image as people with protanopia, deuteranopia, tritanopia and more see it.',
  category: 'design',
  keywords: ['color blindness', 'colour blindness', 'cvd', 'deuteranopia', 'protanopia', 'tritanopia', 'accessibility', 'palette', 'daltonism'],
  aliases: ['simulasi buta warna', 'buta warna', 'colorblind simulator'],
  icon: 'eye',
  related: ['image-color-blindness', 'contrast-checker', 'color-extractor'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Colours are converted to linear light and multiplied by the simulation matrices of Machado, Oliveira and Fernandes (2009), a physiological model of how the cone responses shift. The "-opia" types (a cone type missing) use the full-severity matrices; the "-anomaly" types (a cone type shifted) use severity 0.6, a typical mild-to-moderate case. Achromatopsia keeps only luminance <code>0.2126 R + 0.7152 G + 0.0722 B</code>. Results are converted back to sRGB.</p>
<p>A pair of palette colours is flagged when it is clearly distinct for normal vision but closer than 0.06 in OKLab once simulated. That is a rule of thumb, not a guarantee: real vision varies from person to person, and screens differ. Don't rely on colour alone; add labels, patterns or a lightness difference.</p>
<p>Images are processed in a background worker in this tab and never uploaded.</p>`;

export const e2e: ToolExtras['e2e'] = { upload: { Image: 'sample.png' }, fill: { 'Vision type': 'protanopia' }, expect: ['Hard to tell apart', 'sample-protanopia.png'] };
