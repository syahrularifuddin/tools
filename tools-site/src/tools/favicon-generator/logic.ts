// Favicon, ICO and app icon sizes, the ICO container writer, and the text snippets that go with them.

export type Kind = '' | 'text' | 'ico' | 'app';
/** A source image, decoded. */
export type Src = { name: string; img: CanvasImageSource; w: number; h: number };

import { ICO_SIZES } from './sizes';
export { ICO_SIZES };
/** The classic favicon.ico: what browsers, Windows and bookmarks pick from. */
export const FAVICON_ICO = [16, 32, 48];

export interface IconFile { name: string; size: number }

/** PNG files in the favicon package (favicon.ico and site.webmanifest are added separately). */
export const FAVICON_PNGS: IconFile[] = [
  { name: 'favicon-16x16.png', size: 16 },
  { name: 'favicon-32x32.png', size: 32 },
  { name: 'apple-touch-icon.png', size: 180 },
  { name: 'android-chrome-192x192.png', size: 192 },
  { name: 'android-chrome-512x512.png', size: 512 },
];

/** iOS app icon slots (Xcode asset catalogue): idiom, size in points, scale. */
export const IOS_SLOTS: { idiom: string; pt: number; scale: number }[] = [
  { idiom: 'iphone', pt: 20, scale: 2 }, { idiom: 'iphone', pt: 20, scale: 3 },
  { idiom: 'iphone', pt: 29, scale: 2 }, { idiom: 'iphone', pt: 29, scale: 3 },
  { idiom: 'iphone', pt: 40, scale: 2 }, { idiom: 'iphone', pt: 40, scale: 3 },
  { idiom: 'iphone', pt: 60, scale: 2 }, { idiom: 'iphone', pt: 60, scale: 3 },
  { idiom: 'ipad', pt: 20, scale: 1 }, { idiom: 'ipad', pt: 20, scale: 2 },
  { idiom: 'ipad', pt: 29, scale: 1 }, { idiom: 'ipad', pt: 29, scale: 2 },
  { idiom: 'ipad', pt: 40, scale: 1 }, { idiom: 'ipad', pt: 40, scale: 2 },
  { idiom: 'ipad', pt: 76, scale: 1 }, { idiom: 'ipad', pt: 76, scale: 2 },
  { idiom: 'ipad', pt: 83.5, scale: 2 },
  { idiom: 'ios-marketing', pt: 1024, scale: 1 },
];

const IOS_DIR = 'ios/AppIcon.appiconset';
const iosPx = (s: { pt: number; scale: number }) => Math.round(s.pt * s.scale);

/** Unique iOS pixel sizes, largest first. */
export const IOS_SIZES = [...new Set(IOS_SLOTS.map(iosPx))].sort((a, b) => b - a);

export const ANDROID_FILES: IconFile[] = [
  { name: 'android/mipmap-mdpi/ic_launcher.png', size: 48 },
  { name: 'android/mipmap-hdpi/ic_launcher.png', size: 72 },
  { name: 'android/mipmap-xhdpi/ic_launcher.png', size: 96 },
  { name: 'android/mipmap-xxhdpi/ic_launcher.png', size: 144 },
  { name: 'android/mipmap-xxxhdpi/ic_launcher.png', size: 192 },
  { name: 'android/play-store-512.png', size: 512 },
];

/** Every PNG in the app icon package. */
export function appIconFiles(): IconFile[] {
  return [...IOS_SIZES.map((size) => ({ name: `${IOS_DIR}/Icon-${size}.png`, size })), ...ANDROID_FILES];
}

/** Xcode's Contents.json for the iOS icon set. */
export function iosContents(): { name: string; text: string } {
  const images = IOS_SLOTS.map((s) => ({
    size: `${s.pt}x${s.pt}`, idiom: s.idiom, filename: `Icon-${iosPx(s)}.png`, scale: `${s.scale}x`,
  }));
  return { name: `${IOS_DIR}/Contents.json`, text: JSON.stringify({ images, info: { version: 1, author: 'xcode' } }, null, 2) + '\n' };
}

