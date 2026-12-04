import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'css-button-generator',
  name: 'CSS Button Generator',
  description: 'Design a button with hover, active and focus states, check its text contrast and copy the CSS.',
  category: 'design',
  keywords: ['css', 'button', 'hover', 'active', 'focus', 'states', 'generator', 'ui'],
  aliases: ['button generator', 'tombol css', 'css button maker'],
  icon: 'mouse-pointer-click',
  related: ['neo-brutalism-generator', 'contrast-checker', 'css-shadow'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The CSS has four rules: the resting button, <code>:hover</code> and <code>:active</code> background changes (active also nudges the button down by 1 px), and a <code>:focus-visible</code> outline so keyboard users can see where they are.</p>
<p>The contrast line uses the WCAG 2.x ratio of the text colour against each state's background. Button labels are normal-size text, so 4.5:1 (AA) is the target; 3:1 is only enough for large or bold-large text.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { 'Horizontal padding': '32' }, expect: ['padding: 12px 32px', '.button:focus-visible'] };
