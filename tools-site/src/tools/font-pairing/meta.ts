import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'font-pairing',
  name: 'Font Pairing',
  description: 'Heading and body font pairs from fonts already on your device, with a live preview and CSS.',
  category: 'design',
  keywords: ['font', 'pairing', 'typography', 'font stack', 'heading', 'body', 'serif', 'sans', 'system fonts'],
  aliases: ['font combination', 'font pair', 'system font stack', 'pasangan font'],
  icon: 'a-large-small',
  related: ['font-inspector', 'type-scale', 'px-rem-converter'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Every pairing uses fonts that ship with operating systems, written as a <strong>font stack</strong>: a list of the usual faces on macOS and iOS, Windows, Android and Linux, ending in a generic family such as <code>serif</code>. The browser uses the first one it has, so no web font is ever downloaded and the page renders instantly. What you see in the preview is what your device has installed.</p>
<p>Good pairs contrast in one way (serif against sans, display against text) and agree in another (similar proportions or origins). The headline ratio is heading size ÷ body size; below about 1.5 the hierarchy starts to look flat.</p>
<p>The CSS sets the stacks as custom properties and gives sizes in rem, assuming the default 16 px root.</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { Pairing: 'sturdy', 'Heading size': '48' },
  expect: ['Slab serif + Verdana', 'Rockwell', 'font-size: 3rem', '2.82× the body size'],
};
