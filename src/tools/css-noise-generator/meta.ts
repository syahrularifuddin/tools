import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'css-noise-generator',
  name: 'CSS Noise Generator',
  description: 'Grainy noise textures as an inline SVG data URI for CSS backgrounds: no image file to host.',
  category: 'design',
  keywords: ['noise', 'grain', 'texture', 'css', 'svg', 'feturbulence', 'background', 'data uri'],
  aliases: ['grain generator', 'noise texture css', 'tekstur noise'],
  icon: 'cloud-fog',
  related: ['css-pattern-generator', 'gradient-generator', 'mesh-gradient-generator'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The grain comes from the SVG filter <code>feTurbulence</code>, which draws Perlin noise. The tool writes a tiny SVG (one filter and one rectangle), URL-encodes it and puts it straight into <code>background-image: url("data:image/svg+xml,…")</code>, so the texture travels inside your CSS.</p>
<ul>
<li>Base frequency sets the grain size (higher is finer); octaves add layers of detail.</li>
<li>Fractal noise looks like soft grain; turbulence has sharper, vein-like ridges.</li>
<li>Greyscale grain adds <code>feColorMatrix type="saturate" values="0"</code>. <code>stitchTiles</code> keeps the tile edges seamless.</li>
<li>The blend mode mixes the grain with the base colour (<code>background-blend-mode</code>).</li>
</ul>`;

export const e2e: ToolExtras['e2e'] = { fill: { Octaves: '3' }, expect: ["numOctaves%3D'3'", 'background-blend-mode: overlay'] };
