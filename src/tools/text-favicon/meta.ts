import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'text-favicon',
  name: 'Text Favicon',
  description: 'Turn letters or an emoji into a favicon package with your colours and shape.',
  category: 'images',
  keywords: ['favicon', 'text', 'letter', 'emoji', 'initials', 'ico', 'icon'],
  aliases: ['emoji favicon', 'letter favicon', 'favicon dari teks'],
  icon: 'type',
  engine: 'favicon-generator',
  props: { kind: 'text' },
  related: ['favicon-generator', 'image-to-ico'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Your text is drawn with the system font at every size, centred on its visible outline so letters and emoji sit in the middle. One to three characters stay readable at 16 px; longer text is scaled down to fit.</p>
<p>The download has <code>favicon.ico</code> (16, 32 and 48 px), PNG icons up to 512 px and <code>site.webmanifest</code>. The background colour also becomes the manifest's theme colour. Emoji look the way your system draws them.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Text: 'AB' }, expect: ['favicon.ico', 'kB'] };
