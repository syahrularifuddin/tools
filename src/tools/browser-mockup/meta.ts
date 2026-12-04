import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'browser-mockup',
  name: 'Browser Mockup',
  description: 'Put a screenshot in a browser window with your own address in the bar, on a gradient background.',
  category: 'images',
  keywords: ['browser', 'mockup', 'website', 'screenshot', 'window', 'frame', 'address bar'],
  aliases: ['website mockup', 'browser frame', 'mockup browser'],
  icon: 'panels-top-left',
  related: ['screenshot-studio', 'macos-window-frame', 'laptop-mockup'],
  engine: 'screenshot-studio',
  props: { chrome: 'browser' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>A toolbar with back and forward arrows and an address field is drawn above the screenshot. Its height is 4.2 % of the screenshot's width, so it scales with retina captures. The screenshot keeps its full resolution; the result is a PNG.</p>
<p>The window is a generic shape drawn by this page, not any particular browser.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { Screenshots: 'sample.png' }, expect: ['112 × 97', 'sample-framed.png'] };
