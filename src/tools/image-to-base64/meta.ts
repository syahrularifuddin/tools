import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'image-to-base64',
  name: 'Image to Base64',
  description: 'Turn an image into a Base64 data URI, CSS background, HTML img tag, Markdown or JSON.',
  category: 'images',
  keywords: ['base64', 'data uri', 'image', 'encode', 'css', 'html', 'inline', 'embed'],
  aliases: ['gambar ke base64', 'image to data uri', 'base64 encoder image'],
  icon: 'binary',
  related: ['image-convert', 'image-compress'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The file's bytes are encoded with standard Base64 (RFC 4648): every 3 bytes become 4 characters from <code>A–Z a–z 0–9 + /</code>, with <code>=</code> padding, so the text is about 33 % larger than the file. The MIME type comes from the file's own signature, not its name.</p>
<p>A data URI is <code>data:image/png;base64,…</code>. Inline images save a request but can't be cached separately, so keep them for small icons and placeholders.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { Image: 'sample.bmp' }, expect: ['126 characters', 'BMP · 4 × 2'] };
