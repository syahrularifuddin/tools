import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'code-to-image',
  name: 'Code to Image',
  description: 'Turn a code snippet into a highlighted PNG with a window frame, themes and line numbers.',
  category: 'developer',
  keywords: ['code', 'screenshot', 'snippet', 'syntax highlight', 'image', 'png', 'share'],
  aliases: ['code screenshot', 'code snapshot', 'gambar kode'],
  icon: 'file-code-2',
  related: ['social-image-maker', 'placeholder-image'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Your code is coloured by a small scanner written for this site that knows comments, strings, numbers, keywords, function calls, types and, for HTML/XML, tags and attributes in 12 languages. It is not a full parser, so unusual syntax (regular expression literals, nested template strings) may be coloured plainly.</p>
<p>Tabs become spaces, trailing spaces and blank edge lines are dropped, and the common indent is removed. The picture is drawn on a canvas with your system's monospace font and exported at 1×, 2× or 3× for sharp text on high-density screens. Nothing is uploaded.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Code: 'print("hello")', Language: 'python' }, expect: ['1 line', 'code.png', 'kB'] };
