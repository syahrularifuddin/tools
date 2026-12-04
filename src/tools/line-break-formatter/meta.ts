import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'line-break-formatter',
  name: 'Line Break Formatter',
  description: 'Keep blank lines and indents in Instagram, TikTok and LinkedIn posts with invisible characters.',
  category: 'social',
  keywords: ['line break', 'blank line', 'invisible character', 'spacing', 'instagram', 'paragraph', 'indent'],
  aliases: ['instagram line break', 'spasi kosong', 'enter instagram'],
  icon: 'wrap-text',
  engine: 'caption-formatter',
  props: { mode: 'breaks' },
  related: ['caption-formatter', 'social-character-counter'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Many apps collapse empty lines and strip spaces at the start of a line. Here every blank line gets an invisible character (the Braille blank <code>U+2800</code> by default), which the app treats as content, so the gap survives. Leading spaces become the same blank character, so indented lists keep their shape. Trailing spaces, which can swallow a line break, are removed.</p>
<p>Paste the result straight into the app. Each invisible character counts as one character towards the post limit.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Text: 'Line one\n\n\nLine two' }, expect: 'Blank lines filled: 1' };
