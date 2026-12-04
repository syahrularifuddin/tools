import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'image-effects',
  name: 'Image Effects',
  description: 'Twenty photo effects in one place: film looks, black and white, duotone, sketch, halftone, blur and more.',
  category: 'images',
  keywords: ['effects', 'filters', 'photo', 'image', 'sepia', 'grayscale', 'blur', 'sharpen', 'sketch', 'halftone'],
  aliases: ['efek foto', 'filter gambar', 'photo effects'],
  icon: 'wand-sparkles',
  related: ['image-filters', 'image-redact', 'color-extractor'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The image is decoded in your browser and every effect works on its raw pixels (red, green, blue and alpha, 0–255). Colour effects change each pixel on its own: matrices (sepia, hue shift, saturation), lookup tables (gamma, posterize, solarize) or a mapping of luminance <code>0.2126 R + 0.7152 G + 0.0722 B</code> (duotone, colorize, threshold). Neighbourhood effects look at nearby pixels: a fast three-pass box blur that approximates a Gaussian, unsharp masking, 3 × 3 kernels for emboss and Sobel edges, and block averages for pixel art and halftone dots.</p>
<p>The live preview runs on a copy scaled to at most 900 px; sizes in pixels (blur radius, dot spacing…) are scaled with it so it matches the result. The download is computed at full size (up to 50 megapixels) in a background worker and saved in the original format: PNG stays PNG, JPEG and WebP at 92 % quality, other formats as PNG. Photo metadata is not copied.</p>`;

export const e2e: ToolExtras['e2e'] = { upload: { Image: 'sample.png' }, fill: { Effect: 'sepia' }, expect: ['sample-sepia.png', '96 × 64'] };
