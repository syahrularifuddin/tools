import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'app-icon-generator',
  name: 'App Icon Generator',
  description: 'Every iOS and Android app icon size from one image, zipped with an Xcode Contents.json.',
  category: 'images',
  keywords: ['app icon', 'ios', 'android', 'xcode', 'appiconset', 'mipmap', 'launcher icon', 'play store'],
  aliases: ['ikon aplikasi', 'icon generator', 'app store icon'],
  icon: 'smartphone',
  engine: 'favicon-generator',
  props: { kind: 'app' },
  related: ['favicon-generator', 'image-to-ico'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>iOS: the 1024 px App Store icon plus every size Xcode's icon set asks for (20 to 180 px), in <code>ios/AppIcon.appiconset</code> with a <code>Contents.json</code> you can drop into an asset catalogue. iOS rounds the corners itself and shows transparent areas as black, so the background fill is on by default.</p>
<p>Android: <code>ic_launcher.png</code> for mdpi (48 px), hdpi (72), xhdpi (96), xxhdpi (144) and xxxhdpi (192), plus a 512 px Play Store icon. Use 10–20 % padding if your launcher crops icons into circles.</p>`;

export const e2e: ToolExtras['e2e'] = { upload: { Image: 'sample.png' }, expect: ['app-icons.zip', '20 files'] };
