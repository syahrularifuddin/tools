import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'profile-picture-maker',
  name: 'Profile Picture Maker',
  description: 'Make a round or square avatar from a photo: zoom, move, add a ring and save at 128 to 1024 px.',
  category: 'social',
  keywords: ['profile', 'picture', 'avatar', 'pfp', 'round', 'circle', 'photo', 'social'],
  aliases: ['pfp maker', 'avatar maker', 'foto profil'],
  icon: 'user-round',
  related: ['circle-crop', 'social-image-resizer', 'image-crop'],
  engine: 'image-border',
  props: { mode: 'avatar' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>A square is cut from the photo: at 100 % zoom its side is the photo's short side, and zooming in divides it. The sliders move the square between the edges of the photo, from -100 (left or top) to 100 (right or bottom). The square is then scaled to the size you pick and shaped as a circle, a rounded square or a plain square. Outside the shape is transparent (PNG).</p>
<p>Most sites show avatars as circles, so keep the face in the middle. 400 × 400 or larger looks sharp everywhere.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { Image: 'sample.png' }, expect: ['512 × 512', 'sample-avatar.png'] };
