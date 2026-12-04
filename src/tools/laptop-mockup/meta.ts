import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'laptop-mockup',
  name: 'Laptop Mockup',
  description: 'Show a screenshot on a generic laptop screen with a base, shadow and gradient background.',
  category: 'images',
  keywords: ['laptop', 'mockup', 'screen', 'website', 'screenshot', 'device', 'presentation'],
  aliases: ['macbook mockup', 'mockup laptop'],
  icon: 'laptop',
  related: ['screenshot-studio', 'browser-mockup', 'phone-mockup'],
  engine: 'screenshot-studio',
  props: { chrome: 'laptop' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The lid is the screenshot plus a bezel of 2.5 % of its width (a little more at the bottom), set on a base 16 % wider with a thumb groove in the middle. The screenshot isn't scaled. It is a generic shape drawn by this page, not a real model.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { Screenshots: 'sample.png' }, expect: ['136 × 94', 'sample-mockup.png'] };
