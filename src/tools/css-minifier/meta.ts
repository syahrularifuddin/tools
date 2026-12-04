import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'css-minifier',
  name: 'CSS Minifier',
  description: 'Shrink CSS by removing comments and whitespace safely, and see how many characters you saved.',
  category: 'developer',
  keywords: ['css', 'minify', 'compress', 'whitespace', 'comments', 'stylesheet'],
  aliases: ['css compressor', 'kecilkan css'],
  icon: 'minimize-2',
  engine: 'css-formatter',
  props: { mode: 'minify' },
  related: ['css-formatter', 'html-minifier', 'json-minifier'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Comments are removed (except <code>/*! … */</code> licence comments), whitespace runs shrink to one space, and spaces are dropped where CSS doesn't need them: around <code>{ } ; : ,</code>, around the <code>&gt; + ~</code> combinators and inside brackets. The last semicolon in each block goes too.</p>
<p>It is careful where spaces matter: the descendant space in <code>ul li</code>, the space before <code>:hover</code> in <code>a :hover</code>, <code>and (</code> in media queries, and the spaces around <code>+</code> and <code>-</code> inside <code>calc()</code> all stay. Values are not rewritten (no colour or unit shortening), so the result behaves exactly like the original.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { CSS: '.kartu {\n  margin : 0 auto ;\n  /* catatan */\n  padding : 4px ;\n}' }, expect: '.kartu{margin:0 auto;padding:4px}' };
