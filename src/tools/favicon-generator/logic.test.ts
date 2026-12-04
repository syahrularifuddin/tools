import { describe, expect, it } from 'vitest';
import {
  writeIco, ICO_SIZES, IOS_SIZES, appIconFiles, iosContents, webManifest, linkSnippet, pickIcoSizes,
  graphemes, textScale, fitRect, cornerRadius, FAVICON_PNGS, ANDROID_FILES,
} from './logic';

describe('writeIco', () => {
  it('writes ICONDIR and entries with PNG payloads', () => {
    const a = new Uint8Array([1, 2, 3]);
    const b = new Uint8Array([9, 8, 7, 6, 5]);
    const ico = writeIco([{ size: 16, png: a }, { size: 256, png: b }]);
    expect(ico.length).toBe(6 + 32 + 3 + 5);
    // ICONDIR: reserved 0, type 1, count 2 (little-endian)
    expect([...ico.slice(0, 6)]).toEqual([0, 0, 1, 0, 2, 0]);
    // Entry 1: 16×16, 0 colours, reserved, planes 1, 32 bpp, 3 bytes, offset 38
    expect([...ico.slice(6, 22)]).toEqual([16, 16, 0, 0, 1, 0, 32, 0, 3, 0, 0, 0, 38, 0, 0, 0]);
    // Entry 2: 256 is written as 0; 5 bytes at offset 41
    expect([...ico.slice(22, 38)]).toEqual([0, 0, 0, 0, 1, 0, 32, 0, 5, 0, 0, 0, 41, 0, 0, 0]);
    expect([...ico.slice(38, 41)]).toEqual([1, 2, 3]);
    expect([...ico.slice(41)]).toEqual([9, 8, 7, 6, 5]);
  });

  it('handles an empty list and large offsets', () => {
    expect([...writeIco([])]).toEqual([0, 0, 1, 0, 0, 0]);
    const big = new Uint8Array(70000);
    const ico = writeIco([{ size: 48, png: big }]);
    const v = new DataView(ico.buffer);
    expect(v.getUint32(6 + 8, true)).toBe(70000);
    expect(v.getUint32(6 + 12, true)).toBe(22);
  });
});

describe('size lists', () => {
  it('iOS sizes cover every Xcode slot', () => {
    expect(IOS_SIZES).toEqual([1024, 180, 167, 152, 120, 87, 80, 76, 60, 58, 40, 29, 20]);
  });
  it('app package has iOS and Android files with unique names', () => {
    const files = appIconFiles();
    expect(files.length).toBe(IOS_SIZES.length + ANDROID_FILES.length);
    expect(new Set(files.map((f) => f.name)).size).toBe(files.length);
    expect(files).toContainEqual({ name: 'android/mipmap-xxxhdpi/ic_launcher.png', size: 192 });
    expect(files).toContainEqual({ name: 'ios/AppIcon.appiconset/Icon-1024.png', size: 1024 });
  });
  it('Contents.json points at files that exist, 83.5 pt @2x = 167 px', () => {
    const c = JSON.parse(iosContents().text);
    const names = new Set(appIconFiles().map((f) => f.name.split('/').pop()));
    for (const img of c.images) expect(names.has(img.filename)).toBe(true);
    expect(c.images).toContainEqual({ size: '83.5x83.5', idiom: 'ipad', filename: 'Icon-167.png', scale: '2x' });
  });
  it('favicon PNG sizes match their names', () => {
    for (const f of FAVICON_PNGS.filter((x) => x.name.includes('x'))) expect(f.name).toContain(`${f.size}x${f.size}`);
  });
  it('pickIcoSizes keeps known sizes in order', () => {
    expect(pickIcoSizes(['256', '16', '99', 'x'])).toEqual([16, 256]);
    expect(pickIcoSizes([])).toEqual([]);
    expect(ICO_SIZES).toContain(256);
  });
});

describe('snippets', () => {
  it('manifest has icons, colours and a short name', () => {
    const m = JSON.parse(webManifest('Halo Tools for Everyone', '#1d5cf0', '#ffffff'));
    expect(m.name).toBe('Halo Tools for Everyone');
    expect(m.short_name).toBe('Halo Tools f');
    expect(m.icons.map((i: { sizes: string }) => i.sizes)).toEqual(['192x192', '512x512']);
    expect(m.theme_color).toBe('#1d5cf0');
    expect(JSON.parse(webManifest('  ', '#000', '#fff')).name).toBe('My site');
  });
  it('link snippet lists every file', () => {
    const s = linkSnippet('#123456');
    for (const f of ['favicon.ico', 'favicon-32x32.png', 'apple-touch-icon.png', 'site.webmanifest', '#123456']) expect(s).toContain(f);
  });
});

describe('text and layout', () => {
  it('counts graphemes, not code units', () => {
    expect(graphemes('AB')).toBe(2);
    expect(graphemes('👍🏽')).toBe(1);
    expect(graphemes('👨‍👩‍👧')).toBe(1);
    expect(graphemes('')).toBe(0);
  });
  it('shrinks text as it gets longer', () => {
    expect(textScale('H')).toBeGreaterThan(textScale('HT'));
    expect(textScale('HT')).toBeGreaterThan(textScale('HTX'));
    expect(textScale('LONGER')).toBe(0.3);
    expect(textScale('')).toBe(0.66);
  });
  it('fits and centres a source in the square', () => {
    expect(fitRect(96, 64, 32, 0)).toEqual({ x: 0, y: (32 - 64 / 3) / 2, w: 32, h: 64 / 3 });
    expect(fitRect(100, 100, 100, 10)).toEqual({ x: 10, y: 10, w: 80, h: 80 });
    expect(fitRect(0, 0, 32, 0)).toEqual({ x: 16, y: 16, w: 0, h: 0 });
    expect(fitRect(10, 10, 100, 99).w).toBeCloseTo(10); // padding capped at 45 %
  });
  it('corner radius per shape', () => {
    expect(cornerRadius('circle', 64)).toBe(32);
    expect(cornerRadius('rounded', 100)).toBe(20);
    expect(cornerRadius('square', 64)).toBe(0);
  });
});