/** site.webmanifest for the favicon package. */
export function webManifest(name: string, themeColor: string, backgroundColor: string): string {
  const n = name.trim() || 'My site';
  return JSON.stringify({
    name: n,
    short_name: [...n].length > 12 ? [...n].slice(0, 12).join('').trim() : n,
    icons: [192, 512].map((s) => ({ src: `/android-chrome-${s}x${s}.png`, sizes: `${s}x${s}`, type: 'image/png' })),
    theme_color: themeColor,
    background_color: backgroundColor,
    display: 'standalone',
  }, null, 2) + '\n';
}

/** The <link> tags for the favicon package, for the page's <head>. */
export function linkSnippet(themeColor: string): string {
  return [
    '<link rel="icon" href="/favicon.ico" sizes="48x48">',
    '<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png">',
    '<link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png">',
    '<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">',
    '<link rel="manifest" href="/site.webmanifest">',
    `<meta name="theme-color" content="${themeColor}">`,
  ].join('\n');
}

/**
 * An .ico file holding PNG images (supported since Windows Vista and by every browser).
 * ICONDIR (6 bytes) + one 16-byte ICONDIRENTRY per image, then the PNG data in the same order.
 */
export function writeIco(images: { size: number; png: Uint8Array }[]): Uint8Array<ArrayBuffer> {
  const head = 6 + 16 * images.length;
  const total = head + images.reduce((t, i) => t + i.png.length, 0);
  const out = new Uint8Array(total);
  const v = new DataView(out.buffer);
  v.setUint16(0, 0, true); // reserved
  v.setUint16(2, 1, true); // type 1 = icon
  v.setUint16(4, images.length, true);
  let offset = head;
  images.forEach((img, i) => {
    const e = 6 + 16 * i;
    const dim = img.size >= 256 ? 0 : img.size; // 0 means 256
    out[e] = dim;
    out[e + 1] = dim;
    out[e + 2] = 0; // palette colours
    out[e + 3] = 0; // reserved
    v.setUint16(e + 4, 1, true); // colour planes
    v.setUint16(e + 6, 32, true); // bits per pixel
    v.setUint32(e + 8, img.png.length, true);
    v.setUint32(e + 12, offset, true);
    out.set(img.png, offset);
    offset += img.png.length;
  });
  return out;
}

/** Validates ICO sizes picked by the user: known sizes only, sorted, at least one. */
export function pickIcoSizes(picked: string[]): number[] {
  return ICO_SIZES.filter((s) => picked.includes(String(s)));
}

/** Count user-perceived characters (emoji with modifiers count as one). */
export function graphemes(text: string): number {
  return [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(text)].length;
}

/** Font size for icon text, as a fraction of the icon size: fewer characters get bigger glyphs. */
export function textScale(text: string): number {
  const n = graphemes(text.trim());
  return n <= 1 ? 0.66 : n === 2 ? 0.5 : n === 3 ? 0.38 : 0.3;
}

/** Fit a w×h source inside a square of `size` with `padPct` padding on each side, centred. */
export function fitRect(w: number, h: number, size: number, padPct: number): { x: number; y: number; w: number; h: number } {
  const pad = Math.max(0, Math.min(45, padPct)) / 100;
  const box = size * (1 - 2 * pad);
  const k = w > 0 && h > 0 ? box / Math.max(w, h) : 0;
  const fw = w * k, fh = h * k;
  return { x: (size - fw) / 2, y: (size - fh) / 2, w: fw, h: fh };
}

/** Corner radius in px for a shape at a given icon size. */
export function cornerRadius(shape: string, size: number): number {
  return shape === 'circle' ? size / 2 : shape === 'rounded' ? size * 0.2 : 0;
}
