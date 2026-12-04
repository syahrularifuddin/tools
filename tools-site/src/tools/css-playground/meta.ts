import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'css-playground',
  name: 'CSS Playground',
  description: 'Try CSS on a small HTML sample and see the result live, isolated from the rest of the page.',
  category: 'design',
  keywords: ['css', 'playground', 'sandbox', 'preview', 'styles', 'live', 'editor', 'test css'],
  aliases: ['css editor', 'css preview', 'css tester', 'coba css'],
  icon: 'paintbrush',
  related: ['html-playground', 'css-formatter', 'css-minifier'],
  engine: 'html-playground',
  props: { focus: 'css' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The CSS is applied to the sample HTML inside a shadow root, so it affects only the preview. It is loaded as a constructed stylesheet: <code>@import</code> is removed and any <code>url()</code> that isn't a <code>data:</code> URL is disabled, so nothing is fetched from another server.</p>
<p>The HTML is cleaned with DOMPurify (no scripts, event handlers, forms or remote files). The summary counts the rules and lists anything that was removed.</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { CSS: '@import url(https://example.com/x.css);\nh2 { color: rebeccapurple; }\n.card { background: url(https://example.com/a.png); }' },
  expect: ['2 CSS rules', '2 external CSS references'],
};
