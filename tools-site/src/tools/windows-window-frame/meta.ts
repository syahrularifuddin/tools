import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'windows-window-frame',
  name: 'Windows-Style Window Frame',
  description: 'Add a title bar with minimise, maximise and close buttons to a screenshot, on a background with a shadow.',
  category: 'images',
  keywords: ['windows', 'window', 'frame', 'screenshot', 'title bar', 'mockup'],
  aliases: ['windows screenshot frame', 'window frame'],
  icon: 'app-window',
  related: ['screenshot-studio', 'macos-window-frame', 'browser-mockup'],
  engine: 'screenshot-studio',
  props: { chrome: 'windows' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>A title bar 3 % of the screenshot's width tall is added on top, with the title on the left and line, square and cross buttons on the right. Corners, padding, background and shadow are yours to set. The screenshot keeps its full resolution.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { Screenshots: 'sample.png' }, expect: ['112 × 92', 'sample-framed.png'] };
