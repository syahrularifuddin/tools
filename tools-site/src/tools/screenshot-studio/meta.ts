import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'screenshot-studio',
  name: 'Screenshot Studio',
  description: 'Make screenshots presentable: window or device frame, rounded corners, shadow and a gradient background.',
  category: 'images',
  keywords: ['screenshot', 'beautify', 'frame', 'mockup', 'window', 'shadow', 'gradient', 'background', 'presentation'],
  aliases: ['screenshot beautifier', 'pretty screenshot', 'bingkai screenshot'],
  icon: 'app-window',
  related: ['browser-mockup', 'phone-mockup', 'laptop-mockup', 'image-border'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The screenshot is never scaled: the frame is drawn around it at full resolution, so text stays sharp. Title bars and buttons are sized from 1 % of the screenshot's width (between 4 and 80 px), so a retina capture gets a proportionally larger bar.</p>
<ul>
<li>Padding is a percentage of the framed image's long side; the shadow's blur is up to 6 % of it.</li>
<li>Gradients follow CSS angles: 0° points up, 90° to the right.</li>
<li>Window bars, phones and laptops are plain shapes drawn by this page, not pictures of real products.</li>
</ul>
<p>The result is a PNG. Several screenshots get the same style and can be downloaded as a ZIP.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { Screenshots: 'sample.png' }, expect: ['112 × 91', 'sample-framed.png'] };
