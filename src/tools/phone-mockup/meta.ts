import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'phone-mockup',
  name: 'Phone Mockup',
  description: 'Show an app screenshot inside a generic phone frame with a shadow and a gradient background.',
  category: 'images',
  keywords: ['phone', 'mockup', 'mobile', 'app', 'screenshot', 'device', 'frame'],
  aliases: ['iphone mockup', 'android mockup', 'mockup hp'],
  icon: 'smartphone',
  related: ['screenshot-studio', 'laptop-mockup', 'social-image-resizer'],
  engine: 'screenshot-studio',
  props: { chrome: 'phone' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The phone is sized around the screenshot: a bezel of 4 % of its short side, screen corners rounded by 13 %, small side buttons and a camera pill at the top. Landscape screenshots get a landscape phone. It is a generic shape drawn by this page, not a real model.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { Screenshots: 'sample.png' }, expect: ['120 × 86', 'sample-mockup.png'] };
