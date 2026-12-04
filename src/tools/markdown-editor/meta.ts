import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'markdown-editor',
  name: 'Markdown Editor',
  description: 'Write Markdown with a live preview, formatting toolbar and word count. Save as .md or .html.',
  category: 'text',
  keywords: ['markdown', 'md', 'editor', 'preview', 'gfm', 'writer', 'notes', 'readme'],
  aliases: ['markdown writer', 'md editor', 'readme editor'],
  icon: 'notebook-pen',
  related: ['markdown-preview', 'markdown-to-html', 'markdown-formatter', 'markdown-toc'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Your text is parsed as GitHub Flavored Markdown (tables, task lists, strikethrough, fenced code) with <code>marked</code>, then cleaned with <code>DOMPurify</code> before it is shown. Scripts, styles, forms, embeds and event handlers are removed, links get <code>rel="noreferrer noopener"</code>, and images only load if they are embedded as <code>data:</code> URLs, so the preview never contacts another server.</p>
<p>Words are runs of letters and digits (link addresses are not counted); characters are what you see, so an emoji counts once. Reading time assumes 230 words a minute.</p>
<p>Shortcuts in the text box: Ctrl/⌘ + B bold, Ctrl/⌘ + I italic, Ctrl/⌘ + K link.</p>`;

// The remote images prove the sanitiser: loading one would trip the CSP (console error) and the privacy test.
export const e2e: ToolExtras['e2e'] = {
  fill: { Markdown: '# Hello **world**\n\n![logo](https://example.com/logo.png) <img src="https://example.com/x.png" alt="x">' },
  expect: 'Hello world',
};
