import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'html-playground',
  name: 'HTML Playground',
  description: 'Write HTML and CSS and see it rendered live, with scripts and remote files stripped out.',
  category: 'design',
  keywords: ['html', 'css', 'preview', 'playground', 'sandbox', 'live', 'editor', 'render', 'sanitize'],
  aliases: ['html preview', 'html viewer', 'html editor online', 'coba html'],
  icon: 'code-xml',
  related: ['css-playground', 'html-formatter', 'markdown-to-html'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Your HTML is cleaned with DOMPurify before it is shown: <code>&lt;script&gt;</code>, <code>&lt;style&gt;</code>, iframes, forms, media elements and every event handler attribute (<code>onclick</code> and the rest) are removed, and <code>src</code>/<code>href</code> values are kept only when they point to <code>data:</code>, <code>blob:</code> or a <code>#fragment</code>. No JavaScript from the input ever runs.</p>
<p>The result is placed in a shadow root, so its CSS can't change the rest of the page. Your CSS is applied as a constructed stylesheet; <code>@import</code> is removed and any <code>url()</code> that isn't a <code>data:</code> URL is disabled, so nothing is fetched from another server. The preview starts as a plain white page, like a new browser tab.</p>
<p>The summary lists everything that was removed, so you can see why something doesn't appear.</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { HTML: '<h2>Hi</h2><p onclick="steal()">Text</p><script>alert(1)</script>' },
  expect: ['Removed 1 element (script) and 1 attribute (onclick)', '2 elements'],
};
