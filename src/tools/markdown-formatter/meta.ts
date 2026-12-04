import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'markdown-formatter',
  name: 'Markdown Formatter',
  description: 'Tidy Markdown: consistent headings, list markers, numbering, emphasis, code fences and spacing.',
  category: 'text',
  keywords: ['markdown', 'format', 'beautify', 'prettify', 'lint', 'tidy', 'normalize', 'md'],
  aliases: ['markdown beautifier', 'markdown prettier', 'md formatter'],
  icon: 'wand',
  related: ['markdown-editor', 'markdown-toc', 'html-to-markdown'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The document is read line by line. Fenced and indented code, HTML blocks and YAML front matter are copied exactly as they are. Everything else is normalised without changing how it renders:</p>
<ul>
<li>Headings use <code>#</code>: underlined (setext) headings are converted, a space is added after <code>##</code>, closing <code>#</code>s are removed. A single <code>#word</code> is left alone, since it may be a hashtag.</li>
<li>Bullets use one marker; numbered lists are renumbered from their first number (or all use it, with "1. 1. 1."); <code>1)</code> becomes <code>1.</code>. A numbered line that doesn't start at 1 is not turned into a list if it continues a paragraph.</li>
<li>Bold and italic use the chosen delimiters. Underscores inside words (<code>snake_case</code>), code spans, link addresses and escaped characters are not touched.</li>
<li>Code fences use the chosen style and grow longer than any fence inside them; <code>***</code> and <code>___</code> become <code>---</code>.</li>
<li>Headings, code blocks, rules and top-level lists get a blank line around them; runs of blank lines become one; trailing spaces are removed and the file ends with one newline. A hard line break written as two trailing spaces becomes a backslash, which survives editors that strip trailing spaces.</li>
</ul>
<p>Running the formatter on its own output changes nothing.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Markdown: 'Guide\n===\n* one\n* two' }, expect: ['# Guide', '- one', '4 lines changed'] };
