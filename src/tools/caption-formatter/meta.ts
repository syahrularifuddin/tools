import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'caption-formatter',
  name: 'Caption Formatter',
  description: 'Tidy an Instagram caption: keep blank lines, move hashtags to the end and check the length.',
  category: 'social',
  keywords: ['caption', 'instagram', 'line breaks', 'spacing', 'hashtags', 'tiktok', 'formatter'],
  aliases: ['instagram caption', 'rapikan caption', 'caption spacing'],
  icon: 'captions',
  related: ['line-break-formatter', 'hashtag-formatter', 'social-character-counter'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Instagram and some other apps remove empty lines, spaces at the start of a line and, often, the line break after a line that ends in a space. This tool trims trailing spaces, drops blank lines at the start and end, and puts an invisible character on each blank line you keep, so the app sees a line with content and leaves the gap. The default filler is the Braille blank <code>U+2800</code>; the Hangul filler <code>U+3164</code> is an alternative, and a dot is the most compatible.</p>
<p>"Move to the end" collects every hashtag (ignoring repeats), removes lines that held only hashtags, and adds them as one block after a blank line. Each filler counts as one character towards the 2,200 limit.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Caption: 'Hello #sun world\n\n\nBye #sea' }, expect: ['#sun #sea', 'Blank lines filled: 2'] };
