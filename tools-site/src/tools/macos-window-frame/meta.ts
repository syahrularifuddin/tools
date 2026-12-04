import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'macos-window-frame',
  name: 'Mac-Style Window Frame',
  description: 'Wrap a screenshot in a window title bar with three coloured dots, rounded corners and a shadow.',
  category: 'images',
  keywords: ['mac', 'window', 'frame', 'screenshot', 'title bar', 'traffic lights', 'mockup'],
  aliases: ['mac window screenshot', 'window frame'],
  icon: 'app-window',
  related: ['screenshot-studio', 'windows-window-frame', 'browser-mockup'],
  engine: 'screenshot-studio',
  props: { chrome: 'macos' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>A title bar 2.8 % of the screenshot's width tall is added on top, with three coloured dots on the left and an optional title in the middle. Corners are rounded and a soft shadow falls on the background. The screenshot itself is not scaled.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { Screenshots: 'sample.png' }, expect: ['112 × 91', 'sample-framed.png'] };
