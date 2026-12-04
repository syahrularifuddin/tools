import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'markdown-to-html',
  name: 'Markdown to HTML',
  description: 'Convert Markdown to clean, sanitised HTML. Copy the markup or download a full HTML page.',
  category: 'text',
  keywords: ['markdown', 'html', 'convert', 'md to html', 'gfm', 'export'],
  aliases: ['md to html', 'markdown converter'],
  icon: 'file-code',
  engine: 'markdown-editor',
  props: { mode: 'html' },
  related: ['html-to-markdown', 'markdown-editor', 'markdown-preview'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Markdown is converted with <code>marked</code> using GitHub Flavored Markdown (tables, task lists, strikethrough, fenced code), then the HTML is cleaned with <code>DOMPurify</code>: scripts, styles, forms, embeds and event handlers are removed, links get <code>rel="noreferrer noopener"</code>, and image addresses that aren't embedded <code>data:</code> URLs are dropped.</p>
<p>"Full HTML document" wraps the result in a page with a <code>&lt;title&gt;</code> taken from the first heading and a few readable default styles.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Markdown: 'Some **bold** text' }, expect: '<strong>bold</strong>' };
