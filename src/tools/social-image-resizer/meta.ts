import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'social-image-resizer',
  name: 'Social Media Image Resizer',
  description: 'Resize photos to Instagram, X, LinkedIn, YouTube and link-preview sizes: crop to fill or fit on bars or blur.',
  category: 'social',
  keywords: ['social', 'resize', 'instagram', 'story', 'linkedin', 'youtube', 'thumbnail', 'banner', 'fit', 'crop'],
  aliases: ['resize for instagram', 'ubah ukuran foto', 'social media size'],
  icon: 'scaling',
  related: ['social-image-maker', 'profile-picture-maker', 'image-resize', 'instagram-post-image'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Each photo is placed on a canvas of the platform's exact size. <strong>Crop to fill</strong> scales it by <code>max(W / w, H / h)</code> so it covers the canvas and cuts the overflow, keeping the centre or the edge you choose. <strong>Fit</strong> scales it by <code>min(W / w, H / h)</code> so the whole photo shows, with bars of a colour or a blurred, darkened copy of the photo behind it.</p>
<p>Sizes are the ones platforms recommend at the time of writing (for example 1080 × 1080 for a square Instagram post, 1080 × 1920 for a story, 1500 × 500 for an X header). Nothing is uploaded; the photos are drawn in your browser.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { Images: 'sample.png' }, expect: ['1080 × 1080', 'sample-instagram-post.jpg'] };
