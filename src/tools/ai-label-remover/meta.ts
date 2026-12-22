import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'ai-label-remover',
  name: 'AI Label Remover',
  description: 'Remove C2PA, "Made with AI" tags and saved prompts from images with no loss of quality.',
  category: 'images',
  keywords: ['ai', 'label', 'remove', 'c2pa', 'content credentials', 'made with ai', 'ai info', 'metadata', 'prompt', 'instagram', 'tiktok'],
  aliases: ['hapus label ai', 'remove ai label', 'c2pa remover', 'hapus metadata ai'],
  icon: 'eraser',
  related: ['image-metadata', 'remove-metadata', 'exif-remover'],
  engine: 'remove-metadata',
  props: { focus: 'ai' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>AI apps and photo editors write labels into the image file, next to the picture. Social networks can read them and show "AI info" or "Made with AI". This tool looks for:</p>
<ul>
<li><strong>Content Credentials (C2PA)</strong>: a signed record of which app made or edited the image.</li>
<li><strong>The AI source tag</strong> in XMP or IPTC, such as <code>trainedAlgorithmicMedia</code>, and the <code>AIGC</code> tag used by Chinese apps.</li>
<li><strong>Saved prompts and settings</strong> from Stable Diffusion, ComfyUI and similar apps.</li>
</ul>
<p>JPEG, PNG and WebP files are not re-compressed. The labels are cut out together with all other metadata (camera details, dates, GPS location), and the compressed image data is copied byte for byte. Every pixel stays the same. An HDR gain map stored after a JPEG is removed too, so such a photo shows as standard range. AVIF, GIF and BMP are redrawn as PNG.</p>
<p><strong>What it can't do:</strong> it doesn't remove watermarks inside the pixels, such as Google's SynthID, or a visible logo. A network can also recognise AI images by their look, or by a copy it has seen before, so a label may still appear. Many networks and some laws require you to disclose realistic AI content; removing the metadata doesn't change that.</p>
<p>Files never leave your browser.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { Photos: 'sample-ai.png' }, expect: ['sample-ai-clean.png', 'AI labels removed: Content Credentials (C2PA), AI source tag, Prompt and settings'] };
