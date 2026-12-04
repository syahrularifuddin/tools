import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'contrast-checker',
  name: 'Contrast Checker',
  description: 'WCAG 2 contrast ratio for text and UI colours, AA and AAA results, APCA Lc and a passing colour.',
  category: 'design',
  keywords: ['contrast', 'wcag', 'accessibility', 'a11y', 'aa', 'aaa', 'apca', 'color', 'colour', 'ratio', 'text'],
  aliases: ['color contrast checker', 'wcag contrast', 'kontras warna', 'accessible colors'],
  icon: 'contrast',
  related: ['color-tools', 'palette-generator'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The WCAG 2.x contrast ratio is <code>(L1 + 0.05) ÷ (L2 + 0.05)</code>, where L1 is the relative luminance of the lighter colour and L2 of the darker one, and luminance is <code>0.2126 R + 0.7152 G + 0.0722 B</code> on linearised sRGB. It runs from 1:1 to 21:1.</p>
<ul>
<li><strong>Normal text</strong>: AA needs 4.5:1, AAA needs 7:1 (success criteria 1.4.3 and 1.4.6).</li>
<li><strong>Large text</strong> (at least 24 px, or 18.66 px bold): AA 3:1, AAA 4.5:1.</li>
<li><strong>UI components and graphics</strong> (borders of inputs, icons, focus rings): 3:1 (1.4.11).</li>
</ul>
<p>The ratio is compared unrounded, so 4.49:1 fails AA. A translucent colour is first blended over the background (and a translucent background over white).</p>
<p><strong>APCA</strong> (the Advanced Perceptual Contrast Algorithm, APCA-W3 0.0.98G constants) is shown for information only: it is a candidate method, not part of WCAG 2. Its Lc value is signed: positive for dark text on light, negative for light on dark.</p>
<p>The suggested colours keep the text colour's OKLCH hue and chroma and move its lightness as little as possible until the ratio passes.</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { 'Text colour': '#767676', Background: '#ffffff' },
  expect: ['4.54:1', 'Normal text AA', 'Lc'],
};
