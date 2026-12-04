import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'svg-inspector',
  name: 'SVG Inspector',
  description: 'Check an SVG’s size, viewBox and elements, and flag scripts, event handlers and external links.',
  category: 'images',
  keywords: ['svg', 'inspect', 'viewbox', 'elements', 'script', 'security', 'xss'],
  aliases: ['svg checker', 'svg analyzer', 'cek svg'],
  icon: 'scan-search',
  engine: 'svg-tools',
  props: { mode: 'inspect' },
  related: ['svg-tools', 'svg-optimizer', 'svg-to-png'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The SVG is parsed as XML here and every element is counted by tag name. Size comes from <code>width</code>/<code>height</code>, then the <code>viewBox</code>, then the browser default of 300 × 150.</p>
<p>Safety checks look for things that matter when an SVG is opened directly or pasted into a page: <code>&lt;script&gt;</code> elements, <code>on…</code> event handler attributes, <code>javascript:</code> links, <code>&lt;foreignObject&gt;</code> (HTML inside SVG), and references to other files: <code>href</code>/<code>xlink:href</code> that aren't <code>#ids</code> or <code>data:</code> URLs, plus CSS <code>url(…)</code> and <code>@import</code>.</p>
<p>The preview here is an image, so none of these run or load while you inspect.</p>`;

export const e2e: ToolExtras['e2e'] = {
  upload: { 'SVG file': 'sample.svg' },
  expect: ['120 × 80 px', 'sample.svg', 'No scripts', 'circle'],
};
